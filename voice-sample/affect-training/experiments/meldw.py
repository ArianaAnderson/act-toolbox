"""Test whether adding RAVDESS to the training clips helps.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

from ana import *

A = np.load("whi_mean.npy", mmap_mode="r")
y = L[:, 2]
rv = L[:, 0] == "rav"
for l in (7, 8, 9):
    X = np.asarray(A[:, l], "float32")
    for C in (1e-3, 1e-2):
        for t, m in (("crema", tr), ("crema+rav", tr | rv)):
            print(
                l,
                C,
                t,
                {
                    k: (v[0].item(), v[2])
                    for k, v in report(lr(C).fit(X[m], y[m]).predict_proba(X)).items()
                },
                flush=True,
            )
