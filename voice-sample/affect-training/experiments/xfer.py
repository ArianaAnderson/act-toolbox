"""Train on one dataset and test on another, to see which layer carries over.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# leave-one-dataset-out selection: CREMA train actors -> RAVDESS, RAVDESS -> CREMA train; plus actor CV on both
import sys
from ana import *

name = sys.argv[1]
A = np.load(name + "_mean.npy", mmap_mode="r")
B = np.load(name + "_std.npy", mmap_mode="r")
rv = L[:, 0] == "rav"
y = L[:, 2]


def ba(m, P, c=E6):
    return recall_score(y[m], np.array(E6)[P.argmax(1)], average="macro", labels=E6)


for l in range(3, A.shape[1], 1 if A.shape[1] < 15 else 2):
    for tag, X in (
        ("m", np.asarray(A[:, l], "float32")),
        ("ms", np.c_[A[:, l], B[:, l]].astype("float32")),
    ):
        out = []
        for C in (1e-4, 1e-3):
            a = ba(rv, lr(C).fit(X[tr], y[tr]).predict_proba(X[rv]))
            b = ba(tr, lr(C).fit(X[rv], y[rv]).predict_proba(X[tr]))
            out.append((C, round(a, 3), round(b, 3), round((a + b) / 2, 3)))
        print(l, tag, out, flush=True)
