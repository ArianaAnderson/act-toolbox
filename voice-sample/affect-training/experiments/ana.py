"""Shared tools: read emotion labels, choose test sets, fit simple models, and report accuracy.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import numpy as np, sys, json, warnings, re

warnings.filterwarnings("ignore")
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GroupKFold
from sklearn.metrics import recall_score, f1_score

E6 = ["ANG", "DIS", "FEA", "HAP", "NEU", "SAD"]
sel = [l.strip() for l in open("sel.txt")]
ml = dict(l.strip().split(",") for l in open("meld.csv"))
R = {"01": "NEU", "03": "HAP", "04": "SAD", "05": "ANG", "06": "FEA", "07": "DIS"}
J = {
    "angry": "ANG",
    "sad": "SAD",
    "neutral": "NEU",
    "happy": "HAP",
    "excited": "HAPx",
    "anxious": "FEAx",
}
M = {
    "anger": "ANG",
    "disgust": "DIS",
    "fear": "FEA",
    "joy": "HAP",
    "neutral": "NEU",
    "sadness": "SAD",
}


def lab(f):
    b = f.split("/")[-1]
    if "crema" in f:
        p = b.split("_")
        return "crema", p[0], p[2]
    if "ravdess" in f:
        p = b[:-4].split("-")
        return "rav", p[6], R[p[2]]
    if f[:2] == "jl":
        p = b.split("_")
        return "jl", p[0], J[p[1]]
    return "meld", "m", M[ml[b]]


L = np.array([lab(f) for f in sel])
n = 2952
S = np.arange(len(sel))
tr = S < n
he = (S >= n) & (L[:, 0] == "crema")
sets = {
    "held": he,
    "rav": L[:, 0] == "rav",
    "jl4": (L[:, 0] == "jl") & np.isin(L[:, 2], ["ANG", "SAD", "NEU", "HAP"]),
    "meld": L[:, 0] == "meld",
}


def report(P):  # P: len(sel) x 6 probabilities
    out = {}
    for k, m in sets.items():
        y = L[m, 2]
        c = [i for i, e in enumerate(E6) if e in set(y)]
        p = np.array(E6)[c][P[m][:, c].argmax(1)]
        r = recall_score(y, p, labels=[E6[i] for i in c], average=None)
        out[k] = (
            round(r.mean(), 3),
            round(f1_score(y, p, average="macro"), 3),
            dict(zip([E6[i] for i in c], r.round(2).tolist())),
        )
    return out


def lr(C):
    return make_pipeline(
        StandardScaler(), LogisticRegression(C=C, max_iter=300, class_weight="balanced")
    )


def cv(X, C):
    P = np.zeros((n, 6))
    for a, b in GroupKFold(5).split(X[:n], groups=L[:n, 1]):
        P[b] = lr(C).fit(X[a], L[a, 2]).predict_proba(X[b])
    return P


def bal(P):
    return recall_score(L[:n, 2], np.array(E6)[P.argmax(1)], average="macro")
