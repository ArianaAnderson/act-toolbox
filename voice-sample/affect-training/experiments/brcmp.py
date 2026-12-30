"""Check that the browser and Python give the same answers. Uses br.mjs.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys, json, subprocess, os, csv

sys.path.insert(0, "..")
from test_affect import *
import onnxruntime

M = [SiteModel(HERE.parent / "affect-models" / k) for k in ("whisper-v1", "wavlm-v1")]


def comb(ps):
    q = np.exp(np.mean([np.log(np.maximum(p, 1e-9)) for p in ps], 0))
    return q / q.sum()


os.makedirs("br", exist_ok=True)
rows = [r for r in csv.DictReader(open("testclips_path.csv")) if r["set"] == "crema"]
xs = {}
for k, r in enumerate(rows[:1200:200]):
    xs[f"a{k}"] = read_audio(r["path"])
xs["long"] = np.concatenate([read_audio(r["path"]) for r in rows[:22]])[: 60 * 16000]
for k, x in xs.items():
    x.astype("float32").tofile(f"br/{k}.f32")
r = subprocess.run(
    ["node", "br.mjs", "br"] + sys.argv[1:], capture_output=True, text=True
)
print(r.stderr[-1500:])
use = M[:1] if "phone" in sys.argv else M
for f, a, t in json.loads(r.stdout):
    x = xs[f[:-4]]
    c = np.mean(
        [
            comb([m(x[i : i + 128000]) for m in use])
            for i in range(0, len(x), 128000)
            if len(x[i : i + 128000]) >= 32000
        ],
        0,
    )
    print(
        f,
        round(len(x) / 16000, 1),
        "s audio",
        t,
        "s; browser",
        [round(a.get(e, 0), 3) for e in EMOTIONS],
        "python",
        c.round(3),
    )
