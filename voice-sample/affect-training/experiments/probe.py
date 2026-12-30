"""Test a published emotion model as it is, without new training.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

from ana import *

f = [l.strip() for l in open("probe.txt")]
o = np.load("probe_head.npy")
Y = np.array([lab(x) for x in f])
P = o[:, [0, 5, 4, 2, 7, 1]]  # to E6 order
for k in ("rav", "jl", "meld"):
    m = Y[:, 0] == k
    c = [i for i, e in enumerate(E6) if e in set(Y[m, 2])]
    p = np.array(E6)[c][P[m][:, c].argmax(1)]
    q = ~np.char.endswith(Y[m, 2], "x")
    print(
        k,
        dict(
            zip(
                np.array(E6)[c],
                recall_score(
                    Y[m, 2][q], p[q], labels=np.array(E6)[c], average=None
                ).round(2),
            )
        ),
        np.unique(p, return_counts=True),
    )
    Q = P[m][:, c] - P[m][:, c].mean(0)
    p = np.array(E6)[c][Q.argmax(1)]
    print(
        "  prior-adjusted",
        recall_score(Y[m, 2][q], p[q], labels=np.array(E6)[c], average=None).round(2),
        round(recall_score(Y[m, 2][q], p[q], average="macro"), 3),
    )
