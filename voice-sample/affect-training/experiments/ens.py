"""Compare averages of several Whisper layers.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import pickle
from dev import *

K = pickle.load(open("dev_whi.pkl", "rb"))


def e(ks):
    O = np.mean([K[k][0] for k in ks], 0)
    A = np.mean([K[k][1] for k in ks], 0)
    return score(O, A), O, A


a = [(l, 1, 2e-3) for l in range(4, 11)]
b = [(l, 2, 3e-4) for l in range(4, 11)]
c = [(l, 1, 3e-4) for l in range(4, 11)]
for nm, ks in {
    "mean 7-9": a[3:6],
    "mean 6-9": a[2:6],
    "mean 5-9": a[1:6],
    "mean 4-9": a[:6],
    "ms 7-9": b[3:6],
    "ms 5-9": b[1:6],
    "ms 6-9": b[2:6],
    "both 5-9": a[1:6] + b[1:6],
    "both 7-9": a[3:6] + b[3:6],
    "both 5-10": a[1:] + b[1:],
    "c 6-9": c[2:6],
}.items():
    s, O, A = e(ks)
    print(nm, s, {k: v[0].item() for k, v in report(np.exp(A)).items()})
