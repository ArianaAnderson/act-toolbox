"""Compare downloaded data and retrained models with the originals.

    python3 verify.py WORK_FOLDER data      # before training
    python3 verify.py WORK_FOLDER models    # after training

data    Are the clip lists and texts the same, to the letter?
models  Is each retrained file identical? If not, how far apart are its
        answers? A list of the largest and average differences is printed.

The comparison uses 200 acted development clips and 300 development texts. It
never opens the final test sets.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SETTINGS = json.loads((HERE / "settings.json").read_text())


def fingerprint(path):
    """SHA-256 of a file."""
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def tell(name, same, note=""):
    """Print one result."""
    print("same     " if same else "DIFFERENT", name, note, flush=True)


def check_data(work):
    """Counts, lists, and texts."""
    for folder, count in SETTINGS["audio_counts"].items():
        found = sum(1 for _ in (work / folder).iterdir()) if (work / folder).exists() else 0
        tell(folder, found == count, f"{found} files, expected {count}")
    for name, code in SETTINGS["lists_sha256"].items():
        if (work / name).exists():
            tell(name, fingerprint(work / name) == code)
        else:
            print("not made ", name)
    about = SETTINGS["clip_list"]
    if (work / "v2" / "clips.csv").exists():
        # Order matters too: training draws clips by their place in the list.
        table = pd.read_csv(work / "v2" / "clips.csv", dtype=str, keep_default_na=False)
        joined = "\n".join("|".join(row) for row in table[about["columns"]].itertuples(index=False))
        tell("v2/clips.csv", hashlib.sha256(joined.encode()).hexdigest() == about["sha256"], f"{len(table)} clips, expected {about['clips']}")


def compare(name, first, second):
    """How far apart two sets of answers are."""
    print(f"  {name}: same top emotion in {(first.argmax(1) == second.argmax(1)).mean():.1%}; "
          f"shares differ by {np.abs(first - second).mean():.4f} on average, {np.abs(first - second).max():.4f} at most", flush=True)


def check_models(work):
    """Fingerprints first, then answers on the same clips and texts."""
    code = work / "code"
    for name, expected in SETTINGS["site_files_sha256"].items():
        if "v2" in name or "arousal" in name:
            tell(name, (code / name).exists() and fingerprint(code / name) == expected)
    sys.path[:0] = [str(ROOT / "voice-sample" / n) for n in ("affect-training", "word-emotion")]
    import onnxruntime
    from affect_data import read_audio
    from compare_words import Reader
    clips = pd.read_csv(work / "affect" / "dev_clips.csv")
    clips = clips[clips.set.isin(["rav", "jl"])].sample(200, random_state=0)
    sounds = [read_audio(work / "affect" / p) for p in clips.path]
    for part in ("whisper-v2", "wavlm-v2"):
        answers = []
        for base in (ROOT, code):
            model = onnxruntime.InferenceSession(str(base / "voice-sample/affect-models" / part / "onnx/model_quantized.onnx"))
            raw = np.concatenate([model.run(None, {"input_values": s[None]})[0] for s in sounds])
            answers.append(np.exp(raw) / np.exp(raw).sum(1, keepdims=True))
        compare(part, *answers)
    texts = pd.read_csv(work / "v2" / "texts.csv", usecols=["text", "split"])
    texts = texts[texts.split == "dev"].sample(300, random_state=0).text.tolist()
    compare("words-v2", *[Reader(base / "voice-sample/word-models/words-v2").shares(texts, "80") for base in (ROOT, code)])


if __name__ == "__main__":
    {"data": check_data, "models": check_models}[sys.argv[2]](Path(sys.argv[1]).resolve())
