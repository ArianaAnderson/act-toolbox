"""Save what each packaged model says about every test clip.

    python3 predict_clips.py CLIPS_CSV PREDICTIONS_CSV OLD_MODEL_FOLDER

CLIPS_CSV has the columns that test_affect.py explains, plus "clip", a name.
OLD_MODEL_FOLDER is the public model that ACT used first:
https://huggingface.co/onnx-community/Speech-Emotion-Classification-ONNX

test_affect.py prints only totals. The research paper also needs mistakes,
confidence, and each part alone, so this keeps the six shares from:
    whisper   part 1, the only part phones use
    wavlm     part 2
    old       the public model ACT used first
The output has clip names and numbers, and no sound. paper_analyses.py reads it.
Allow about 1 hour on 2 processor cores.
"""
import csv
import sys
from pathlib import Path

import numpy as np

from affect_data import EMOTIONS, HERE, SAMPLE_RATE, read_audio
from test_affect import SiteModel

if __name__ == "__main__":
    ours = HERE.parent / "affect-models"
    models = {"whisper": SiteModel(ours / "whisper-v1"), "wavlm": SiteModel(ours / "wavlm-v1"), "old": SiteModel(Path(sys.argv[3]))}
    with open(sys.argv[1]) as source, open(sys.argv[2], "w", newline="") as target:
        out = csv.writer(target, lineterminator="\n")
        out.writerow(["set", "clip", "speaker", "sex", "emotion", "seconds"] + [f"{m}_{e}" for m in models for e in EMOTIONS])
        for number, row in enumerate(csv.DictReader(source)):
            audio = read_audio(row["path"])   # cut at 8 seconds, as in the published test
            shares = np.concatenate([model(audio) for model in models.values()])
            out.writerow([row[k] for k in ("set", "clip", "speaker", "sex", "emotion")] + [round(len(audio) / SAMPLE_RATE, 2)] + [f"{s:.5f}" for s in shares])
            if number % 500 == 0:
                target.flush()
                print(number, flush=True)
