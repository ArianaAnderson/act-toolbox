"""Measure clips with WavLM for the second part of the emotion model.

    python3 second_features.py LIST_CSV OUT.npy

LIST_CSV has a column called path. OUT.npy gets, for each clip, the average over
time after layers 7 and 10. Clips up to 8 seconds are read whole; for longer
ones each 8-second piece is measured and the pieces are averaged by length.
Safe to stop and start again. Allow about half a second for each clip.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from affect_data import SAMPLE_RATE, read_audio
from train_second import LAYERS, layer_averages, load_wavlm

PIECE = 8 * SAMPLE_RATE


def main():
    """Measure every clip, saving as it goes."""
    paths, out = pd.read_csv(sys.argv[1]).path.tolist(), Path(sys.argv[2])
    part = out.with_suffix(".part.npy")
    done = np.load(part) if part.exists() else np.zeros((0, len(LAYERS), 1024), "float32")
    rows, model = list(done), load_wavlm()
    with torch.inference_mode():
        for number in range(len(rows), len(paths)):
            sound = read_audio(paths[number], 60)
            pieces = [sound[i:i + PIECE] for i in range(0, len(sound), PIECE)]
            pieces = [p for p in pieces if len(p) >= SAMPLE_RATE] or pieces[:1]
            values = [np.stack([v[0].numpy() for v in layer_averages(model, torch.tensor(p)[None])]) for p in pieces]
            rows.append(np.average(values, axis=0, weights=[len(p) for p in pieces]).astype("float32"))
            if number % 250 == 0:
                np.save(part, np.stack(rows))
                print(number, "of", len(paths), flush=True)
    np.save(out, np.stack(rows))
    part.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
