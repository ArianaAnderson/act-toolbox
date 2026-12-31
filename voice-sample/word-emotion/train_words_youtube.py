"""Train the words model again with YouTube text rated good, bad, or neither.

    python3 train_words_youtube.py WORK_FOLDER NAME SOURCE [--share 0.2] [--steps 1875]

SOURCE is "comments" or "spoken", from get_youtube.py. WORK_FOLDER also holds
texts.csv and base, as for train_words.py. The result is saved in WORK_FOLDER/NAME.
Only training text is used to train, and only "dev" texts are scored here.

This is train_words.py with one addition. A rating does not name an emotion, so for
those texts the seven shares are first added up into three groups:
    good = happiness; bad = anger + disgust + fear + sadness; neither = neutral + surprise
See YOUTUBE_PLAN.md.
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from transformers import AutoTokenizer, get_linear_schedule_with_warmup

from train_words import EMOTIONS, LONGEST, SHARES, dev_scores, predict, start_model

RATINGS = {"good": ["happiness"], "bad": ["anger", "disgust", "fear", "sadness"], "neither": ["neutral", "surprise"]}
PLACES = [[EMOTIONS.index(e) for e in names] for names in RATINGS.values()]
SMOOTH = 0.1     # allows for labels that are not certain, as in train_words.py
BALANCE = 0.75   # 0 as found, 1 every label equal
RATE = 2e-5
FROZEN = 6       # lowest layers left as they are


def soft_loss(shares_log, answers):
    """Cross-entropy with some allowance for wrong labels, one value for each text."""
    right = -shares_log.gather(1, answers[:, None])[:, 0]
    return (1 - SMOOTH) * right - SMOOTH * shares_log.mean(1)


def mixed_loss(logits, answers, rated):
    """Emotion loss for texts with an emotion, group loss for texts with a rating."""
    seven = logits.log_softmax(1)
    three = torch.stack([seven[:, p].logsumexp(1) for p in PLACES], 1)
    total = seven.new_zeros(())
    if (~rated).any():
        total = total + soft_loss(seven[~rated], answers[~rated]).sum()
    if rated.any():
        total = total + soft_loss(three[rated], answers[rated]).sum()
    return total / len(answers)


def rating_scores(table, shares):
    """Balanced accuracy for good, bad, or neither, by source."""
    guess = np.stack([shares[:, p].sum(1) for p in PLACES], 1).argmax(1)
    truth = table.rating.map(list(RATINGS).index).to_numpy()
    return {s: round(float(np.mean([(guess[rows & (truth == k)] == k).mean() for k in range(3)])), 3)
            for s in sorted(set(table.source)) for rows in [(table.source == s).to_numpy()]}


def main():
    """Train once and score the dev texts."""
    ask = argparse.ArgumentParser()
    ask.add_argument("work", type=Path)
    ask.add_argument("name")
    ask.add_argument("source", choices=["comments", "spoken"])
    ask.add_argument("--share", type=float, default=0.2)
    ask.add_argument("--steps", type=int, default=1875)
    setting = ask.parse_args()
    torch.manual_seed(0)
    random = np.random.default_rng(0)

    table = pd.read_csv(setting.work / "texts.csv", usecols=["text", "emotion", "source", "split"])
    dev = table[table.split == "dev"].reset_index(drop=True)   # the same dev texts as train_words.py
    dev = dev.groupby("source", group_keys=False).sample(frac=1, random_state=0).groupby("source").head(1000).reset_index(drop=True)
    youtube = pd.read_csv(setting.work / "youtube.csv", usecols=["text", "rating", "source", "split"])
    dev_rated = youtube[youtube.split == "dev"].groupby("source", group_keys=False).sample(frac=1, random_state=0)
    dev_rated = dev_rated.groupby("source").head(1000).reset_index(drop=True)

    # Join both kinds of text. Each is drawn first by source, then by label.
    added = youtube[(youtube.split == "train") & (youtube.source == setting.source)]
    train = pd.concat([table[table.split == "train"].rename(columns={"emotion": "label"}).assign(rated=False),
                       added.rename(columns={"rating": "label"}).assign(source="youtube", rated=True)], ignore_index=True)
    share = {k: float(v) * (1 - setting.share) for k, v in (part.split("=") for part in SHARES.split(","))}
    share["youtube"] = setting.share
    weight = train.groupby(["source", "label"]).text.transform("size") ** -BALANCE
    weight = weight / weight.groupby(train.source).transform("sum") * train.source.map(share)
    drawn = random.choice(len(train), setting.steps * 32, p=weight / weight.sum())

    tokenizer = AutoTokenizer.from_pretrained(setting.work / "base")
    model = start_model(setting.work / "base")
    model.roberta.embeddings.requires_grad_(False)
    for layer in model.roberta.encoder.layer[:FROZEN]:
        layer.requires_grad_(False)
    parts = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(parts, lr=RATE, weight_decay=0.01)
    plan = get_linear_schedule_with_warmup(optimizer, setting.steps // 10, setting.steps)
    texts, rated = train.text.tolist(), torch.tensor(train.rated.to_numpy(bool))
    answers = torch.tensor([list(RATINGS).index(k) if r else EMOTIONS.index(k) for k, r in zip(train.label, train.rated)])

    # Sort within groups of 8 batches, so batches hold texts of similar length
    batches = []
    for i in range(0, len(drawn), 256):
        group = sorted(drawn[i:i + 256], key=lambda r: len(texts[r]))
        batches += [group[k:k + 32] for k in random.permutation(range(0, 256, 32)) if group[k:k + 32]]
    began, total = time.time(), 0
    model.train()
    for step, rows in enumerate(batches, 1):
        batch = tokenizer([texts[r] for r in rows], truncation=True, max_length=LONGEST, padding=True, return_tensors="pt")
        loss = mixed_loss(model(**batch).logits, answers[rows], rated[rows])
        loss.backward()
        nn.utils.clip_grad_norm_(parts, 1)
        optimizer.step()
        plan.step()
        optimizer.zero_grad()
        total += loss.item()
        if step % 100 == 0:
            print(step, "loss", round(total / 100, 3), "minutes", round((time.time() - began) / 60, 1), flush=True)
            total = 0
    model.eval()
    folder = setting.work / setting.name
    model.save_pretrained(folder)
    tokenizer.save_pretrained(folder)
    scores = dev_scores(dev, predict(model, tokenizer, dev.text.tolist()))
    about = {**vars(setting), "work": "", "texts_added": int(rated.sum()), "dev": scores,
             "dev_average": round(float(np.mean(list(scores.values()))), 3),
             "dev_ratings": rating_scores(dev_rated, predict(model, tokenizer, dev_rated.text.tolist()))}
    (folder / "training.json").write_text(json.dumps(about, indent=1) + "\n")
    print(json.dumps(about), flush=True)


if __name__ == "__main__":
    main()
