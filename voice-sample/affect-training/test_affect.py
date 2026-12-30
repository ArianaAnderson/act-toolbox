"""Test the emotion model exactly as the website runs it.

    python3 test_affect.py CLIPS_CSV [MODEL_FOLDER ...]

CLIPS_CSV lists the test clips, with these columns:
    set       data set name
    speaker   who is talking, or "unknown"
    sex       Female, Male, or empty
    emotion   one of ANG, DIS, FEA, HAP, NEU, SAD
    path      where the audio file is
MODEL_FOLDER is a packaged model to test. Give several to average them. With
none given, the two that computers use are averaged. Phones use only
../affect-models/whisper-v1.
Prints the results as JSON. results.json holds the published ones.

Two checks are made on each data set:
  short clips    one sentence at a time, as in the training data
  longer speech  each speaker's clips for one emotion joined together, up to a
                 minute, then cut into pieces and averaged as the website does.
                 This is not natural conversation.
A data set without some emotions is scored on the ones it has. The model still
gives those results for six, so the others are left out before the highest is
chosen.
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime

from affect_data import EMOTIONS, HERE, SAMPLE_RATE, interval, read_audio, score

PIECE_SECONDS = 8        # same as AFFECT_SECONDS in assets/transcriber.js
SHORTEST_SECONDS = 2     # pieces shorter than this are skipped
LONGEST_SECONDS = 60     # length of one Voice Sample


class SiteModel:
    """The packaged model, with labels in the order EMOTIONS uses."""

    def __init__(self, folder):
        """Open a model folder and match its labels to ours."""
        labels = json.loads((folder / "config.json").read_text())["id2label"]
        settings = json.loads((folder / "preprocessor_config.json").read_text())
        self.normalize = settings.get("do_normalize", False)
        self.session = onnxruntime.InferenceSession(str(folder / "onnx" / "model_quantized.onnx"))
        # Some models use long names, or have extra labels such as calm. Calm
        # is counted as neutral, and other extras are ignored.
        same = {"CAL": "NEU"}
        self.columns = [same.get(labels[str(i)][:3].upper(), labels[str(i)][:3].upper()) for i in range(len(labels))]

    def __call__(self, audio):
        """Share given to each emotion. The shares add to 1."""
        if self.normalize:
            audio = (audio - audio.mean()) / np.sqrt(audio.var() + 1e-7)
        raw = self.session.run(None, {"input_values": audio[None].astype("float32")})[0][0]
        share = np.exp(raw - raw.max())
        share /= share.sum()
        return np.array([sum(s for s, name in zip(share, self.columns) if name == emotion) for emotion in EMOTIONS])


def together(models):
    """Average several models as combine() in assets/transcriber.js does."""
    def ask(audio):
        """Shares for one piece of sound, averaged over the models."""
        opinions = [np.log(np.maximum(model(audio), 1e-9)) for model in models]
        joined = np.exp(np.mean(opinions, axis=0))
        return joined / joined.sum()
    return ask


def choose(shares, truth):
    """Highest emotion, out of those this data set contains."""
    allowed = [i for i, name in enumerate(EMOTIONS) if name in set(truth)]
    return np.array(EMOTIONS)[allowed][np.asarray(shares)[:, allowed].argmax(1)]


def join_clips(rows):
    """One recording of up to a minute for each speaker and emotion."""
    groups = {}
    for row in rows:
        groups.setdefault((row["speaker"], row["emotion"]), []).append(row)
    for (speaker, emotion), members in sorted(groups.items()):
        audio = np.concatenate([read_audio(row["path"]) for row in members[:40]])
        yield speaker, emotion, audio[: LONGEST_SECONDS * SAMPLE_RATE]


def in_pieces(model, audio, seconds=PIECE_SECONDS):
    """Average over pieces of a recording, as transcriber.js does."""
    size = seconds * SAMPLE_RATE
    pieces = [audio[i:i + size] for i in range(0, len(audio), size)]
    return np.mean([model(piece) for piece in pieces if len(piece) >= SHORTEST_SECONDS * SAMPLE_RATE], axis=0)


def main():
    """Test every data set in the list and print the results."""
    rows = list(csv.DictReader(open(sys.argv[1])))
    ours = HERE.parent / "affect-models"
    folders = [Path(folder) for folder in sys.argv[2:]] or [ours / "whisper-v1", ours / "wavlm-v1"]
    model = together([SiteModel(folder) for folder in folders])
    results = {}
    for name in dict.fromkeys(row["set"] for row in rows):
        part = [row for row in rows if row["set"] == name]
        truth = np.array([row["emotion"] for row in part])
        chosen = choose([model(read_audio(row["path"])) for row in part], truth)
        result = score(truth, chosen)
        speakers = np.array([row["speaker"] for row in part])
        result["speakers"] = None if "unknown" in speakers else len(set(speakers))
        if result["speakers"]:
            result["balanced_accuracy_95ci"] = interval(truth, chosen, speakers)
            sexes = np.array([row["sex"] for row in part])
            result["balanced_accuracy_by_sex"] = {sex: score(truth[sexes == sex], chosen[sexes == sex])["balanced_accuracy"] for sex in ("Female", "Male")}
            long = list(join_clips(part))
            long_truth = np.array([emotion for _, emotion, _ in long])
            result["longer_speech"] = score(long_truth, choose([in_pieces(model, audio) for _, _, audio in long], long_truth))
            result["longer_speech"]["mean_seconds"] = round(float(np.mean([len(audio) for _, _, audio in long])) / SAMPLE_RATE)
        results[name] = result
        print(name, json.dumps(result), file=sys.stderr, flush=True)
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
