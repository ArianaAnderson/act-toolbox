"""Tests the "emotion in the words" estimate on public text.

The website does not use this file. It runs the same compressed model as the
website, with the same rules as assets/word-emotion.js: cut the text into
sentences, join 28 feelings into seven emotions, and average by sentence length.
Nothing is trained or adjusted here, so all of the text below is new to the rules.

Steps, from this folder:
    pip install numpy pandas scikit-learn onnxruntime tokenizers
    python test_word_emotion.py FOLDER
FOLDER must hold:
    config.json, tokenizer.json, model_quantized.onnx
        from https://huggingface.co/SamLowe/roberta-base-go_emotions-onnx
        (the last one is in its onnx folder), version in assets/config.js
    meld_test.csv   test_sent_emo.csv from https://github.com/declare-lab/MELD
    isear.csv       https://huggingface.co/datasets/gsri-18/ISEAR-dataset-complete
It writes results.json here. The texts themselves are not copied.
"""

import json
import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime
import pandas as pd
from sklearn.metrics import confusion_matrix, recall_score
from tokenizers import Tokenizer

FOLDER = Path(sys.argv[1])

# The same grouping as GROUPS in assets/word-emotion.js
GROUPS = {
    "anger": ["anger", "annoyance", "disapproval"],
    "disgust": ["disgust"],
    "fear": ["fear", "nervousness"],
    "happiness": ["joy", "amusement", "approval", "excitement", "gratitude", "love", "optimism",
                  "relief", "pride", "admiration", "desire", "caring"],
    "sadness": ["sadness", "disappointment", "embarrassment", "grief", "remorse"],
    "surprise": ["surprise", "realization", "confusion", "curiosity"],
    "neutral": ["neutral"],
}
EMOTIONS = list(GROUPS)
MAX_SENTENCE_WORDS = 40
BATCH = 16          # sentences scored together, only to save time
RESAMPLES = 2000    # for the 95% intervals

# ---- The model ---------------------------------------------------------------
labels = {name: int(i) for i, name in json.loads((FOLDER / "config.json").read_text())["id2label"].items()}
columns = [[labels[name] for name in names] for names in GROUPS.values()]
tokenizer = Tokenizer.from_file(str(FOLDER / "tokenizer.json"))
tokenizer.enable_truncation(512)
tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
model = onnxruntime.InferenceSession(str(FOLDER / "model_quantized.onnx"))


def split_sentences(text):
    """Cut after . ? or !, and cut very long sentences again."""
    pieces = []
    for sentence in re.split(r"(?<=[.?!])\s+", text.strip()):
        words = sentence.split()
        pieces += [" ".join(words[i:i + MAX_SENTENCE_WORDS]) for i in range(0, len(words), MAX_SENTENCE_WORDS)]
    return [piece for piece in pieces if re.search("[A-Za-z0-9]", piece)]


def score(texts):
    """Seven shares that add to 1, for each text."""
    # Sentences of all texts, remembering which text each came from
    sentences = [(i, piece) for i, text in enumerate(texts) for piece in split_sentences(text)]
    sentences.sort(key=lambda item: len(item[1]))  # similar lengths together is faster
    result = np.zeros((len(texts), len(EMOTIONS)))
    for start in range(0, len(sentences), BATCH):
        batch = sentences[start:start + BATCH]
        coded = tokenizer.encode_batch([piece for _, piece in batch])
        raw = model.run(None, {"input_ids": np.array([c.ids for c in coded]),
                               "attention_mask": np.array([c.attention_mask for c in coded])})[0]
        chance = 1 / (1 + np.exp(-raw))
        for (i, piece), row in zip(batch, chance):
            sums = np.array([row[group].sum() for group in columns])
            result[i] += sums / sums.sum() * len(piece.split())  # longer sentences count more
    return result / np.maximum(result.sum(1, keepdims=True), 1e-9)


def balanced(truth, guess):
    """Share named correctly, averaged over the emotions present."""
    return recall_score(truth, guess, labels=sorted(set(truth)), average="macro", zero_division=0)


def summarize(truth, shares, groups):
    """Accuracy for one set. groups says which texts belong together."""
    guess = np.array(EMOTIONS)[shares.argmax(1)]
    random = np.random.default_rng(1)
    members = [np.flatnonzero(groups == g) for g in np.unique(groups)]
    repeats = []
    for _ in range(RESAMPLES):
        rows = np.concatenate([members[i] for i in random.integers(0, len(members), len(members))])
        repeats.append(balanced(truth[rows], guess[rows]))
    return {
        "texts": len(truth),
        "balanced_accuracy": round(balanced(truth, guess), 3),
        "interval_95": [round(float(x), 3) for x in np.percentile(repeats, [2.5, 97.5])],
        "chance": round(1 / len(set(truth)), 3),
        "found": {e: round(float((guess[truth == e] == e).mean()), 3) for e in EMOTIONS if (truth == e).any()},
        "correct_when_named": {e: round(float((truth[guess == e] == e).mean()), 3) for e in EMOTIONS if (guess == e).any()},
        "confusion_rows_truth": confusion_matrix(truth, guess, labels=EMOTIONS).tolist(),
    }


results = {"emotions": EMOTIONS}

# MELD: lines from the TV show Friends, labeled by people who watched the scene.
# Lines from one conversation stay together when making the interval.
meld = pd.read_csv(FOLDER / "meld_test.csv")
truth = meld.Emotion.replace("joy", "happiness").to_numpy()
shares = score(meld.Utterance.str.replace("\u2019", "'").tolist())
results["meld_test"] = summarize(truth, shares, meld.Dialogue_ID.to_numpy())
long = (meld.Utterance.str.split().str.len() >= 5).to_numpy()  # the website needs five words
results["meld_test_5_words_or_more"] = summarize(truth[long], shares[long], meld.Dialogue_ID.to_numpy()[long])

# ISEAR: people describing a time they felt an emotion they were asked about.
# Shame and guilt are left out, because the website does not report them.
isear = pd.read_csv(FOLDER / "isear.csv").dropna(subset=["content"])
isear["emotion"] = isear.emotion.str.strip().replace("joy", "happiness")
isear["content"] = isear.content.str.split().str.join(" ")  # line breaks to spaces
isear = isear[isear.emotion.isin(EMOTIONS) & (isear.content.str.split().str.len() >= 5)]
isear = isear.drop_duplicates("content")
shares = score(isear.content.tolist())
results["isear"] = summarize(isear.emotion.to_numpy(), shares, np.arange(len(isear)))

Path(__file__).with_name("results.json").write_text(json.dumps(results, indent=1) + "\n")
print(json.dumps(results, indent=1))
