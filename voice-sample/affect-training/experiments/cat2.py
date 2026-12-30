"""The same comparison with all of the training speech. It led to ../train_second.py.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# heads for the large model trained on half CREMA + MELD, ensembled with dev fine-tune (cat rows of 'rest' used if present)
from dev import *
import os, sys

full = len(sys.argv) > 1
v = np.zeros((len(sel), 6))
v[n:] = np.load("ft_d1_val.npy")[: len(sel) - n]


def show(k, P):
    r = report(np.exp(P))
    print(
        k,
        {a: b[0].item() for a, b in r.items()},
        "fear",
        [r[s][2].get("FEA") for s in ("held", "rav", "meld")],
        "neu",
        [r[s][2].get("NEU") for s in sets],
        "hap",
        [r[s][2].get("HAP") for s in sets],
        flush=True,
    )


show("ft", v)
k = np.ones(len(Y), bool)
if not full:
    k[n : n + len(rest)] = False


def feats(net, l):
    f = lambda s: np.asarray(
        np.load(f"{net}{s}_mean.npy", mmap_mode="r")[:, l], "float32"
    )
    S = f("")
    return (
        np.r_[
            S[:n],
            f("R") if full else np.zeros((len(rest), S.shape[1]), "float32"),
            f("M"),
        ],
        S,
    )


out = {}
for net, ls in (("cat", (7, 10, 13)), ("whi", (5, 8))):
    for l in ls:
        X, S = feats(net, l)
        for C in (3e-4,):
            out[net, l] = Head(C).fit(X[k], Y[k], D[k]).logp(S)
            show((net, l, C), out[net, l])
c = np.mean([out["cat", l] for l in (7, 10, 13)], 0)
w = np.mean([out["whi", l] for l in (5, 8)], 0)
show("cat", c)
show("ft+frozen whisper", v + w)
for a in (0.5, 1, 1.5):
    show(f"ft+{a}cat", v + a * c)
import pickle

pickle.dump((out, v), open("cat2.pkl", "wb"))
