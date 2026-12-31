"""Numbers for the YouTube ratings paper that youtube_final.json does not hold.

    python3 youtube_numbers.py WORK_FOLDER

WORK_FOLDER holds texts.csv (word_data.py) and youtube.csv (get_youtube.py).
Trains nothing and scores nothing. It counts texts, repeats the random draw of
train_words_youtube.py to see how many different texts were used, and works out
accuracy and F1 from the saved confusion tables. Writes youtube_numbers.json
beside this file: totals only, no text and no video names.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
FINAL = HERE.parents[1] / "voice-sample/word-emotion/youtube_final.json"
SHARES = {"envent": .25, "empathetic": .2, "mosei": .25, "goemotions": .15, "meld": .15}   # as in train_words.py
SHARE, STEPS, BALANCE = .2, 1875, .75                                                      # as in train_words_youtube.py
GROUP = {"happiness": "good", "anger": "bad", "disgust": "bad", "fear": "bad", "sadness": "bad", "neutral": "neither", "surprise": "neither"}


def plain(text):
    """Letters and digits only, to find the same text twice."""
    return text.astype(str).str.lower().str.replace("[^a-z0-9]", "", regex=True)


def drawn(texts, youtube, source):
    """Repeat the training draw, and count draws and different texts from the added source."""
    added = youtube[(youtube.split == "train") & (youtube.source == source)]
    train = pd.concat([texts[texts.split == "train"].rename(columns={"emotion": "label"})[["text", "label", "source"]],
                       added.rename(columns={"rating": "label"}).assign(source="youtube")[["text", "label", "source"]]], ignore_index=True)
    share = {k: v * (1 - SHARE) for k, v in SHARES.items()} | {"youtube": SHARE}
    weight = train.groupby(["source", "label"]).text.transform("size") ** -BALANCE
    weight = weight / weight.groupby(train.source).transform("sum") * train.source.map(share)
    rows = np.random.default_rng(0).choice(len(train), STEPS * 32, p=weight / weight.sum())
    rows = rows[(train.source == "youtube").to_numpy()[rows]]
    return {"draws": len(rows), "different_texts": len(set(rows)), "draws_by_rating": train.label.iloc[rows].value_counts().to_dict()}


def summary(counts):
    """Accuracy and macro F1 from a table of counts, rows being the labels."""
    c = np.array(counts)
    there = c.sum(1) > 0
    f1 = 2 * np.diag(c) / np.maximum(c.sum(0) + c.sum(1), 1)
    return {"accuracy": round(float(np.trace(c) / c.sum()), 3), "macro_f1": round(float(f1[there].mean()), 3),
            "always_commonest": round(float(c.sum(1).max() / c.sum()), 3)}


def main():
    """Count everything and save it."""
    work = Path(sys.argv[1])
    texts = pd.read_csv(work / "texts.csv", dtype={"group": str})
    youtube = pd.read_csv(work / "youtube.csv", dtype={"group": str})
    words = youtube.text.str.split().str.len()
    counts = {}
    for (source, split), rows in youtube.groupby(["source", "split"]):
        w = words[rows.index]
        counts[f"{source} {split}"] = {"texts": len(rows), "videos": int(rows.group.nunique()), "ratings": rows.rating.value_counts().to_dict(),
                                       "words_mean": round(float(w.mean()), 1), "words_median": float(w.median()), "words_max": int(w.max())}
    # Spoken passages that already taught emotions, and how the two kinds of label compare
    spoken = youtube[(youtube.source == "spoken") & (youtube.split == "train")]
    emotion = texts[(texts.source == "mosei") & (texts.split == "train")]
    known = dict(zip(plain(emotion.text), emotion.emotion))
    label = plain(spoken.text).map(known)
    both = spoken[label.notna()].assign(emotion=label)
    fit = both.emotion.map(GROUP) == both.rating
    repeat = {"passages": len(spoken), "also_in_emotion_training": len(both), "groups_agree": round(float(fit.mean()), 3),
              "groups_agree_by_rating": {r: round(float(fit[both.rating == r].mean()), 3) for r in ("good", "bad", "neither")},
              "emotions_by_rating": {r: both.emotion[both.rating == r].value_counts().to_dict() for r in ("good", "bad", "neither")}}
    final = json.loads(FINAL.read_text())
    other = {part: {name: {m: summary(r[m]["confusion_rows_truth"]) for m in ("present", "comments", "spoken")} for name, r in final[part].items()}
             for part in ("emotions", "good_or_bad", "good_bad_or_neither")}
    result = {"texts": counts, "drawn": {s: drawn(texts, youtube, s) for s in ("comments", "spoken")}, "spoken_repeats": repeat, "other_measures": other}
    (HERE / "youtube_numbers.json").write_text(json.dumps(result, indent=1) + "\n")
    print(json.dumps({k: result[k] for k in ("drawn", "spoken_repeats")}, indent=1))


if __name__ == "__main__":
    main()
