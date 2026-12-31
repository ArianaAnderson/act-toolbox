"""Fetch the final test recordings for the retrained emotion models.

    python3 get_final_tests.py WORK_FOLDER

Needs: pip install requests soundfile pandas
Run get_natural_speech.py first; it fetches the CMU-MOSEI test clips.

Adds two public test sets and writes WORK_FOLDER/final_tests.csv: set, group,
emotion, path. Clips are kept whole, up to 60 seconds. Surprise is left out
because the model does not report it. Keep WORK_FOLDER outside this repository.

    Emo-Emilia (English)   https://huggingface.co/datasets/ASLP-lab/Emo-Emilia
    VocalAffectBench       https://huggingface.co/datasets/besimple-ai/vocal-affect-bench
"""
import io
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd
import requests
import soundfile as sf

from affect_data import SAMPLE_RATE
from get_natural_speech import resample

EMILIA = "https://huggingface.co/datasets/ASLP-lab/Emo-Emilia/resolve/main/"
BENCH = "https://huggingface.co/datasets/besimple-ai/vocal-affect-bench/resolve/main/"
NAMES = {"angry": "ANG", "anger": "ANG", "disgust": "DIS", "disgusted": "DIS", "fear": "FEA", "fearful": "FEA",
         "happy": "HAP", "happiness": "HAP", "neutral": "NEU", "sad": "SAD", "sadness": "SAD"}


def lines(url):
    """A list of records, one for each line of a file."""
    reply = requests.get(url, timeout=120)
    reply.raise_for_status()
    return [json.loads(line) for line in reply.text.splitlines() if line.strip()]


def fetch(job):
    """Save one recording at 16,000 samples a second."""
    url, path = job
    if not path.exists():
        reply = requests.get(url, timeout=120)
        reply.raise_for_status()
        sound, rate = sf.read(io.BytesIO(reply.content), dtype="float32")
        sf.write(path, resample(sound, rate)[: 60 * SAMPLE_RATE], SAMPLE_RATE)


def main():
    """Fetch both sets and join them with the CMU-MOSEI test clips."""
    work = Path(sys.argv[1])
    folder = work / "final_audio"
    folder.mkdir(exist_ok=True)
    rows, jobs = [], []
    for item in lines(EMILIA + "Emo-Emilia-ALL.jsonl"):
        emotion = NAMES.get(item["emotion"].lower())
        if emotion and Path(item["wav"]).name.startswith("EN_"):
            path = folder / ("emilia_" + Path(item["wav"]).stem + ".flac")
            jobs.append((EMILIA + "wav/" + Path(item["wav"]).name, path))
            # Names look like EN_B00001_S01234_W000001: batch, recording, clip
            rows.append({"set": "emilia", "group": "_".join(path.stem.split("_")[1:4]), "emotion": emotion, "path": str(path)})
    for item in lines(BENCH + "data/metadata.jsonl"):
        emotion = NAMES.get(item["required_emotion"].lower())
        name = item["file_name"]
        if emotion:
            path = folder / ("bench_" + Path(name).stem + ".flac")
            jobs.append((BENCH + "audio/" + Path(name).name, path))
            rows.append({"set": "bench", "group": path.stem, "emotion": emotion, "path": str(path)})
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(fetch, jobs))
    clips = pd.read_csv(work / "clips.csv", dtype={"group": str})
    clips = clips[(clips.source == "mosei") & (clips.split == "test")]
    for name, group, emotion in zip(clips["clip"], clips["group"], clips["emotion"]):
        rows.append({"set": "mosei", "group": group, "emotion": emotion, "path": str(work / "audio" / (name + ".flac"))})
    table = pd.DataFrame(rows)
    table.to_csv(work / "final_tests.csv", index=False)
    print(table.groupby(["set", "emotion"]).size().unstack().to_string())
    print(table.groupby("set").group.nunique().to_string())


if __name__ == "__main__":
    main()
