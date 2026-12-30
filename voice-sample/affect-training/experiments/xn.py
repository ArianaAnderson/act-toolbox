"""Test whether scaling each dataset separately improves carrying over.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# does per-dataset scaling close the transfer gap?
from ana import *

A = np.load("base_mean.npy", mmap_mode="r")
rv = L[:, 0] == "rav"
y = L[:, 2]
for l in (5, 7):
    X = np.asarray(A[:, l], "float32").copy()
    for m in (tr, he, rv, L[:, 0] == "jl", L[:, 0] == "meld"):
        X[m] = (X[m] - X[m].mean(0)) / (X[m].std(0) + 1e-6)
    for C in (1e-3,):
        P = lr(C).fit(X[tr], y[tr]).predict_proba(X)
        print(l, {k: v[:1] + v[2:] for k, v in report(P).items()})
