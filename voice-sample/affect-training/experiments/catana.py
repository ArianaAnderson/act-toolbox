"""Compare the large WavLM model with Whisper, alone and together.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

from ana import *


def lsm(a):
    a = a - a.max(1, keepdims=True)
    return a - np.log(np.exp(a).sum(1, keepdims=True))


H = np.load("cat_head.npy")[:, [0, 5, 4, 2, 7, 1]]
own = lsm(H.astype(float))
v = np.zeros((len(sel), 6))
v[n:] = np.load("ft_d1_val.npy")[: len(sel) - n]


def show(k, P):
    r = report(np.exp(P))
    print(
        k,
        {a: b[0].item() for a, b in r.items()},
        "fear",
        [r[s][2].get("FEA") for s in ("held", "rav", "meld")],
        flush=True,
    )


show("own", own)
show("ft", v)
hs = {}
A = np.load("cat_mean.npy", mmap_mode="r")
for l in (10, 13, 16, 19, 22, 24):
    X = np.asarray(A[:, l], "float32")
    hs[l] = lr(3e-3).fit(X[:n], L[:n, 2]).predict_log_proba(X)
    show(f"cat{l}", hs[l])
c = np.mean([hs[l] for l in (13, 16, 19, 22)], 0)
show("cat heads", c)
W = np.load("whi_mean.npy", mmap_mode="r")
w = np.mean(
    [
        lr(3e-3)
        .fit(np.asarray(W[:n, l], "float32"), L[:n, 2])
        .predict_log_proba(np.asarray(W[:, l], "float32"))
        for l in (5, 6, 7, 8)
    ],
    0,
)
show("whisper same training", w)
show("ft+heads", v + c)
show("ft+own.5", v + 0.5 * own)
show("ft+.5heads+.5own", v + 0.5 * c + 0.5 * own)
show("ft+heads+own", v + c + own)
show("heads+own", c + own)
