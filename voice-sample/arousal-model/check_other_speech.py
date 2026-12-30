#!/usr/bin/env python3
"""Voice arousal: test the finished model on three sets it has never heard.

    python3 check_other_speech.py CLIPS_CSV

CLIPS_CSV is the same list that ../affect-training/test_affect.py uses.
train_arousal.py tested new speakers, but only from CREMA-D, the set it learned
from. This asks the harder question: does it work on other recordings?
Answer: it still ranks clips, but calls nearly all of them high. See README.md.

Nothing is fitted here. Each clip is changed to the 16,000 samples a second and
one channel that read_wav.mjs needs, measured with the website's own vocal.js,
and scored with the numbers in assets/arousal-model.js. Clips are scored whole,
as in training. Disgust is left out, as in training.
Writes other_speech.json next to this file. Needs Node.js. Allow 10 minutes.
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pandas as pd
import soundfile as sf
from sklearn.metrics import roc_auc_score

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "affect-training"))
from affect_data import SAMPLE_RATE, read_audio  # noqa: E402

HIGH, LOW = ["ANG", "FEA", "HAP"], ["NEU", "SAD"]
SETS = {"crema": "CREMA-D held-out speakers", "esd": "ESD", "jl": "JL Corpus", "rav": "RAVDESS"}


def interval(part, repeats=2000):
    """95% interval for the AUC, resampling whole speakers."""
    random = np.random.default_rng(0)
    groups = [g for _, g in part.groupby("speaker")]
    values = []
    for _ in range(repeats):
        pick = pd.concat([groups[i] for i in random.integers(0, len(groups), len(groups))])
        values.append(roc_auc_score(pick.high, pick.share))
    return [round(float(v), 3) for v in np.percentile(values, [2.5, 97.5])]


def main():
    """Measure, score, and report every set."""
    clips = pd.read_csv(sys.argv[1], dtype=str)
    clips = clips[clips.set.isin(SETS) & clips.emotion.isin(HIGH + LOW)].reset_index(drop=True)
    model = json.loads(re.search(r"AROUSAL_MODEL = (\{.*\});", (HERE.parent.parent / "assets" / "arousal-model.js").read_text(), re.S)[1])
    with tempfile.TemporaryDirectory() as folder:
        for number, path in enumerate(clips.path):
            sf.write(f"{folder}/{number:05d}.wav", read_audio(path), SAMPLE_RATE, subtype="PCM_16")
        subprocess.run(["node", str(HERE / "extract_features.mjs"), folder, folder + "/features.csv"], check=True)
        voice = pd.read_csv(folder + "/features.csv")
    voice.index = voice.file.str[:5].astype(int)
    clips = clips.join(voice)
    clips["voice_pitch_semitones"] = 12 * np.log2(clips.voice_pitch_hz / 100)
    scaled = (clips[model["features"]] - model["mean"]) / model["sd"]
    clips["share"] = 1 / (1 + np.exp(-(scaled @ model["weight"] + model["intercept"])))
    clips["high"] = clips.emotion.isin(HIGH).astype(int)
    results = {}
    for key, name in SETS.items():
        everyone = clips[clips.set == key]
        part = everyone.dropna(subset=["share"])
        results[name] = {
            "clips": len(part), "not_measurable": len(everyone) - len(part), "speakers": int(part.speaker.nunique()),
            "auc": round(float(roc_auc_score(part.high, part.share)), 3), "auc_95ci": interval(part),
            "auc_within_speaker": round(float(np.mean([roc_auc_score(g.high, g.share) for _, g in part.groupby("speaker")])), 3),
            "average_score_by_emotion": {e: round(float(g.share.mean() * 100)) for e, g in part.groupby("emotion")},
            # How far each measure adds to or takes from the score, on average,
            # compared with the training clips. Shows why a set scores high.
            "average_push": {f: round(float((scaled.loc[part.index, f] * w).mean()), 2) for f, w in zip(model["features"], model["weight"])},
            "called_high_by_emotion": {e: round(float((g.share >= 0.5).mean()), 3) for e, g in part.groupby("emotion")},
        }
    (HERE / "other_speech.json").write_text(json.dumps(results, indent=2) + "\n")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
