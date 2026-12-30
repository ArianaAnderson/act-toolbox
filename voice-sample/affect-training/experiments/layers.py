"""Compare the layers of one speech model.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys
from ana import *

name = sys.argv[1]
A = np.load(name + "_mean.npy", mmap_mode="r")
B = np.load(name + "_std.npy", mmap_mode="r")
from sklearn.decomposition import PCA

nl = A.shape[1]
step = 1 if nl < 15 else 2
for l in range(2, nl, step):
    X = np.c_[A[:, l], B[:, l]].astype("float32")
    r = [round(bal(cv(X, C)), 3) for C in (0.001, 0.003)]
    C = (0.001, 0.003)[int(np.argmax(r))]
    m = lr(C).fit(X[:n], L[:n, 2])
    P = m.predict_proba(X)
    print(
        l,
        r,
        {k: v[0].item() for k, v in report(P).items()},
        "heldF1",
        report(P)["held"][1],
        flush=True,
    )
