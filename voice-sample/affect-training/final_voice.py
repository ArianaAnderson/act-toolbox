"""Score the final voice tests once, old and new models on the same clips.

    python3 final_voice.py WORK_FOLDER CHECKS_CSV

WORK_FOLDER holds final_tests.csv from get_final_tests.py, and these results of
second_features.py: final_second/ for the final clips and check_second/ for
CHECKS_CSV. CHECKS_CSV lists ESD, JL Corpus, CREMA-D, and RAVDESS clips, which
were scored before. The old models are ../affect-models/whisper-v1 and wavlm-v1,
and the new ones are whisper-v2 and wavlm-v2.

Computers use both parts together, and phones use the first part alone. Each is
judged by the rule in IMPROVEMENT_PLAN.md, published before any scoring. Results
go to ../affect-training/final_voice.json, and clip-by-clip shares, which name
real recordings, stay in WORK_FOLDER.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnx
import onnxruntime
import pandas as pd
from sklearn.metrics import confusion_matrix

from affect_data import EMOTIONS, HERE, read_audio, score
from second_features import cut

MODELS = HERE.parent / "affect-models"
NEW_SETS = ["mosei", "emilia"]        # decide the first two rules
CHECKS = ["esd", "jl", "crema", "rav"]   # decide the third
REPEATS = 2000


def log_share(raw):
    """Scores to logs of shares that add to 1."""
    raw = raw - raw.max(-1, keepdims=True)
    return raw - np.log(np.exp(raw).sum(-1, keepdims=True))


def heads(folder):
    """The two small classifiers inside a packaged second part."""
    model = onnx.load(str(folder / "onnx" / "model_quantized.onnx"))
    table = {t.name: onnx.numpy_helper.to_array(t) for t in model.graph.initializer}
    for node in model.graph.node:   # small tables may be stored as steps
        if node.op_type == "Constant":
            table[node.output[0]] = onnx.numpy_helper.to_array(node.attribute[0].t)
    steps = {n.output[0]: n for n in model.graph.node}
    out = []
    for name in ("/Add_output_0", "/Add_1_output_0"):
        add = steps[name]
        multiply = steps[next(i for i in add.input if i in steps and steps[i].op_type == "MatMul")]
        weight = next(table[i] for i in multiply.input if i in table)
        out.append((weight, next(table[i] for i in add.input if i in table)))
    return out


def shares_for(paths, features, work, name):
    """Shares for each clip, for old and new, on computers and phones."""
    saved = work / f"final_{name}.npz"
    if saved.exists():
        return dict(np.load(saved))
    first = {v: onnxruntime.InferenceSession(str(MODELS / f"whisper-{v}" / "onnx" / "model_quantized.onnx")) for v in ("v1", "v2")}
    second = {v: heads(MODELS / f"wavlm-{v}") for v in ("v1", "v2")}
    values, about = np.load(features / "features.npy"), np.load(features / "pieces.npy")
    out = {f"{k}_{v}": np.zeros((len(paths), 6)) for k in ("computer", "phone") for v in ("v1", "v2")}
    at = 0
    for number, path in enumerate(paths):
        pieces = cut(read_audio(path, 60))
        assert (about[at:at + len(pieces), 0] == number).all()
        for piece in pieces:
            for v in ("v1", "v2"):
                one = log_share(first[v].run(None, {"input_values": piece[None]})[0][0])
                two = np.mean([log_share(values[at, k] @ w + b) for k, (w, b) in enumerate(second[v])], axis=0)
                # The parts are joined as combine() in transcriber.js joins them
                both = np.exp(log_share((one + log_share(two)) / 2))
                out[f"computer_{v}"][number] += both / len(pieces)
                out[f"phone_{v}"][number] += np.exp(one) / len(pieces)
            at += 1
    np.savez(saved, **out)
    return out


def main():
    """Score, resample, and apply the rule."""
    work = Path(sys.argv[1])
    final = pd.read_csv(work / "final_tests.csv", dtype={"group": str})
    checks = pd.read_csv(sys.argv[2])
    checks = checks[checks.set.isin(CHECKS)].reset_index(drop=True)
    checks["path"] = [str((Path(sys.argv[2]).parent / p).resolve()) for p in checks.path]
    checks["group"] = checks.speaker.astype(str)
    shares = {}
    for name, table in (("tests", final), ("checks", checks)):
        for k, v in shares_for(table.path.tolist(), work / {"tests": "final_second", "checks": "check_second"}[name], work, name).items():
            shares.setdefault(k, []).append(v)
    shares = {k: np.concatenate(v) for k, v in shares.items()}
    table = pd.concat([final, checks], ignore_index=True)
    random = np.random.default_rng(1)
    result = {}
    for device in ("computer", "phone"):
        sets, gains = {}, {}
        for name in NEW_SETS + ["bench"] + CHECKS:
            rows = np.flatnonzero(table.set == name)
            truth, groups = table.emotion.to_numpy()[rows], table.group.to_numpy()[rows]
            allowed = [i for i, e in enumerate(EMOTIONS) if e in set(truth)]
            guess = {v: np.array(EMOTIONS)[allowed][shares[f"{device}_{v}"][rows][:, allowed].argmax(1)] for v in ("v1", "v2")}
            members = [np.flatnonzero(groups == g) for g in np.unique(groups)]
            draws = {v: [] for v in guess}
            for _ in range(REPEATS):
                pick = np.concatenate([members[i] for i in random.integers(0, len(members), len(members))])
                for v in guess:
                    draws[v].append(np.mean([(guess[v][pick][truth[pick] == e] == e).mean() for e in set(truth[pick])]))
            gains[name] = np.array(draws["v2"]) - np.array(draws["v1"])
            limits = lambda x: [round(float(q), 3) for q in np.percentile(x, [2.5, 97.5])]
            sets[name] = {"groups": len(members), "chance": round(1 / len(allowed), 3)}
            for v, label in (("v1", "old"), ("v2", "new")):
                sets[name][label] = {**score(truth, guess[v]), "interval_95": limits(draws[v]),
                                     "confusion_rows_truth": confusion_matrix(truth, guess[v], labels=EMOTIONS).tolist()}
            exact = [np.mean([(guess[v][truth == e] == e).mean() for e in set(truth)]) for v in ("v1", "v2")]
            sets[name]["gain"], sets[name]["gain_95"] = round(float(exact[1] - exact[0]), 4), limits(gains[name])
        mean = np.mean([gains[s] for s in NEW_SETS], axis=0)
        rule = {"mean_gain": round(float(np.mean([sets[s]["gain"] for s in NEW_SETS])), 4), "mean_gain_95": limits(mean),
                "check_change": round(float(np.mean([sets[s]["gain"] for s in CHECKS])), 4)}
        rule["1_gain_above_zero"] = rule["mean_gain_95"][0] > 0
        rule["2_neither_falls_over_2"] = all(sets[s]["gain"] >= -0.02 for s in NEW_SETS)
        rule["3_checks_fall_3_at_most"] = rule["check_change"] >= -0.03
        rule["adopt"] = rule["1_gain_above_zero"] and rule["2_neither_falls_over_2"] and rule["3_checks_fall_3_at_most"]
        result[device] = {"rule": rule, "sets": sets}
        print(device, json.dumps(rule))
        for name, s in sets.items():
            print("  ", name, s["old"]["balanced_accuracy"], s["new"]["balanced_accuracy"], s["gain_95"])
    (HERE / "final_voice.json").write_text(json.dumps({"emotions": EMOTIONS, **result}, indent=1) + "\n")


if __name__ == "__main__":
    main()
