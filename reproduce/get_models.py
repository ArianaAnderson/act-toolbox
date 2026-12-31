"""Get the exact models used by the ACT Toolbox, and prove they are exact.

    python3 get_models.py OUT_FOLDER                 # as used by the website
    python3 get_models.py OUT_FOLDER --checkpoints   # also the training copies

This is the only way to be sure of having the same model. Retraining gives a
very similar one, not necessarily an identical one (see README.md).

Every file's SHA-256 fingerprint is compared with settings.json. One changed
bit anywhere in a file changes its fingerprint. No password is needed.

Needs only Python: nothing else has to be installed.
"""
import argparse
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = "https://arianaanderson.github.io/act-toolbox/"


def fingerprint(path):
    """SHA-256 of a file, read in parts so that large files fit in memory."""
    total = hashlib.sha256()
    with open(path, "rb") as file:
        while part := file.read(1 << 20):
            total.update(part)
    return total.hexdigest()


def fetch(address, path, expected):
    """Download one file unless a correct copy is there. True if it is exact."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or fingerprint(path) != expected:
        urllib.request.urlretrieve(address, path)
    exact = fingerprint(path) == expected
    print("exact    " if exact else "DIFFERENT", path, flush=True)
    return exact


def main():
    """Download, check, and fail loudly if anything differs."""
    ask = argparse.ArgumentParser()
    ask.add_argument("out", type=Path)
    ask.add_argument("--checkpoints", action="store_true", help="also full-precision training copies, about 725 MB")
    setting = ask.parse_args()
    known = json.loads((HERE / "settings.json").read_text())
    good = [fetch(SITE + name, setting.out / name, code) for name, code in known["site_files_sha256"].items()]
    if setting.checkpoints:
        good += [fetch(known["release"] + name, setting.out / "checkpoints" / name, code)
                 for name, code in known["release_files_sha256"].items()]
    print(sum(good), "of", len(good), "files are exact")
    sys.exit(0 if all(good) else 1)


if __name__ == "__main__":
    main()
