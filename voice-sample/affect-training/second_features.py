"""Measure clips with WavLM for the second part of the emotion model.

    python3 second_features.py LIST_CSV OUT_FOLDER

LIST_CSV has a column called path. For each 8-second piece of each clip, saves
the average over time after layers 7 and 10 (features.npy), and which clip each
piece came from and its length in seconds (pieces.npy). Pieces under 2 seconds
are skipped, as on the website, unless the clip has no other.

It uses the website's own compressed copy of WavLM, so training and testing see
exactly the numbers that the website will. WavLM itself was not retrained: only
the small classifiers that read these averages change.
Safe to stop and start again.
"""
import sys
from pathlib import Path

import numpy as np
import onnx
import onnxruntime
import pandas as pd

from affect_data import HERE, SAMPLE_RATE, read_audio

SITE = HERE.parent / "affect-models" / "wavlm-v1" / "onnx" / "model_quantized.onnx"
AVERAGES = ["/ReduceMean_output_0", "/ReduceMean_1_output_0"]   # after layers 7 and 10
PIECE = 8 * SAMPLE_RATE


def open_wavlm():
    """The website's model, changed to show the averages inside it."""
    model = onnx.load(str(SITE))   # brings in the large tables too
    del model.graph.output[:]
    for name in AVERAGES:
        model.graph.output.append(onnx.helper.make_tensor_value_info(name, onnx.TensorProto.FLOAT, None))
    return onnxruntime.InferenceSession(model.SerializeToString())


def cut(sound):
    """8-second pieces, leaving out any under 2 seconds if others exist."""
    pieces = [sound[i:i + PIECE] for i in range(0, len(sound), PIECE)]
    return [p for p in pieces if len(p) >= 2 * SAMPLE_RATE] or pieces[:1]


def main():
    """Measure every clip, saving as it goes."""
    paths, out = pd.read_csv(sys.argv[1]).path.tolist(), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    values, about = [], []
    if (out / "pieces.npy").exists():
        values, about = list(np.load(out / "features.npy")), np.load(out / "pieces.npy").tolist()
    session = open_wavlm()

    def save():
        """Write both files."""
        np.save(out / "features.npy", np.stack(values))
        np.save(out / "pieces.npy", np.array(about))

    for number in range(int(about[-1][0]) + 1 if about else 0, len(paths)):
        for piece in cut(read_audio(paths[number], 60)):
            first, second = session.run(AVERAGES, {"input_values": piece[None]})
            values.append(np.stack([first[0], second[0]]).astype("float32"))
            about.append([number, len(piece) / SAMPLE_RATE])
        if number % 250 == 249:
            save()
            print(number + 1, "of", len(paths), flush=True)
    save()
    print("done", len(paths), flush=True)


if __name__ == "__main__":
    main()
