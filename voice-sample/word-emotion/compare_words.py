"""Compare the present and the retrained words models on the same texts.

    python3 compare_words.py WORK_FOLDER dev  NEW [reading ...]
    python3 compare_words.py WORK_FOLDER test NEW reading

NEW is a packaged model folder from export_words.py. WORK_FOLDER also holds
baseonnx, the model the website used first: config.json, tokenizer.json, and
model_quantized.onnx from SamLowe/roberta-base-go_emotions-onnx.

"dev" may be run often, to choose settings. "test" is for the end. It scores the
final sets once, applies the published rule, and writes WORK_FOLDER/words_final.json.

reading says how much is read at once:
    sentence   one sentence at a time, then averaged by length
    N          neighboring sentences joined, up to N words, then averaged
The present model is always read by sentence, as the website reads it.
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

from word_data import GO_NAMES

EMOTIONS = list(GO_NAMES)
SENTENCE_WORDS = 40       # longer sentences are cut here
NEW_SETS = ["envent", "mosei", "brighter"]
CHECKS = ["isear", "meld"]
REPEATS = 2000


def cut(text, reading):
    """The pieces of a text that are read one at a time."""
    most = SENTENCE_WORDS if reading == "sentence" else int(reading)
    pieces = []
    for sentence in re.split(r"(?<=[.?!])\s+", text.strip()):
        words = sentence.split()
        for i in range(0, len(words), most):
            part = words[i:i + most]
            if reading != "sentence" and pieces and len(pieces[-1]) + len(part) <= most:
                pieces[-1] = pieces[-1] + part
            else:
                pieces.append(part)
    pieces = [" ".join(p) for p in pieces]
    return [p for p in pieces if re.search("[A-Za-z0-9]", p)]


class Reader:
    """A packaged words model that gives seven shares for a text."""

    def __init__(self, folder):
        """Open the model and find which of its labels belong to each emotion."""
        folder = Path(folder)
        labels = json.loads((folder / "config.json").read_text())["id2label"]
        place = {name: int(i) for i, name in labels.items()}
        self.groups = None if len(place) == len(EMOTIONS) else [[place[n] for n in names.split()] for names in GO_NAMES.values()]
        self.tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
        self.tokenizer.enable_truncation(256)
        self.tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
        file = next(p for p in (folder / "onnx" / "model_quantized.onnx", folder / "model_quantized.onnx") if p.exists())
        self.session = onnxruntime.InferenceSession(str(file))

    def shares(self, texts, reading):
        """Seven shares that add to 1, for each text."""
        parts = [(i, piece) for i, text in enumerate(texts) for piece in cut(text, reading)]
        parts.sort(key=lambda item: len(item[1]))
        out = np.zeros((len(texts), len(EMOTIONS)))
        for start in range(0, len(parts), 16):
            batch = parts[start:start + 16]
            coded = self.tokenizer.encode_batch([p for _, p in batch])
            raw = self.session.run(None, {"input_ids": np.array([c.ids for c in coded]),
                                          "attention_mask": np.array([c.attention_mask for c in coded])})[0]
            if self.groups:   # 28 separate feelings, added up in groups
                value = 1 / (1 + np.exp(-raw))
                value = np.stack([value[:, g].sum(1) for g in self.groups], 1)
            else:             # seven emotions that already share 1
                value = np.exp(raw - raw.max(1, keepdims=True))
            value /= value.sum(1, keepdims=True)
            for (i, piece), row in zip(batch, value):
                out[i] += row * len(piece.split())
        return out / np.maximum(out.sum(1, keepdims=True), 1e-9)


def balanced(truth, guess):
    """Share named correctly, averaged over the emotions present."""
    return recall_score(truth, guess, labels=sorted(set(truth)), average="macro", zero_division=0)


def compare(table, shares):
    """Old and new accuracy, and the gain with resampled intervals."""
    random = np.random.default_rng(1)
    out, gains = {}, {}
    for name in dict.fromkeys(table.source):
        rows = np.flatnonzero(table.source == name)
        truth, groups = table.emotion.to_numpy()[rows], table.group.astype(str).to_numpy()[rows]
        guess = {k: np.array(EMOTIONS)[v[rows].argmax(1)] for k, v in shares.items()}
        members = [np.flatnonzero(groups == g) for g in np.unique(groups)]
        draws = {k: [] for k in guess}
        for _ in range(REPEATS):
            pick = np.concatenate([members[i] for i in random.integers(0, len(members), len(members))])
            for k in guess:
                draws[k].append(balanced(truth[pick], guess[k][pick]))
        gains[name] = np.array(draws["new"]) - np.array(draws["old"])
        limits = lambda v: [round(float(x), 3) for x in np.percentile(v, [2.5, 97.5])]
        out[name] = {"texts": len(rows), "groups": len(members), "chance": round(1 / len(set(truth)), 3)}
        for k in guess:
            out[name][k] = {"balanced_accuracy": round(balanced(truth, guess[k]), 3), "interval_95": limits(draws[k]),
                            "found": {e: round(float((guess[k][truth == e] == e).mean()), 3) for e in EMOTIONS if (truth == e).any()},
                            "confusion_rows_truth": confusion_matrix(truth, guess[k], labels=EMOTIONS).tolist()}
        out[name]["gain"] = round(balanced(truth, guess["new"]) - balanced(truth, guess["old"]), 3)
        out[name]["gain_95"] = limits(gains[name])
    return out, gains


def main():
    """Score development texts for choices, or the final texts once."""
    work, part, new, readings = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4:] or ["sentence", "40", "80"]
    table = pd.read_csv(work / "texts.csv", dtype={"group": str})
    old = Reader(work / "baseonnx")
    model = Reader(new)
    if part == "dev":
        table = table[table.split == "dev"].sample(frac=1, random_state=0).groupby("source").head(1000).reset_index(drop=True)
        for label, reader, reading in [("present", old, "sentence")] + [("new", model, r) for r in readings]:
            guess = np.array(EMOTIONS)[reader.shares(table.text.tolist(), reading).argmax(1)]
            scores = {s: round(balanced(table.emotion[table.source == s], guess[table.source == s]), 3) for s in sorted(set(table.source))}
            print(label, reading, scores, "average", round(float(np.mean(list(scores.values()))), 3), flush=True)
        return
    table = table[table.split.isin(["test", "check"])].reset_index(drop=True)
    texts = table.text.tolist()
    result, gains = compare(table, {"old": old.shares(texts, "sentence"), "new": model.shares(texts, readings[0])})
    mean = np.mean([gains[s] for s in NEW_SETS], axis=0)
    limits = [round(float(x), 3) for x in np.percentile(mean, [2.5, 97.5])]
    rule = {"mean_gain": round(float(np.mean([result[s]["gain"] for s in NEW_SETS])), 3), "mean_gain_95": limits,
            "all_above_zero": limits[0] > 0, "no_new_set_falls_over_2": all(result[s]["gain"] >= -0.02 for s in NEW_SETS),
            "no_check_falls_over_2": all(result[s]["gain"] >= -0.02 for s in CHECKS)}
    rule["adopt"] = rule["all_above_zero"] and rule["no_new_set_falls_over_2"] and rule["no_check_falls_over_2"]
    result = {"emotions": EMOTIONS, "reading": readings[0], "rule": rule, "sets": result}
    (work / "words_final.json").write_text(json.dumps(result, indent=1) + "\n")
    print(json.dumps(rule), {s: (r["old"]["balanced_accuracy"], r["new"]["balanced_accuracy"], r["gain_95"]) for s, r in result["sets"].items()})


if __name__ == "__main__":
    main()
