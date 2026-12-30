"""Check that the smaller file gives the same answers.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys, onnxruntime as ort, soundfile as sf, time
from ana import *
from math import gcd
from scipy.signal import resample_poly

pre, val, step = sys.argv[1], sys.argv[2], int(sys.argv[3])


def audio(f, sec=8):
    x, sr = sf.read(f, dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    if sr != 16000:
        g = gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype("float32")
    return x[: 16000 * sec]


if __name__ == "__main__":
    V = np.load(val)
    ix = np.arange(0, len(V), step)
    y = L[n:, 2][ix]
    R = {}
    for q in ("fp32", "q8"):
        s = ort.InferenceSession(f"{pre}_{q}.onnx")
        t = time.time()
        R[q] = np.array(
            [s.run(None, {"input_values": audio(sel[n + i])[None]})[0][0] for i in ix]
        )
        print(
            q,
            round((time.time() - t) / len(ix), 3),
            "s/clip; maxdiff",
            np.abs(R[q] - V[ix]).max(),
            "meandiff",
            np.abs(R[q] - V[ix]).mean(),
            "same",
            (R[q].argmax(1) == V[ix].argmax(1)).mean(),
        )
    ok = np.isin(y, E6)
    for k, v in {**R, "py": V[ix]}.items():
        print(
            k,
            recall_score(
                y[ok], np.array(E6)[v.argmax(1)][ok], average="macro", labels=E6
            ),
        )
