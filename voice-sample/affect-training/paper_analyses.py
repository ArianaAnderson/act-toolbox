"""Every new number and figure in docs/AFFECT_PAPER.md.

    python3 paper_analyses.py PREDICTIONS_CSV

PREDICTIONS_CSV comes from predict_clips.py; the copy used for the paper is
test_predictions.csv. Writes paper_results.json here and the figures to
../../docs/figures/. Nothing is trained or adjusted. Takes a few minutes.

Four systems are compared on the same clips:
    both      parts 1 and 2 together, as computers run it
    whisper   part 1 alone, as phones run it
    wavlm     part 2 alone
    old       the public model ACT used first
A set without some emotions is scored on the ones it has, as in test_affect.py.
"""
import json
import sys

import matplotlib
matplotlib.use("Agg")  # draw to files, without a screen
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix

from affect_data import EMOTIONS, HERE

SETS = {"esd": "ESD", "jl": "JL Corpus", "crema": "CREMA-D", "rav": "RAVDESS", "meld": "MELD"}
SYSTEMS = {"both": "New, computers", "whisper": "New, phones", "wavlm": "WavLM alone", "old": "Old model"}
COLORS = {"both": "#073363", "whisper": "#2a9d8f", "wavlm": "#8a6fb0", "old": "#c0752a"}
WORDS = dict(zip(EMOTIONS, ["Anger", "Disgust", "Fear", "Happy", "Neutral", "Sad"]))
REPEATS = 2000   # resamples for each 95% interval
BINS = 10        # groups of confidence for calibration


def balanced(truth, chosen):
    """Average over emotions of the share found. Works on whole numbers."""
    count = np.bincount(truth, minlength=6)
    right = np.bincount(truth[truth == chosen], minlength=6)
    return float((right[count > 0] / count[count > 0]).mean())


def limits(values):
    """The middle 95% of some resampled values."""
    return [round(float(v), 3) for v in np.nanpercentile(values, [2.5, 97.5])]


def shares_of(part, system):
    """Six shares per clip, only among emotions in this set, adding to 1."""
    read = lambda name: part[[f"{name}_{e}" for e in EMOTIONS]].to_numpy()
    if system == "both":  # geometric mean, as combine() in transcriber.js
        shares = np.sqrt(np.maximum(read("whisper"), 1e-9) * np.maximum(read("wavlm"), 1e-9))
    else:
        shares = read(system).copy()
    shares[:, ~np.isin(EMOTIONS, part.emotion.unique())] = 0
    return shares / shares.sum(1, keepdims=True)


def calibration(sure, right):
    """Expected calibration error, and the points for the figure."""
    group = np.minimum((sure * BINS).astype(int), BINS - 1)
    points = [(float(sure[group == b].mean()), float(right[group == b].mean()), int((group == b).sum())) for b in range(BINS) if (group == b).any()]
    return round(sum(abs(s - r) * n for s, r, n in points) / len(sure), 3), points


def main():
    """Work out every result, save it, and draw the figures."""
    clips = pd.read_csv(sys.argv[1], dtype={"speaker": str})
    figures = HERE.parent.parent / "docs" / "figures"
    figures.mkdir(exist_ok=True)
    results, drawing = {}, {}
    for key, name in SETS.items():
        part = clips[clips.set == key].reset_index(drop=True)
        truth = part.emotion.map(EMOTIONS.index).to_numpy()
        shares = {s: shares_of(part, s) for s in SYSTEMS}
        chosen = {s: x.argmax(1) for s, x in shares.items()}
        # Resample whole speakers. MELD does not say who speaks, so its clips are
        # resampled one by one, and its intervals are probably too narrow.
        listed = not (part.speaker == "unknown").any()
        groups = list(part.groupby("speaker").indices.values()) if listed else list(np.arange(len(part))[:, None])
        random = np.random.default_rng(0)
        picks = [np.concatenate([groups[i] for i in random.integers(0, len(groups), len(groups))]) for _ in range(REPEATS)]
        out = {"clips": len(part), "speakers": len(groups) if listed else None, "systems": {}, "differences": {}}
        for s in SYSTEMS:
            sure, right = shares[s].max(1), chosen[s] == truth
            error, points = calibration(sure, right)
            half = sure >= np.median(sure)
            out["systems"][s] = {
                "balanced_accuracy": round(balanced(truth, chosen[s]), 3),
                "ci95": limits([balanced(truth[p], chosen[s][p]) for p in picks]),
                "plain_accuracy": round(float(right.mean()), 3),
                "mean_confidence": round(float(sure.mean()), 3), "calibration_error": error,
                "accuracy_surest_half": round(float(right[half].mean()), 3),
                "accuracy_least_sure_half": round(float(right[~half].mean()), 3),
                "confusion_rows_truth": confusion_matrix(truth, chosen[s], labels=range(6)).tolist(),
            }
            if s == "both":
                drawing[key] = (points, sure, right)
        for a, b in (("both", "old"), ("both", "whisper"), ("whisper", "old"), ("both", "wavlm")):
            out["differences"][f"{a}_minus_{b}"] = {
                "points": round(balanced(truth, chosen[a]) - balanced(truth, chosen[b]), 3),
                "ci95": limits([balanced(truth[p], chosen[a][p]) - balanced(truth[p], chosen[b][p]) for p in picks]),
            }
            if listed:
                better = [balanced(truth[g], chosen[a][g]) > balanced(truth[g], chosen[b][g]) for g in groups]
                out["differences"][f"{a}_minus_{b}"]["speakers_better"] = f"{sum(better)} of {len(better)}"
        # Women minus men, resampling speakers within each sex
        if listed:
            by_sex = {sex: [g for g in groups if part.sex[g[0]] == sex] for sex in ("Female", "Male")}
            draw = lambda sex: np.concatenate([by_sex[sex][i] for i in random.integers(0, len(by_sex[sex]), len(by_sex[sex]))])
            at = lambda rows: balanced(truth[rows], chosen["both"][rows])
            out["women_minus_men"] = {"points": round(at(np.concatenate(by_sex["Female"])) - at(np.concatenate(by_sex["Male"])), 3),
                                      "ci95": limits([at(draw("Female")) - at(draw("Male")) for _ in range(REPEATS)])}
            each = [round(at(g), 3) for g in groups]
            out["speaker_range"] = [min(each), max(each)]
        # Short, middle, and long thirds of the clips
        third = pd.qcut(part.seconds.rank(method="first"), 3, labels=["short", "middle", "long"])
        out["by_length"] = {k: {"median_seconds": float(part.seconds[third == k].median()), "balanced_accuracy": round(balanced(truth[third == k], chosen["both"][third == k]), 3)} for k in ("short", "middle", "long")}
        results[name] = out
    (HERE / "paper_results.json").write_text(json.dumps(results, indent=1) + "\n")

    plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 160})
    # Figure 1: accuracy of each system on each set
    fig, ax = plt.subplots(figsize=(8, 4.2))
    for i, s in enumerate(SYSTEMS):
        got = [results[n]["systems"][s] for n in SETS.values()]
        y = np.array([g["balanced_accuracy"] for g in got]) * 100
        ends = np.array([g["ci95"] for g in got]) * 100
        ax.bar(np.arange(5) + (i - 1.5) * 0.2, y, 0.19, color=COLORS[s], label=SYSTEMS[s], yerr=[np.maximum(0, y - ends[:, 0]), np.maximum(0, ends[:, 1] - y)], ecolor="#444", capsize=2)
    for i, chance in enumerate([25, 25, 100 / 6, 100 / 6, 100 / 6]):
        ax.plot([i - 0.42, i + 0.42], [chance, chance], color="#b00020", ls="--", lw=1.3, label="Guessing" if i == 0 else None)
    ax.set_xticks(range(5), SETS.values())
    ax.set_ylabel("Balanced accuracy (%)")
    ax.set_ylim(0, 100)
    fig.legend(*ax.get_legend_handles_labels(), loc="upper center", ncol=5, frameon=False, fontsize=9)
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(figures / "affect-accuracy.png")

    # Figure 2: what each emotion was called
    fig, axes = plt.subplots(1, 3, figsize=(10, 3.9))
    for ax, key in zip(axes, ("esd", "crema", "meld")):
        table = np.array(results[SETS[key]]["systems"]["both"]["confusion_rows_truth"], float)
        keep = table.sum(1) > 0
        table = (table[keep] / table[keep].sum(1, keepdims=True) * 100)[:, keep]
        names = [WORDS[e] for e, k in zip(EMOTIONS, keep) if k]
        ax.imshow(table, cmap="Blues", vmin=0, vmax=100)
        for (r, c), value in np.ndenumerate(table):
            ax.text(c, r, f"{value:.0f}", ha="center", va="center", color="white" if value > 55 else "#222", fontsize=9)
        ax.set_xticks(range(len(names)), names, rotation=45, ha="right")
        ax.set_yticks(range(len(names)), names)
        ax.set_title(SETS[key])
        ax.set_xlabel("Model's answer")
    axes[0].set_ylabel("Labeled emotion")
    fig.tight_layout()
    fig.savefig(figures / "affect-confusion.png")

    # Figure 3: is it right as often as it is sure, and does being sure help?
    fig, (left, right) = plt.subplots(1, 2, figsize=(9, 4))
    left.plot([0, 100], [0, 100], color="#888", ls="--", lw=1)
    for (key, name), color in zip(SETS.items(), ["#073363", "#2a9d8f", "#8a6fb0", "#c0752a", "#b00020"]):
        points, sure, correct = drawing[key]
        points = [p for p in points if p[2] >= 20]  # tiny groups are mostly noise
        left.plot([p[0] * 100 for p in points], [p[1] * 100 for p in points], "o-", color=color, ms=4, label=name)
        order = np.argsort(-sure)
        kept = np.arange(1, 21) / 20
        right.plot(kept * 100, [correct[order[: int(len(order) * k)]].mean() * 100 for k in kept], color=color, label=name)
    left.set(xlabel="Model's confidence (%)", ylabel="Correct (%)", xlim=(20, 100), ylim=(0, 102))
    right.set(xlabel="Share of clips answered, surest first (%)", ylabel="Correct (%)", ylim=(0, 102))
    fig.legend(*right.get_legend_handles_labels(), loc="upper center", ncol=5, frameon=False, fontsize=9)
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    fig.savefig(figures / "affect-confidence.png")


if __name__ == "__main__":
    main()
