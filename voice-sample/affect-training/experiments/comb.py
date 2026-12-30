"""Test whether adding conversational speech from MELD helps.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# add conversational training speech
import pandas as pd
from ana import *

mt = pd.read_csv("mtr.csv")
ym = mt.Emotion.map(M).values
W = np.load("whi_mean.npy", mmap_mode="r")
WM = np.load("whiM_mean.npy", mmap_mode="r")
y = L[:, 2]
rv = L[:, 0] == "rav"


def fit(X, y, g, C):
    # every dataset-by-emotion cell has equal total weight
    w = np.zeros(len(y))
    for d in set(g):
        for e in E6:
            m = (g == d) & (y == e)
            w[m] = 1 / max(1, m.sum())
    s = StandardScaler().fit(X)
    w *= len(y) / w.sum()
    return make_pipeline(
        s, LogisticRegression(C=C, max_iter=400).fit(s.transform(X), y, sample_weight=w)
    )


if __name__ == "__main__":
    for l in (6, 7, 8, 9, 10, 11):
        X = np.asarray(W[:, l], "float32")
        Z = np.asarray(WM[:, l], "float32")
        for C in (3e-4, 3e-3):
            for t, m in (("c+m", tr), ("c+r+m", tr | rv)):
                A = np.r_[X[m], Z]
                Y = np.r_[y[m], ym]
                g = np.r_[L[m, 0], ["meld"] * len(Z)]
                r = report(fit(A, Y, g, C).predict_proba(X))
                print(
                    l,
                    C,
                    t,
                    {k: v[0].item() for k, v in r.items()},
                    "JL",
                    r["jl4"][2],
                    "MELD",
                    r["meld"][2],
                    flush=True,
                )
