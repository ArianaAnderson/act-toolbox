"""Compare the new and first models on ESD, with a confidence interval.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys

sys.path.insert(0, "..")
from test_affect import *

rows = [r for r in csv.DictReader(open("tc_all.csv")) if r["set"] == "esd"]
T = np.array([r["emotion"] for r in rows])
G = np.array([r["speaker"] for r in rows])
P = {}
A = HERE.parent / "affect-models"
for k, f in (
    ("new", [A / "whisper-v1", A / "wavlm-v1"]),
    ("old", [Path("FIRST_MODEL_FOLDER")]),
):
    m = together([SiteModel(x) for x in f])
    P[k] = choose([m(read_audio(r["path"])) for r in rows], T)
    print(k, score(T, P[k]), flush=True)
g = np.random.default_rng(0)
u = np.unique(G)
R = {s: np.flatnonzero(G == s) for s in u}
d = []
for _ in range(2000):
    i = np.concatenate([R[s] for s in g.choice(u, len(u))])
    d.append(
        score(T[i], P["new"][i])["balanced_accuracy"]
        - score(T[i], P["old"][i])["balanced_accuracy"]
    )
print(
    "diff CI",
    np.percentile(d, [2.5, 97.5]),
    "speakers better",
    sum(
        score(T[R[s]], P["new"][R[s]])["balanced_accuracy"]
        > score(T[R[s]], P["old"][R[s]])["balanced_accuracy"]
        for s in u
    ),
)
