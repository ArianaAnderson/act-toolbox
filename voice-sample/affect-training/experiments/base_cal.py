"""Test whether subtracting each speaker's own neutral voice helps.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# personal baseline: subtract each speaker's own neutral average (neutral clips used for it are excluded from scoring)
import sys
from ana import *


def spk():
    return np.array([a + b for a, b in L[:, :2]])


def calibrate(X, k=4, seed=0):
    X = X.copy()
    s = spk()
    used = np.zeros(len(X), bool)
    rng = np.random.default_rng(seed)
    for q in np.unique(s):
        if q.startswith("meld"):
            continue
        i = np.flatnonzero((s == q) & (L[:, 2] == "NEU"))
        b = rng.choice(i, min(k, max(1, len(i) - 1)), replace=False) if len(i) else i
        if len(b) == 0:
            continue
        X[s == q] -= X[b].mean(0)
        used[b] = True
    return X, used


if __name__ == "__main__":
    name, ls = sys.argv[1], map(int, sys.argv[2].split(","))
    A = np.load(name + "_mean.npy", mmap_mode="r")
    y = L[:, 2]
    for l in ls:
        X0 = np.asarray(A[:, l], "float32")
        X1, u = calibrate(X0)
        for tag, X in (("raw", X0), ("personal", X1)):
            a = lr(1e-3).fit(X[tr & ~u], y[tr & ~u]).predict_proba(X)
            full = (
                lr(1e-3)
                .fit(
                    X[(tr | (L[:, 0] == "rav")) & ~u], y[(tr | (L[:, 0] == "rav")) & ~u]
                )
                .predict_proba(X)
            )
            for k in ("held", "rav", "jl4"):
                m = sets[k] & ~u
                c = [i for i, e in enumerate(E6) if e in set(y[m])]
                f = lambda P: round(
                    recall_score(
                        y[m], np.array(E6)[c][P[m][:, c].argmax(1)], average="macro"
                    ),
                    3,
                )
                print(
                    name,
                    l,
                    tag,
                    k,
                    "crema-only",
                    f(a),
                    "crema+rav",
                    f(full) if k != "rav" else "-",
                    flush=True,
                )
