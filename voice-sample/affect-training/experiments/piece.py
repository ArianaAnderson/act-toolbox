"""Compare listening in 3-second and 8-second pieces.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys

sys.path.insert(0, "..")
from test_affect import *

M = together(
    [SiteModel(HERE.parent / "affect-models" / k) for k in ("whisper-v1", "wavlm-v1")]
)
rows = list(csv.DictReader(open("testclips_path.csv")))
for s in ("crema", "jl"):
    L = [
        (e, a[: 24 * 16000])
        for _, e, a in join_clips([r for r in rows if r["set"] == s])
    ]
    T = np.array([e for e, _ in L])
    print(
        s,
        len(L),
        {
            p: score(T, choose([in_pieces(M, a, p) for _, a in L], T))[
                "balanced_accuracy"
            ]
            for p in (3, 8)
        },
        flush=True,
    )
