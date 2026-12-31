"""Gather YouTube text that was rated good, bad, or neither.

    python3 get_youtube.py WORK_FOLDER

Needs: pip install pandas requests audb py3langid
Run word_data.py first: this reads WORK_FOLDER/texts.csv and tested.txt.

Writes WORK_FOLDER/youtube.csv: text, rating (good, bad, neither), source, split,
group. Keep it outside this repository. No commenter names or IDs are kept.

Three sources
    comments   Comments typed under YouTube videos. Rated mostly by an AI (Gemini),
               with some checks by a person. Made-up comments are left out.
    spoken     CMU-MOSEI: what people said in YouTube videos. Rated from -3 to 3 by
               three people who saw and heard the video.
    reviews    CMU-MOSI: spoken YouTube movie reviews, rated the same way by five
               people. Used only for the final test.

group is the video, so no video is in two splits.
"""
import re
import sys
from pathlib import Path

import audb
import numpy as np
import pandas as pd
import py3langid

COMMENTS = "https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment/resolve/main/youtube-comments-sentiment.csv"
NAMES = {"Positive": "good", "Negative": "bad", "Neutral": "neither"}
MOST = {"train": 60000, "dev": 3000, "test": 3000}   # comments kept in each split


def plain(text):
    """Letters and digits only, to find the same text twice."""
    return re.sub("[^a-z0-9]", "", text.lower())


def comments():
    """English comments of 4 to 90 words, with no pictures, links, or code.

    Speech turned into words has no emojis, so comments that rely on them are left out.
    """
    parts = []
    for part in pd.read_csv(COMMENTS, usecols=["CommentID", "VideoID", "CommentText", "Sentiment"], chunksize=100000):
        part = part[~part.CommentID.str.endswith("_aug")].dropna(subset=["CommentText"])   # "_aug" marks made-up ones
        text = part.CommentText.str.replace("[\u2018\u2019]", "'", regex=True).str.replace("[\u201c\u201d]", '"', regex=True)
        text = text.str.replace(r"@\S+", "", regex=True).str.split().str.join(" ")
        keep = text.str.split().str.len().between(4, 90) & text.map(str.isascii) & ~text.str.contains(r"https?:|www\.|[{}<>=;\\]")
        parts.append(pd.DataFrame({"text": text, "rating": part.Sentiment.map(NAMES), "group": part.VideoID})[keep])
    table = pd.concat(parts, ignore_index=True)
    table = table[~table.text.map(plain).duplicated()].sample(frac=1, random_state=0)
    videos = np.random.default_rng(0).permutation(np.sort(table.group.unique()))
    tenth = len(videos) // 10
    split = {v: "test" if i < tenth else "dev" if i < 2 * tenth else "train" for i, v in enumerate(videos)}
    table["split"] = table.group.map(split)
    # Take twice what is needed, then drop those that are not English
    table = pd.concat([table[table.split == s].head(2 * n) for s, n in MOST.items()])
    table = table[table.text.map(lambda t: py3langid.classify(t)[0] == "en")]
    return pd.concat([table[table.split == s].head(n) for s, n in MOST.items()]).assign(source="comments")


def rate(score):
    """Average rating to a word. Weak ratings, between 0 and half a point, are left out."""
    return np.select([score >= 0.5, score <= -0.5, score == 0], ["good", "bad", "neither"], "")


def rated_video(name, version):
    """Transcripts and average ratings of one of the two video sets."""
    database = audb.load(name, version=version, only_metadata=True, full_path=False, verbose=False)
    table = database["sentiment"].get()[["sentiment"]]
    table["text"] = database["transcription"].get().reindex(table.index).iloc[:, 0].astype(str)
    table = table.reset_index()
    table["rating"] = rate(table.sentiment.astype(float))
    table["group"] = table.file.str.split("/").str[-1].str[:-4]
    return table[table.rating != ""], database


def main():
    """Join the sources, keep the earlier splits, and count."""
    work = Path(sys.argv[1])
    old = pd.read_csv(work / "texts.csv", dtype={"group": str})
    tested = set((work / "tested.txt").read_text().split())
    spoken, database = rated_video("cmu-mosei", "1.2.4")
    split = {Path(f).stem: s for s in ("train", "test") for f in database[s].files}
    spoken["split"] = spoken.group.map(split)
    held = set(old.group[(old.source == "mosei") & (old.split == "dev")])   # the same held-out videos as before
    spoken.loc[spoken.group.isin(held), "split"] = "dev"
    spoken = spoken[spoken.split.notna() & ~spoken.group.isin(tested)].assign(source="spoken")
    reviews, _ = rated_video("cmu-mosi", "1.1.1")
    shared = reviews.group.isin(set(spoken.group) | tested)
    print("movie reviews also in CMU-MOSEI, left out:", reviews.group[shared].nunique(), "videos")
    reviews = reviews[~shared].assign(source="reviews", split="test")
    table = pd.concat([comments(), spoken, reviews])[["text", "rating", "source", "split", "group"]]
    table["text"] = table.text.str.split().str.join(" ")
    table = table[table.text.str.contains("[A-Za-z]", na=False)]
    # No text from any test may be in training or used for choices
    code = table.text.map(plain)
    late = set(code[table.split == "test"]) | set(old.text[old.split.isin(["test", "check"])].astype(str).map(plain))
    table = table[(table.split == "test") | ~(code.isin(late) & (code.str.len() > 15))]
    table.to_csv(work / "youtube.csv", index=False)
    print(table.groupby(["split", "source", "rating"]).size().unstack(fill_value=0).to_string())


if __name__ == "__main__":
    main()
