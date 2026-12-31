"""Download the recordings and starting models needed to retrain.

    python3 get_data.py WORK_FOLDER

Fills WORK_FOLDER with the same folders as the original training (PATHS.md):

    crema/wav/, crema/demo.csv    CREMA-D recordings and actor details
    affect/meldtr/train/          MELD training clips
    affect/meld/                  MELD test clips
    affect/jl/, esd/, ravdess/    acted speech used only for choices and tests
    affect/dev_clips.csv          list of those clips
    v2/tested.txt                 CMU-MOSEI videos that must be left out
    huggingface/                  starting models, at fixed versions

CMU-MOSEI, EARS, Emo-Emilia, VocalAffectBench, and all text come later, from
the original scripts that retrain.sh runs. Safe to stop and start again.

Each data set keeps its own license, and several allow noncommercial use only.
Read them before using this: ../voice-sample/affect-training/DATASETS.md.
Keep WORK_FOLDER outside the repository and never commit recordings.
"""
import hashlib
import io
import json
import re
import shutil
import sys
import tarfile
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import audb
import numpy as np
import pandas as pd
import pyarrow.parquet as pq
import requests
from huggingface_hub import HfApi, hf_hub_download, snapshot_download

HERE = Path(__file__).resolve().parent
SETTINGS = json.loads((HERE / "settings.json").read_text())
VERSION = SETTINGS["datasets"]
CREMA = "CheyneyComputerScience/CREMA-D/" + VERSION["CREMA-D"]
RAVDESS = "https://zenodo.org/records/1188976/files/Audio_Speech_Actors_01-24.zip"
SHARE_OF_ESD = 0.12   # share of ESD clips drawn at random, as originally


def get(address):
    """The bytes at an address."""
    reply = requests.get(address, timeout=300)
    reply.raise_for_status()
    return reply.content


def hub(name, file):
    """One file of a Hugging Face data set, at the fixed version."""
    return hf_hub_download(name, file, repo_type="dataset", revision=VERSION[name])


def crema(work):
    """All 7,442 clips, and the list of actors."""
    folder = work / "crema" / "wav"
    folder.mkdir(parents=True, exist_ok=True)
    (work / "crema" / "demo.csv").write_bytes(get(f"https://raw.githubusercontent.com/{CREMA}/VideoDemographics.csv"))
    tree = json.loads(get(f"https://api.github.com/repos/CheyneyComputerScience/CREMA-D/git/trees/{VERSION['CREMA-D']}?recursive=1"))
    names = [Path(f["path"]).name for f in tree["tree"] if re.fullmatch(r"AudioWAV/.*\.wav", f["path"])]

    def one(name):
        """Save one clip."""
        if not (folder / name).exists():
            sound = get(f"https://media.githubusercontent.com/media/{CREMA}/AudioWAV/{name}")
            (folder / name).write_bytes(sound)

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(one, names))


def meld(work):
    """Training clips as FLAC, and test clips numbered in their given order."""
    if not (work / "meldtr" / "train").exists():
        with tarfile.open(hub("ajyy/MELD_audio", "archive/train.tar.gz")) as archive:
            archive.extractall(work / "meldtr", filter="data")
        # The archive also has clips that were never used. Keep those listed.
        used = pd.read_csv(HERE.parent / "voice-sample" / "affect-training" / "training_clips.csv")
        used = set(used[used.source == "meld"]["clip"])
        for file in (work / "meldtr" / "train").glob("*.flac"):
            if file.stem not in used:
                file.unlink()
    folder = work / "meld"
    folder.mkdir(exist_ok=True)
    table = pd.read_parquet(hub("AudioLLMs/meld_emotion_test", "data/test-00000-of-00001.parquet"))
    for number, sound in enumerate(table.context):
        (folder / f"{number:04d}.wav").write_bytes(sound["bytes"])


def jl(work):
    """All 2,400 JL Corpus recordings."""
    folder = work / "jl"
    folder.mkdir(exist_ok=True)
    name = "CLAPv2/JL-Corpus"
    for file in HfApi().list_repo_files(name, repo_type="dataset", revision=VERSION[name]):
        if file.endswith(".parquet"):
            for _, row in pd.read_parquet(hub(name, file)).iterrows():
                sound = next(v for v in row if isinstance(v, dict) and "bytes" in v)
                label = Path(str(sound.get("path") or row.get("index"))).stem
                (folder / (label + ".wav")).write_bytes(sound["bytes"])


def esd(work):
    """The same random 12% of ESD. The order of the draws must not change."""
    folder = work / "esd"
    folder.mkdir(exist_ok=True)
    random, name = np.random.default_rng(3), "AbstractTTS/ESD_english"
    for k in range(3):
        file = pq.ParquetFile(hub(name, f"data/train-0000{k}-of-00003.parquet"))
        for group in range(file.num_row_groups):
            for _, row in file.read_row_group(group, columns=["file", "audio"]).to_pandas().iterrows():
                if random.random() < SHARE_OF_ESD:
                    label = re.sub(r"\W", "_", str(row["file"]).replace(".wav", "").split("/")[-1])
                    (folder / (label + ".wav")).write_bytes(row["audio"]["bytes"])


def ravdess(work):
    """The 1,440 spoken RAVDESS recordings."""
    if not (work / "ravdess").exists():
        zipfile.ZipFile(io.BytesIO(get(RAVDESS))).extractall(work / "ravdess")


def tested(work):
    """Rebuild the list of CMU-MOSEI videos used in earlier tests.

    The repository holds only fingerprints of the video names, because they
    are videos of real people. Names come from the data set's own list.
    """
    known = set((HERE / "tested_videos.sha256").read_text().split())
    database = audb.load("cmu-mosei", version=VERSION["cmu-mosei (audb)"], only_metadata=True, full_path=False, verbose=False)
    names = {Path(file).stem for file in database.files}
    found = sorted(n for n in names if hashlib.sha256(n.encode()).hexdigest() in known)
    (work / "tested.txt").write_text("\n".join(found) + "\n")
    print(len(found), "of", len(known), "earlier test videos are in this copy of CMU-MOSEI and will be left out", flush=True)


def starting_models(work):
    """Public models at fixed versions, stored so that training finds them."""
    cache = work / "huggingface" / "hub"
    for name, version in SETTINGS["starting_models"].items():
        only = ["config.json", "*.safetensors", "*.json", "merges.txt"] if "onnx" not in name else ["onnx/*", "*.json"]
        if name == "microsoft/wavlm-large":
            only = ["config.json"]   # the layers come from the 3loi model
        folder = snapshot_download(name, revision=version, cache_dir=cache, allow_patterns=only)
        # The training scripts ask for "main". Make that mean the fixed version.
        mark = cache / ("models--" + name.replace("/", "--")) / "refs" / "main"
        mark.parent.mkdir(parents=True, exist_ok=True)
        mark.write_text(version)
        if name.startswith("SamLowe"):   # the words scripts expect plain folders
            place = work / "v2" / ("baseonnx" if "onnx" in name else "base")
            place.mkdir(parents=True, exist_ok=True)
            for file in Path(folder).rglob("*"):
                if file.is_file():
                    shutil.copy(file, place / file.name)


def main():
    """Fetch everything in turn."""
    work = Path(sys.argv[1]).resolve()
    (work / "affect").mkdir(parents=True, exist_ok=True)
    (work / "v2").mkdir(exist_ok=True)
    shutil.copy(HERE / "dev_clips.csv", work / "affect" / "dev_clips.csv")
    steps = [("starting models", starting_models, work), ("tested videos", tested, work / "v2"), ("CREMA-D", crema, work)]
    steps += [(f.__name__, f, work / "affect") for f in (meld, jl, esd, ravdess)]
    for name, step, folder in steps:
        print("getting", name, flush=True)
        step(folder)


if __name__ == "__main__":
    main()
