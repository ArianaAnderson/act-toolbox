"""Shared tools for choosing a model with cross-validation that never mixes speakers.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import pandas as pd, sys
from ana import *

mt = pd.read_csv("mtr.csv")
ym = mt.Emotion.map(M).values
rest = [l.strip() for l in open("rest.txt")]
LR = np.array([lab(f) for f in rest])
rv = L[:, 0] == "rav"
Y = np.r_[L[:n, 2], LR[:, 2], ym]
D = np.array(["c"] * (n + len(rest)) + ["m"] * len(ym))
G = np.r_[L[:n, 1], LR[:, 1], ["d%d" % d for d in mt.Dialogue_ID]]
esd = [l.strip() for l in open("esd.txt")]


def load(net, l, parts=("mean",)):
    f = lambda s: np.concatenate(
        [
            np.asarray(np.load(f"{net}{s}_{p}.npy", mmap_mode="r")[:, l], "float32")
            for p in parts
        ],
        1,
    )
    S = f("")
    return np.r_[S[:n], f("R"), f("M")], S  # training rows, all sel rows


def weights(y, g):
    w = np.zeros(len(y))
    for d in set(g):
        for e in E6:
            m = (g == d) & (y == e)
            w[m] = 1 / max(1, m.sum())
    return w * len(y) / w.sum()


class Head:
    def __init__(s, C):
        s.C = C

    def fit(s, X, y, g):
        s.mu = X.mean(0)
        s.sd = X.std(0) + 1e-6
        s.m = LogisticRegression(C=s.C, max_iter=250).fit(
            (X - s.mu) / s.sd, y, sample_weight=weights(y, g)
        )
        return s

    def logp(s, X):
        return s.m.predict_log_proba((X - s.mu) / s.sd)


def br(y, P):
    return recall_score(y, np.array(E6)[P.argmax(1)], average="macro", labels=E6)


folds = list(GroupKFold(5).split(Y, groups=G))


def dev(X, S, C):
    O = np.zeros((len(Y), 6))
    for a, b in folds:
        O[b] = Head(C).fit(X[a], Y[a], D[a]).logp(X[b])
    h = Head(C).fit(X, Y, D)
    A = h.logp(S)
    return O, A, h


def score(O, A):
    a, b, c = (
        br(Y[D == "c"], O[D == "c"]),
        br(Y[D == "m"], O[D == "m"]),
        br(L[rv, 2], A[rv]),
    )
    return [round(float(v), 3) for v in (a, b, c, (a + b + c) / 3)]


if __name__ == "__main__":
    import pickle

    keep = {}
    for l in range(4, 11):
        for p in (("mean",), ("mean", "std")):
            X, S = load("whi", l, p)
            for C in ((3e-4, 2e-3) if len(p) == 1 else (3e-4,)):
                O, A, h = dev(X, S, C)
                keep[l, len(p), C] = (O, A)
                print(l, p, C, score(O, A), flush=True)
    pickle.dump(keep, open("dev_whi.pkl", "wb"))
