"""Collect the natural and improvised speech used to retrain the emotion model.

    python3 get_natural_speech.py WORK_FOLDER TESTED_VIDEOS.txt

Needs: pip install audb soundfile scipy pandas requests

Writes WORK_FOLDER/clips.csv and WORK_FOLDER/audio/*.flac (16,000 samples a
second). Keep WORK_FOLDER outside this repository: the clips are of real people.
Safe to stop and start again; clips already saved are skipped.

TESTED_VIDEOS.txt lists the CMU-MOSEI videos, one a line, that were used in
check_natural_speech.py. They are never used here.

CMU-MOSEI   from audEERING's copy, using the split published with it.
            Label: the highest-rated emotion, or neutral if all ratings are 0.
            Ties, and clips where surprise is highest, are left out.
EARS        the improvised ("freeform") recordings only. Each file is read
            straight out of the large archive, so 60 GB need not be downloaded.
            About 30 seconds each, cut into 8-second pieces.
"""
import csv
import io
import shutil
import sys
import zipfile
from math import gcd
from pathlib import Path

import audb
import numpy as np
import pandas as pd
import requests
import soundfile as sf
from scipy.signal import resample_poly

RATE = 16000
MOSEI = {"anger": "ANG", "disgust": "DIS", "fear": "FEA", "happiness": "HAP", "sadness": "SAD"}
EARS = {"anger": "ANG", "disgust": "DIS", "fear": "FEA", "sadness": "SAD", "neutral": "NEU",
        "amusement": "HAP", "extasy": "HAP"}   # "extasy" is how EARS spells it
EARS_URL = "https://github.com/facebookresearch/ears_dataset/releases/download/dataset/p{:03d}.zip"
EARS_DEV = 15          # people kept out of training
MOST_TRAIN = 1500      # clips for each emotion
MOST_TEST = 400
TRAIN_SECONDS = 8      # training clips are cut here
TEST_SECONDS = 60      # test clips are kept whole up to here
FIELDS = ["clip", "source", "split", "group", "emotion", "seconds", *MOSEI, "surprise"]


class RemoteFile(io.RawIOBase):
    """A file on a web server, read a little at a time."""

    def __init__(self, url):
        """Find the file's final address and size."""
        self.web = requests.Session()
        reply = self.web.head(url, allow_redirects=True)
        self.url, self.size, self.at = reply.url, int(reply.headers["content-length"]), 0

    def readable(self):
        """Reading is allowed."""
        return True

    def seekable(self):
        """Jumping to another place is allowed."""
        return True

    def tell(self):
        """Where we are."""
        return self.at

    def seek(self, offset, whence=0):
        """Move to another place."""
        self.at = offset + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, space):
        """Fetch just enough to fill the space given."""
        if self.at >= self.size:
            return 0
        last = min(self.at + len(space), self.size) - 1
        reply = self.web.get(self.url, headers={"Range": f"bytes={self.at}-{last}"}, timeout=60)
        reply.raise_for_status()
        space[: len(reply.content)] = reply.content
        self.at += len(reply.content)
        return len(reply.content)


def choose_mosei(tested):
    """The CMU-MOSEI clips to use, with their split and label."""
    database = audb.load("cmu-mosei", version="1.2.4", only_metadata=True, full_path=False, verbose=False)
    table = database["emotion"].get().reset_index()
    split = {file: name for name in ("train", "dev", "test") for file in database[name].files}
    table["split"] = table.file.map(split)
    table["group"] = table.file.str.split("/").str[-1].str[:-4]
    table["seconds"] = (table.end - table.start).dt.total_seconds()
    ratings = table[[*MOSEI, "surprise"]].to_numpy(float)
    top = ratings.max(1)
    single = (ratings == top[:, None]).sum(1) == 1
    names = np.array([*MOSEI.values(), "SUR"])
    table["emotion"] = np.where(top == 0, "NEU", names[ratings.argmax(1)])
    keep = ((top == 0) | single) & (table.emotion != "SUR") & table.split.notna()
    keep &= table.seconds.between(1, 30) & ~table.group.isin(tested)
    table, top = table[keep], top[keep]
    # Weak happiness is very common. For training, prefer clearer examples.
    table = table[(table.split != "train") | (table.emotion != "HAP") | (top > 0.6)]
    parts = []
    for (name, _), rows in table.groupby(["split", "emotion"]):
        parts.append(rows.sample(min(len(rows), MOST_TRAIN if name == "train" else MOST_TEST), random_state=0))
    return pd.concat(parts)


def resample(sound, rate):
    """One channel at 16,000 samples a second."""
    if sound.ndim > 1:
        sound = sound.mean(1)
    if rate == RATE:
        return sound
    shared = gcd(rate, RATE)
    return resample_poly(sound, RATE // shared, rate // shared).astype("float32")


def main():
    """Fetch both sources and list what was saved."""
    work, tested = Path(sys.argv[1]), set(Path(sys.argv[2]).read_text().split())
    audio, cache = work / "audio", work / "cache"
    audio.mkdir(parents=True, exist_ok=True)
    listing = work / "clips.csv"
    done = {row["clip"] for row in csv.DictReader(open(listing))} if listing.exists() else set()
    out = open(listing, "a", newline="")
    write = csv.DictWriter(out, FIELDS, restval="")
    if not done:
        write.writeheader()

    def save(name, sound, **about):
        """Save one clip and add it to the list."""
        sf.write(audio / (name + ".flac"), sound, RATE)
        write.writerow({"clip": name, "seconds": round(len(sound) / RATE, 2), **about})

    for person in range(1, 108):
        if any(name.startswith(f"ears_p{person:03d}") for name in done):
            continue
        try:
            archive = zipfile.ZipFile(io.BufferedReader(RemoteFile(EARS_URL.format(person)), 1 << 20))
        except Exception as problem:
            print("EARS", person, problem, flush=True)
            continue
        for word, emotion in EARS.items():
            try:
                sound, rate = sf.read(io.BytesIO(archive.read(f"p{person:03d}/emo_{word}_freeform.wav")), dtype="float32")
            except KeyError:
                continue  # not everyone recorded every emotion
            sound = resample(sound, rate)
            size = TRAIN_SECONDS * RATE
            pieces = [p for p in (sound[i:i + size] for i in range(0, len(sound), size)) if len(p) > 3 * RATE]
            for number, piece in enumerate(pieces[:2 if emotion == "HAP" else 4]):
                save(f"ears_p{person:03d}_{word}_{number}", piece, source="ears", emotion=emotion,
                     split="dev" if person > 107 - EARS_DEV else "train", group=f"p{person:03d}")
        out.flush()
        print("EARS", person, flush=True)

    table = choose_mosei(tested)
    print(table.groupby(["split", "emotion"]).size().unstack(), flush=True)
    files = [f for f, rows in table.groupby("file") if not {f"mosei_{i}" for i in rows.index} <= done]
    for start in range(0, len(files), 100):
        batch = files[start:start + 100]
        loaded = audb.load("cmu-mosei", version="1.2.4", media=batch, num_workers=4, verbose=False, cache_root=str(cache))
        folder = Path(loaded.root)
        for file in batch:
            sound, rate = sf.read(folder / file, dtype="float32")
            for number, row in table[table.file == file].iterrows():
                if f"mosei_{number}" in done:
                    continue
                at = int(row["start"].total_seconds() * rate)
                longest = TRAIN_SECONDS if row.split == "train" else TEST_SECONDS
                clip = resample(sound[at:at + int(min(row.seconds, longest) * rate)], rate)
                if len(clip) < 0.8 * RATE:
                    continue
                save(f"mosei_{number}", clip, source="mosei", split=row.split, group=row["group"], emotion=row.emotion,
                     **{e: round(float(row[e]), 3) for e in [*MOSEI, "surprise"]})
        out.flush()
        shutil.rmtree(cache, ignore_errors=True)
        print("CMU-MOSEI videos", start + len(batch), "of", len(files), flush=True)


if __name__ == "__main__":
    main()
