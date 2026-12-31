"""Do 8-second pieces work on natural speech?

    python3 check_natural_speech.py score WORK_FOLDER
    python3 check_natural_speech.py report WORK_FOLDER

The website cuts a recording into 8-second pieces, but the emotion model
learned from clips of about 2.5 seconds, mostly acted. This tests whether the
longer pieces hurt, on people speaking freely in YouTube videos.

Data: CMU-MOSEI (Zadeh and colleagues, 2018), from the public copy
https://huggingface.co/datasets/cairocode/cmu_mosei_wav (5,245 of about 23,500
clips). Three raters watched each clip and rated six emotions from 0 to 3. They
saw the face and heard the words, so the labels are not of the voice alone.

THE PLAN, written before any clip was scored
  Label       The emotion with the highest rating. Neutral if all are 0. Clips
              with a tie for highest, or where surprise is highest, are left out.
  Long clips  8 seconds or more, up to 250 for each emotion, drawn at random.
              The same clips are cut three ways: into pieces of 8 seconds (the
              website), 4 seconds, and 2.5 seconds (like the training clips).
              Pieces do not overlap. Pieces under 2 seconds or silent are
              skipped, and the shares are averaged, as on the website.
  Short clips 2 to 5 seconds, up to 250 for each emotion, scored whole. They
              show how the model does on natural speech of training length.
  Main result Balanced accuracy with 8-second pieces minus 2.5-second pieces,
              on the same long clips, for the version computers use.
  Harm        8-second pieces count as clearly worse only if the whole 95%
              interval is below 0. They count as "no worse" only if the whole
              interval is above -5 points. Otherwise the test is inconclusive.
  Also shown  The phone version, 4-second pieces, short clips, and for each
              emotion the AUC: how well its share ranks clips rated above 0
              for that emotion over clips rated 0.
  Intervals   Whole videos are drawn again 2,000 times. A person can have
              several videos, so intervals may be slightly too narrow.
Nothing here changes the model or the website.

WORK_FOLDER receives scores.csv. It names videos of real people, so keep it
outside this repository. Only totals are saved here, in natural_speech.json.
"""
import csv
import io
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import soundfile as sf
from sklearn.metrics import recall_score, roc_auc_score

from affect_data import EMOTIONS, HERE, SAMPLE_RATE, read_audio
from test_affect import SHORTEST_SECONDS, SiteModel

SOURCE = "datasets/cairocode/cmu_mosei_wav/data/*.parquet"
RATINGS = {"ANG": "anger", "DIS": "disgust", "FEA": "fear", "HAP": "happy", "SAD": "sad"}
CUTS = (8, 4, 2.5)       # seconds in each piece
MOST = 250               # clips for each emotion and length group
SILENCE = 0.003          # same as SILENCE_LEVEL in assets/transcriber.js


def choose_clips(files):
    """Apply the plan's rules for labels, lengths, and numbers of clips."""
    columns = ["video", "start_time", "end_time", "surprise", *RATINGS.values()]
    parts = []
    for name, file in files.items():
        part = file.read(columns=columns).to_pandas()
        part["file"], part["row"] = name, range(len(part))
        parts.append(part)
    clips = pd.concat(parts, ignore_index=True).drop_duplicates(["video", "start_time", "end_time"])
    rated = clips[[*RATINGS.values(), "surprise"]].to_numpy()
    top = rated.max(1)
    names = np.array([*RATINGS, "SURPRISE"])
    clips["emotion"] = np.where(top == 0, "NEU", names[rated.argmax(1)])
    clear = (top == 0) | ((rated == top[:, None]).sum(1) == 1)
    seconds = clips.end_time - clips.start_time
    clips["group"] = np.select([seconds >= 8, (seconds >= 2) & (seconds <= 5)], ["long", "short"], "")
    clips = clips[clear & (clips.emotion != "SURPRISE") & (clips.group != "")]
    # Shuffle once, then take the first MOST of each kind
    return clips.sample(frac=1, random_state=0).groupby(["group", "emotion"]).head(MOST)


def cut(audio, seconds):
    """Pieces the website would use: not under 2 seconds, and not silent."""
    size, window = int(seconds * SAMPLE_RATE), int(0.3 * SAMPLE_RATE)
    loud = lambda piece: any(np.sqrt(np.mean(piece[i:i + window] ** 2)) > SILENCE for i in range(0, len(piece), window))
    pieces = [audio[i:i + size] for i in range(0, len(audio), size)]
    return [p for p in pieces if len(p) >= SHORTEST_SECONDS * SAMPLE_RATE and loud(p)]


def combine(first, second):
    """Join the two parts for one piece, as the website does."""
    joined = np.sqrt(np.maximum(first, 1e-9) * np.maximum(second, 1e-9))
    return joined / joined.sum()


def score_clips(work):
    """Read the sound of each chosen clip and save the shares. Can be resumed."""
    import pyarrow.parquet as parquet
    from huggingface_hub import HfFileSystem
    store = HfFileSystem()
    files = {name: parquet.ParquetFile(store.open(name)) for name in sorted(store.glob(SOURCE))}
    clips = choose_clips(files)
    print(clips.groupby(["group", "emotion"]).size().unstack(), clips.video.nunique(), "videos", flush=True)
    models = [SiteModel(HERE.parent / "affect-models" / name) for name in ("whisper-v1", "wavlm-v1")]
    target = work / "scores.csv"
    done = set() if not target.exists() else {(r["file"], int(r["row"])) for r in csv.DictReader(open(target))}
    keep = ["file", "row", "video", "group", "emotion", *RATINGS.values()]
    with open(target, "a", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        if not done:
            writer.writerow([*keep, "seconds", "cut", "pieces"] + [f"{v}_{e}" for v in ("computer", "phone") for e in EMOTIONS])
        for name, part in clips.groupby("file"):
            start = 0
            for number in range(files[name].num_row_groups):
                size = files[name].metadata.row_group(number).num_rows
                wanted = part[(part.row >= start) & (part.row < start + size)]
                wanted = wanted[[(name, row) not in done for row in wanted.row]]
                if len(wanted):
                    sounds = files[name].read_row_group(number, columns=["audio"]).to_pandas()["audio"]
                    for _, clip in wanted.iterrows():
                        audio = read_audio(io.BytesIO(sounds.iloc[clip.row - start]["bytes"]), 10_000)
                        results = []
                        for seconds in (CUTS if clip.group == "long" else (8,)):
                            pieces = cut(audio, seconds)
                            if pieces:
                                first, second = ([model(p) for p in pieces] for model in models)
                                both = np.mean([combine(a, b) for a, b in zip(first, second)], axis=0)
                                results.append([*clip[keep], round(len(audio) / SAMPLE_RATE, 2), seconds, len(pieces), *both.round(5), *np.mean(first, axis=0).round(5)])
                        writer.writerows(results)   # all cuts of a clip together
                    out.flush()
                    print(name[-20:], number, flush=True)
                start += size


def balanced(truth, chosen):
    """Share found for each emotion, averaged. Also returns each share."""
    names = [e for e in EMOTIONS if e in set(truth)]
    found = recall_score(truth, chosen, labels=names, average=None, zero_division=0)
    return found.mean(), dict(zip(names, found))


def report(work):
    """Work out the results in the plan and save the totals."""
    data = pd.read_csv(work / "scores.csv", dtype={"video": str})
    number = lambda value: round(float(value), 3)
    results = {"about": "Made by check_natural_speech.py, which holds the plan. Accuracies run from 0 to 1. Guessing is 0.167."}
    # Only clips that gave at least one piece at every cut are compared
    long = data[data.group == "long"]
    whole = long.groupby(["file", "row"])["cut"].transform("size") == len(CUTS)
    results["long_clips_left_out"] = int(long[~whole].groupby(["file", "row"]).ngroups)
    long = long[whole].sort_values(["file", "row"])
    tables = {f"{c:g}_second_pieces": long[long.cut == c].reset_index(drop=True) for c in CUTS}
    tables["short_clips"] = data[data.group == "short"].reset_index(drop=True)
    for version in ("computer", "phone"):
        columns = [f"{version}_{e}" for e in EMOTIONS]
        out, picks = {}, {}
        for name, table in tables.items():
            truth = table.emotion.to_numpy()
            chosen = np.array(EMOTIONS)[table[columns].to_numpy().argmax(1)]
            value, found = balanced(truth, chosen)
            rows = [np.flatnonzero(table.video == v) for v in table.video.unique()]
            # The same draws of videos for every cut, so differences are paired
            random = np.random.default_rng(0)
            draws = [np.concatenate([rows[i] for i in random.integers(0, len(rows), len(rows))]) for _ in range(2000)]
            picks[name] = np.array([balanced(truth[d], chosen[d])[0] for d in draws])
            auc = {e: number(roc_auc_score(table[c] > 0, table[f"{version}_{e}"])) for e, c in RATINGS.items()}
            out[name] = {
                "clips": len(table), "videos": len(rows), "median_seconds": number(table.seconds.median()),
                "median_pieces": number(table.pieces.median()), "clips_by_emotion": table.emotion.value_counts().to_dict(),
                "balanced_accuracy": number(value), "ci95": [number(v) for v in np.percentile(picks[name], [2.5, 97.5])],
                "found_by_emotion": {e: number(v) for e, v in found.items()},
                "called": {e: number((chosen == e).mean()) for e in EMOTIONS},
                "auc_by_emotion": auc, "average_auc": number(np.mean(list(auc.values()))),
                "average_confidence": number(table[columns].max(axis=1).mean()), "correct": number((truth == chosen).mean()),
            }
        for other in ("4_second_pieces", "2.5_second_pieces"):
            gap = picks["8_second_pieces"] - picks[other]
            same = (tables["8_second_pieces"][columns].to_numpy().argmax(1) == tables[other][columns].to_numpy().argmax(1)).mean()
            out["8_minus_" + other] = {
                "difference": number(out["8_second_pieces"]["balanced_accuracy"] - out[other]["balanced_accuracy"]),
                "ci95": [number(v) for v in np.percentile(gap, [2.5, 97.5])], "same_answer": number(same),
            }
        # NOT IN THE PLAN, added after seeing the results: are weak or disputed
        # ratings the reason for low accuracy? Keep neutral clips, and others
        # only if the top rating averaged at least 1, "weakly present"
        out["added_later_clearer_labels"] = {}
        for name, table in tables.items():
            clear = table[(table.emotion == "NEU") | (table[list(RATINGS.values())].max(axis=1) >= 1)]
            value, found = balanced(clear.emotion.to_numpy(), np.array(EMOTIONS)[clear[columns].to_numpy().argmax(1)])
            out["added_later_clearer_labels"][name] = {"clips": len(clear), "balanced_accuracy": number(value), "found_by_emotion": {e: number(v) for e, v in found.items()}, "clips_by_emotion": clear.emotion.value_counts().to_dict()}
        results[version] = out
    (HERE / "natural_speech.json").write_text(json.dumps(results, indent=1) + "\n")
    print(json.dumps(results, indent=1))


if __name__ == "__main__":
    {"score": score_clips, "report": report}[sys.argv[1]](Path(sys.argv[2]))
