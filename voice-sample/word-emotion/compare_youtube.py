"""Compare the present words model with those that also learned from YouTube ratings.

    python3 compare_youtube.py WORK_FOLDER

WORK_FOLDER holds texts.csv, youtube.csv, and three packaged models from
export_words.py: words-w1 (the present one), words-yt-comments, words-yt-spoken.
It also holds each new model's training.json, whose dev scores decide which one
the published rule is applied to.

This scores the final sets. Run it once. It writes WORK_FOLDER/youtube_final.json.
The plan and the rule are in YOUTUBE_PLAN.md. Passages are read as on the website,
in groups of sentences up to 80 words.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix

from compare_words import CHECKS, EMOTIONS, NEW_SETS, REPEATS, Reader, balanced
from train_words_youtube import PLACES, RATINGS

MODELS = {"present": "words-w1", "comments": "words-yt-comments", "spoken": "words-yt-spoken"}
READING = "80"
RATING_NAMES = list(RATINGS)


def limits(values):
    """The middle 95% of resampled values."""
    return [round(float(v), 3) for v in np.percentile(values, [2.5, 97.5])]


def score(truth, guesses, groups, names):
    """Balanced accuracy of each model, and gains over the present one.

    Every model is scored on the same resampled groups, so gains are paired.
    """
    random = np.random.default_rng(1)
    members = [np.flatnonzero(groups == g) for g in np.unique(groups)]
    draws = {m: [] for m in guesses}
    for _ in range(REPEATS):
        pick = np.concatenate([members[i] for i in random.integers(0, len(members), len(members))])
        for m in guesses:
            draws[m].append(balanced(truth[pick], guesses[m][pick]))
    out = {"texts": len(truth), "groups": len(members), "chance": round(1 / len(set(truth)), 3)}
    gains = {}
    for m, guess in guesses.items():
        out[m] = {"balanced_accuracy": round(balanced(truth, guess), 3), "interval_95": limits(draws[m]),
                  "found": {n: round(float((guess[truth == n] == n).mean()), 3) for n in names if (truth == n).any()},
                  "confusion_rows_truth": confusion_matrix(truth, guess, labels=names).tolist()}
        if m != "present":
            gains[m] = np.array(draws[m]) - np.array(draws["present"])
            out[m]["gain"] = round(balanced(truth, guess) - balanced(truth, guesses["present"]), 3)
            out[m]["gain_95"] = limits(gains[m])
    return out, gains


def main():
    """Score everything, then apply the rule to the model chosen on dev texts."""
    work = Path(sys.argv[1])
    readers = {m: Reader(work / folder) for m, folder in MODELS.items()}
    dev = {m: json.loads((work / f"yt-{m}" / "training.json").read_text()) for m in ("comments", "spoken")}
    chosen = max(dev, key=lambda m: dev[m]["dev_average"])

    texts = pd.read_csv(work / "texts.csv", dtype={"group": str})
    texts = texts[texts.split.isin(["test", "check"])].reset_index(drop=True)
    shares = {m: r.shares(texts.text.tolist(), READING) for m, r in readers.items()}
    emotions, gains = {}, {}
    for name in NEW_SETS + CHECKS:
        rows = (texts.source == name).to_numpy()
        guesses = {m: np.array(EMOTIONS)[s[rows].argmax(1)] for m, s in shares.items()}
        emotions[name], gains[name] = score(texts.emotion.to_numpy()[rows], guesses, texts.group.to_numpy()[rows], EMOTIONS)

    rated = pd.read_csv(work / "youtube.csv", dtype={"group": str})
    rated = rated[rated.split == "test"].reset_index(drop=True)
    shares = {m: np.stack([s[:, p].sum(1) for p in PLACES], 1)
              for m, s in ((m, r.shares(rated.text.tolist(), READING)) for m, r in readers.items())}
    three, two = {}, {}
    for name in ("comments", "spoken", "reviews"):
        rows = (rated.source == name).to_numpy()
        truth, groups = rated.rating.to_numpy()[rows], rated.group.to_numpy()[rows]
        guesses = {m: np.array(RATING_NAMES)[s[rows].argmax(1)] for m, s in shares.items()}
        three[name], _ = score(truth, guesses, groups, RATING_NAMES)
        clear = truth != "neither"        # good against bad only
        guesses = {m: np.array(RATING_NAMES[:2])[s[rows][clear][:, :2].argmax(1)] for m, s in shares.items()}
        two[name], _ = score(truth[clear], guesses, groups[clear], RATING_NAMES[:2])

    rule = {"chosen_on_dev": chosen}
    for m in dev:
        mean = np.mean([gains[s][m] for s in NEW_SETS], axis=0)
        rule[m] = {"mean_gain": round(float(np.mean([emotions[s][m]["gain"] for s in NEW_SETS])), 3), "mean_gain_95": limits(mean),
                   "gain_above_zero": limits(mean)[0] > 0,
                   "no_set_falls_over_2": all(emotions[s][m]["gain"] >= -0.02 for s in NEW_SETS + CHECKS)}
    rule["replace"] = rule[chosen]["gain_above_zero"] and rule[chosen]["no_set_falls_over_2"]
    result = {"reading": READING, "dev": dev, "rule": rule, "emotions": emotions,
              "good_or_bad": two, "good_bad_or_neither": three}
    (work / "youtube_final.json").write_text(json.dumps(result, indent=1) + "\n")
    print(json.dumps(rule, indent=1))
    for title, part in (("emotions", emotions), ("good or bad", two), ("good, bad, neither", three)):
        for name, r in part.items():
            print(title, name, r["texts"], {m: (r[m]["balanced_accuracy"], r[m].get("gain"), r[m].get("gain_95")) for m in MODELS})


if __name__ == "__main__":
    main()
