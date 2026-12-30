"""Download JL Corpus and the MELD test clips, and list each clip's emotion.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import json, urllib.request as u, urllib.parse as p, os, io, re, pandas as pd, concurrent.futures as c

os.makedirs("jl", exist_ok=True)
os.makedirs("meld", exist_ok=True)
r = "CLAPv2/JL-Corpus"
fs = [
    f["path"]
    for f in json.load(
        u.urlopen(f"https://huggingface.co/api/datasets/{r}/tree/main?recursive=true")
    )
    if f["path"].endswith("parquet")
]


def g(f):
    d = u.urlopen(
        f"https://huggingface.co/datasets/{r}/resolve/main/" + p.quote(f)
    ).read()
    return f, pd.read_parquet(io.BytesIO(d))


n = 0
for f, d in c.ThreadPoolExecutor(6).map(g, fs):
    if n == 0:
        print(d.columns.tolist(), {k: str(v)[:150] for k, v in d.iloc[0].items()})
    for _, x in d.iterrows():
        a = next(v for v in x if isinstance(v, dict) and "bytes" in v)
        nm = os.path.basename(str(a.get("path") or x.get("index")))
        nm = os.path.splitext(nm)[0]
        open(f"jl/{nm}.wav", "wb").write(a["bytes"])
        n += 1
print("jl", n, len(os.listdir("jl")), sorted(os.listdir("jl"))[:3])
d = pd.read_parquet(
    io.BytesIO(
        u.urlopen(
            "https://huggingface.co/datasets/AudioLLMs/meld_emotion_test/resolve/main/data/test-00000-of-00001.parquet"
        ).read()
    )
)
lab = []
for i, x in d.iterrows():
    e = re.findall(
        r"neutral|joy|happ\w+|sad\w*|ang\w+|fear\w*|disgust\w*|surprise\w*",
        x["answer"].lower(),
    )
    lab.append(e[-1] if e else x["answer"])
    open(f"meld/{i:04d}.wav", "wb").write(x["context"]["bytes"])
pd.DataFrame({"file": [f"{i:04d}.wav" for i in range(len(d))], "emotion": lab}).to_csv(
    "meld.csv", index=False
)
print(pd.Series(lab).value_counts())
