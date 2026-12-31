"""Fine-tune the words model to name seven emotions.

    python3 train_words.py WORK_FOLDER NAME [--steps 1500] [--rate 2e-5]
                           [--balance 0.75] [--frozen 4] [--shares ...]

WORK_FOLDER holds texts.csv from word_data.py, and a folder called base with the
public model it starts from: https://huggingface.co/SamLowe/roberta-base-go_emotions
The result is saved in WORK_FOLDER/NAME. Only training text is used to train,
and only the "dev" texts are scored here. Test texts are never opened.

How it works
    The public model gives 28 feelings. Its last step is replaced by one with
    seven answers, starting from the average of the feelings in each group.
    The lowest layers stay as they are, which is faster and forgets less.
    Each text is drawn at random: first by source, then by emotion, so that
    Reddit and "neutral" do not crowd out the rest.
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from sklearn.metrics import recall_score
from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

from word_data import GO_NAMES

EMOTIONS = list(GO_NAMES)   # anger disgust fear happiness sadness surprise neutral
LONGEST = 128               # word pieces read at once, about 95 words
SHARES = "envent=.25,empathetic=.2,mosei=.25,goemotions=.15,meld=.15"


def start_model(folder):
    """The public model, with a new seven-answer last step."""
    model = AutoModelForSequenceClassification.from_pretrained(folder)
    old, place = model.classifier.out_proj, model.config.label2id
    new = nn.Linear(old.in_features, len(EMOTIONS))
    with torch.no_grad():
        for i, names in enumerate(GO_NAMES.values()):
            rows = [place[name] for name in names.split()]
            new.weight[i], new.bias[i] = old.weight[rows].mean(0), old.bias[rows].mean()
    model.classifier.out_proj = new
    model.config.num_labels = len(EMOTIONS)
    model.config.id2label = dict(enumerate(EMOTIONS))
    model.config.label2id = {name: i for i, name in enumerate(EMOTIONS)}
    model.config.problem_type = "single_label_classification"
    return model


@torch.inference_mode()
def predict(model, tokenizer, texts, size=32):
    """Seven shares for each text, reading each one whole."""
    order = np.argsort([len(t) for t in texts])   # similar lengths together is faster
    out = np.zeros((len(texts), len(EMOTIONS)))
    for i in range(0, len(order), size):
        rows = order[i:i + size]
        batch = tokenizer([texts[r] for r in rows], truncation=True, max_length=LONGEST, padding=True, return_tensors="pt")
        out[rows] = model(**batch).logits.softmax(-1).numpy()
    return out


def dev_scores(table, shares):
    """Balanced accuracy for each source."""
    guess = np.array(EMOTIONS)[shares.argmax(1)]
    return {s: round(recall_score(table.emotion[rows], guess[rows], labels=sorted(set(table.emotion[rows])),
                                  average="macro", zero_division=0), 3)
            for s in sorted(set(table.source)) for rows in [np.flatnonzero(table.source == s)]}


def main():
    """Train once with the chosen settings and score the dev texts."""
    ask = argparse.ArgumentParser()
    ask.add_argument("work", type=Path)
    ask.add_argument("name")
    ask.add_argument("--steps", type=int, default=1500)
    ask.add_argument("--rate", type=float, default=2e-5)
    ask.add_argument("--balance", type=float, default=0.75)  # 0 as found, 1 every emotion equal
    ask.add_argument("--frozen", type=int, default=4)
    ask.add_argument("--shares", default=SHARES)
    ask.add_argument("--smooth", type=float, default=0.1)    # allows for labels that are not certain
    setting = ask.parse_args()
    torch.manual_seed(0)
    random = np.random.default_rng(0)
    table = pd.read_csv(setting.work / "texts.csv", usecols=["text", "emotion", "source", "split"])
    train = table[table.split == "train"].reset_index(drop=True)
    dev = table[table.split == "dev"].reset_index(drop=True)
    dev = dev.groupby("source", group_keys=False).sample(frac=1, random_state=0).groupby("source").head(1000).reset_index(drop=True)

    share = {k: float(v) for k, v in (part.split("=") for part in setting.shares.split(","))}
    count = train.groupby(["source", "emotion"]).text.transform("size")
    weight = count ** -setting.balance
    weight = weight / weight.groupby(train.source).transform("sum") * train.source.map(share)
    drawn = random.choice(len(train), setting.steps * 32, p=weight / weight.sum())

    tokenizer = AutoTokenizer.from_pretrained(setting.work / "base")
    model = start_model(setting.work / "base")
    model.roberta.embeddings.requires_grad_(False)
    for layer in model.roberta.encoder.layer[:setting.frozen]:
        layer.requires_grad_(False)
    parts = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(parts, lr=setting.rate, weight_decay=0.01)
    plan = get_linear_schedule_with_warmup(optimizer, setting.steps // 10, setting.steps)
    texts, answers = train.text.tolist(), torch.tensor([EMOTIONS.index(e) for e in train.emotion])

    began, total = time.time(), 0
    # Sort within groups of 8 batches, so batches hold texts of similar length
    batches = []
    for i in range(0, len(drawn), 256):
        group = sorted(drawn[i:i + 256], key=lambda r: len(texts[r]))
        batches += [group[k:k + 32] for k in random.permutation(range(0, 256, 32)) if group[k:k + 32]]
    model.train()
    for step, rows in enumerate(batches, 1):
        batch = tokenizer([texts[r] for r in rows], truncation=True, max_length=LONGEST, padding=True, return_tensors="pt")
        loss = nn.functional.cross_entropy(model(**batch).logits, answers[rows], label_smoothing=setting.smooth)
        loss.backward()
        nn.utils.clip_grad_norm_(parts, 1)
        optimizer.step()
        plan.step()
        optimizer.zero_grad()
        total += loss.item()
        if step % 100 == 0:
            print(step, "loss", round(total / 100, 3), "minutes", round((time.time() - began) / 60, 1), flush=True)
            total = 0
        if step % 500 == 0:
            model.eval()
            print("dev", dev_scores(dev, predict(model, tokenizer, dev.text.tolist())), flush=True)
            model.train()
    model.eval()
    folder = setting.work / setting.name
    model.save_pretrained(folder)
    tokenizer.save_pretrained(folder)
    scores = dev_scores(dev, predict(model, tokenizer, dev.text.tolist()))
    about = {**vars(setting), "work": "", "dev": scores, "dev_average": round(float(np.mean(list(scores.values()))), 3)}
    (folder / "training.json").write_text(json.dumps(about, indent=1) + "\n")
    print(json.dumps(about), flush=True)


if __name__ == "__main__":
    main()
