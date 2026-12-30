"""Shared pieces for the emotion model: reading audio, clip lists, and scoring.

Used by train_affect.py, export_affect.py, and test_affect.py. Nothing here is
loaded by the website.
"""
from math import gcd
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from sklearn.metrics import f1_score, recall_score

HERE = Path(__file__).parent

# Order of the six results. The config.json files in
# ../affect-models/ must list the labels in this same order.
EMOTIONS = ["ANG", "DIS", "FEA", "HAP", "NEU", "SAD"]

SAMPLE_RATE = 16000   # samples per second that Whisper requires
MAX_SECONDS = 8       # longer clips are cut here, for speed

# The model this one starts from: OpenAI's open speech model
WHISPER = "openai/whisper-small.en"


def read_audio(path, max_seconds=MAX_SECONDS):
    """Return one channel of audio at 16,000 samples a second."""
    audio, rate = sf.read(path, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if rate != SAMPLE_RATE:
        shared = gcd(rate, SAMPLE_RATE)
        audio = resample_poly(audio, SAMPLE_RATE // shared, rate // shared).astype("float32")
    return audio[: SAMPLE_RATE * max_seconds]


def score(truth, chosen):
    """Accuracy measures for one set of clips.

    Balanced accuracy is the average of the share found for each emotion, so a
    common emotion cannot hide poor results on a rare one.
    """
    names = [emotion for emotion in EMOTIONS if emotion in set(truth)]
    found = recall_score(truth, chosen, labels=names, average=None, zero_division=0)
    return {
        "clips": len(truth),
        "balanced_accuracy": round(float(found.mean()), 3),
        "macro_f1": round(float(f1_score(truth, chosen, labels=names, average="macro", zero_division=0)), 3),
        "found_by_emotion": {name: round(float(value), 3) for name, value in zip(names, found)},
    }


def interval(truth, chosen, speakers, repeats=1000):
    """95% interval for balanced accuracy.

    Whole speakers are drawn again and again, because clips from one person are
    alike and are not independent evidence.
    """
    random = np.random.default_rng(0)
    truth, chosen, speakers = map(np.asarray, (truth, chosen, speakers))
    names = np.unique(speakers)
    rows = {name: np.flatnonzero(speakers == name) for name in names}
    values = []
    for _ in range(repeats):
        pick = np.concatenate([rows[name] for name in random.choice(names, len(names))])
        values.append(score(truth[pick], chosen[pick])["balanced_accuracy"])
    return [round(float(value), 3) for value in np.percentile(values, [2.5, 97.5])]
