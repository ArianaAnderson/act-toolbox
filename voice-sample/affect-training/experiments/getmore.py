"""Download part of the ESD English speech and the MELD training clips.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import urllib.request as u, io, os, pandas as pd, numpy as np, pyarrow.parquet as pq, tarfile, re

os.makedirs("esd", exist_ok=True)
os.makedirs("meldtr", exist_ok=True)
rng = np.random.default_rng(3)
rows = []
for k in range(3):
    f = "t.parquet"
    u.urlretrieve(
        f"https://huggingface.co/datasets/AbstractTTS/ESD_english/resolve/main/data/train-0000{k}-of-00003.parquet",
        f,
    )
    pf = pq.ParquetFile(f)
    for g in range(pf.num_row_groups):
        d = pf.read_row_group(g, columns=["file", "audio", "emotion"]).to_pandas()
        for _, r in d.iterrows():
            if rng.random() < 0.12:
                n = re.sub(
                    r"\W", "_", str(r["file"]).replace(".wav", "").split("/")[-1]
                )
                open(f"esd/{n}.wav", "wb").write(r["audio"]["bytes"])
                rows.append((n, r["emotion"]))
    os.remove(f)
d = pd.DataFrame(rows, columns=["n", "emotion"])
d["spk"] = d.n.str[:4]
d.to_csv("esd.csv", index=False)
print(pd.crosstab(d.spk, d.emotion), flush=True)
u.urlretrieve(
    "https://huggingface.co/datasets/ajyy/MELD_audio/resolve/main/train.csv",
    "meldtr.csv",
)
m = pd.read_csv("meldtr.csv")
print(m.head(3), flush=True)
u.urlretrieve(
    "https://huggingface.co/datasets/ajyy/MELD_audio/resolve/main/archive/train.tar.gz",
    "m.tgz",
)
tarfile.open("m.tgz").extractall("meldtr", filter="data")
os.remove("m.tgz")
print(sum(len(f) for _, _, f in os.walk("meldtr")), next(os.walk("meldtr")))
