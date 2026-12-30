"""How long the clips were, for the tables in docs/AFFECT_PAPER.md.

    python3 clip_lengths.py CREMA_FOLDER MELD_FOLDER TEST_CLIPS_CSV

The first two folders are the ones train_affect.py uses. TEST_CLIPS_CSV is the
list test_affect.py uses, and its paths must open from the current folder.
Lengths are of the original files, before anything is cut at 8 seconds.
Reads only each file's header, so it takes seconds. Writes clip_lengths.json.
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

from affect_data import EMOTIONS, HERE, MAX_SECONDS


def describe(files, emotions):
    """Lengths in seconds, and what cutting at 8 seconds removes."""
    info = [sf.info(str(file)) for file in files]
    seconds, emotions = np.array([i.duration for i in info]), np.array(emotions)
    number = lambda value: round(float(value), 2)
    return {
        "clips": len(seconds),
        "hours": number(seconds.sum() / 3600),
        "hours_used": number(np.minimum(seconds, MAX_SECONDS).sum() / 3600),
        "shortest": number(seconds.min()), "longest": number(seconds.max()),
        "average": number(seconds.mean()), "sd": number(seconds.std()),
        "percentiles_5_25_50_75_95": [number(v) for v in np.percentile(seconds, [5, 25, 50, 75, 95])],
        "under_2_seconds_pct": round(100 * float((seconds < 2).mean()), 1),
        "over_8_seconds": int((seconds > MAX_SECONDS).sum()),
        "median_by_emotion": {e: number(np.median(seconds[emotions == e])) for e in EMOTIONS if (emotions == e).any()},
        "samples_per_second": sorted({i.samplerate for i in info}),
        "channels": sorted({i.channels for i in info}),
    }


def main():
    """Describe each training source, then each test set."""
    folders = {"crema": (Path(sys.argv[1]), ".wav"), "meld": (Path(sys.argv[2]), ".flac")}
    training = list(csv.DictReader(open(HERE / "training_clips.csv")))
    test = list(csv.DictReader(open(sys.argv[3])))
    results = {"training": {}, "test": {}}
    for source, (folder, ending) in folders.items():
        part = [c for c in training if c["source"] == source]
        results["training"][source] = describe([folder / (c["clip"] + ending) for c in part], [c["emotion"] for c in part])
    for name in dict.fromkeys(row["set"] for row in test):
        part = [row for row in test if row["set"] == name]
        results["test"][name] = describe([row["path"] for row in part], [row["emotion"] for row in part])
    (HERE / "clip_lengths.json").write_text(json.dumps(results, indent=1) + "\n")
    for group in results.values():
        for name, values in group.items():
            print(name, values)


if __name__ == "__main__":
    main()
