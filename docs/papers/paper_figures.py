"""Draw the figures of the papers.

    python3 paper_figures.py WORKSPACE            # all
    python3 paper_figures.py WORKSPACE youtube    # only the YouTube paper

Reads paper_numbers.json, made by paper_numbers.py. Only the example figure
opens a recording: one CREMA-D clip of an actor (Open Database License).
Writes PNG files to figures/.
"""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch

HERE = Path(__file__).resolve().parent
OUT = HERE / "figures"
N = json.loads((HERE / "paper_numbers.json").read_text())
HOME = Path(sys.argv[1]).resolve()
SIX = ["ANG", "DIS", "FEA", "HAP", "NEU", "SAD"]
FULL = {"ANG": "Anger", "DIS": "Disgust", "FEA": "Fear", "HAP": "Happiness", "NEU": "Neutral", "SAD": "Sadness"}
SETS = {"mosei": "CMU-MOSEI\n(natural)", "emilia": "Emo-Emilia\n(real-world)", "bench": "VocalAffect-\nBench", "esd": "ESD\n(acted)",
        "jl": "JL Corpus\n(acted)", "crema": "CREMA-D\n(acted)", "rav": "RAVDESS\n(acted)"}
BLUE, GRAY, ORANGE = "#1f5f8b", "#9aa5ad", "#c8642b"
plt.rcParams.update({"font.size": 10, "axes.spines.top": False, "axes.spines.right": False, "savefig.dpi": 150, "figure.facecolor": "white"})


def save(name):
    """Write one figure and close it."""
    plt.savefig(OUT / f"{name}.png", bbox_inches="tight")
    plt.close()


def pipeline(name, steps):
    """Figure 1: the steps from data to result, top to bottom."""
    fig, ax = plt.subplots(figsize=(7.5, 0.95 * len(steps)))
    for i, (title, text) in enumerate(steps):
        y = len(steps) - i - 1
        ax.add_patch(FancyBboxPatch((0.02, y + .1), .96, .68, boxstyle="round,pad=0.01,rounding_size=0.03", fc="#eaf1f6", ec=BLUE))
        ax.text(.05, y + .57, title, weight="bold", va="center", color=BLUE)
        ax.text(.05, y + .28, text, va="center", fontsize=9)
        if i:
            ax.annotate("", (.5, y + .80), (.5, y + 1.08), arrowprops={"arrowstyle": "->", "color": BLUE})
    ax.set(xlim=(0, 1), ylim=(0, len(steps)))
    ax.axis("off")
    save(name)


def stacked(name, rows, emotions, xlabel):
    """Figure 2: how many of each emotion came from each source."""
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    left = np.zeros(len(emotions))
    for (source, counts), color in zip(rows.items(), [BLUE, "#6fa8c9", ORANGE, "#e5b48d", GRAY]):
        values = np.array([counts.get(e, 0) for e in emotions])
        ax.barh(range(len(emotions)), values, left=left, label=source, color=color)
        left += values
    for i, total in enumerate(left):
        ax.text(total, i, f" {int(total):,}", va="center")
    ax.set_yticks(range(len(emotions)), [FULL.get(e, e.capitalize()) for e in emotions])
    ax.invert_yaxis()
    ax.set_xlabel(xlabel)
    ax.set_xlim(0, left.max() * 1.12)
    ax.legend(frameon=False, ncols=3, loc="upper center", bbox_to_anchor=(.5, 1.2))
    save(name)


def example():
    """Figure 3: one clip as a wave, and as Whisper's 80-band spectrogram."""
    import soundfile as sf
    from transformers import WhisperFeatureExtractor
    fig, axes = plt.subplots(2, 2, figsize=(9, 4.6), sharex="col", height_ratios=[1, 1.6])
    prepare = WhisperFeatureExtractor.from_pretrained("openai/whisper-small.en")
    for column, (code, title) in enumerate((("ANG", "Anger"), ("SAD", "Sadness"))):
        sound, rate = sf.read(HOME / f"crema/wav/1001_DFA_{code}_XX.wav", dtype="float32")
        axes[0, column].plot(np.arange(len(sound)) / rate, sound, lw=.4, color=BLUE)
        axes[0, column].set(title=title, ylim=(-.5, .5))
        mel = prepare(sound, sampling_rate=rate, return_tensors="np").input_features[0][:, :2 * int(np.ceil(len(sound) / 320))]
        picture = axes[1, column].imshow(mel, origin="lower", aspect="auto", extent=(0, len(sound) / rate, 0, 80), cmap="magma", vmin=-1, vmax=1.5)
        axes[1, column].set_xlabel("Seconds")
    axes[0, 0].set_ylabel("Wave")
    axes[1, 0].set_ylabel("Mel band (low to high)")
    fig.colorbar(picture, ax=axes, label="Scaled log energy", shrink=.8)
    save("voice_example")


def performance(name, main, label):
    """Figure 4: balanced accuracy on each set, with intervals and guessing."""
    fig, ax = plt.subplots(figsize=(8.5, 4))
    acc = N["voice"]["accuracy"]
    for k, (model, text, color) in enumerate(((main, label, BLUE), ("together", "Both voice models together", ORANGE))):
        for i, s in enumerate(SETS):
            a = acc[model][s]
            y, (lo, hi) = a["balanced_accuracy"] * 100, a["balanced_accuracy_95"]
            ax.bar(i + (k - .5) * .38, y, .36, color=color, label=text if not i else None)
            ax.errorbar(i + (k - .5) * .38, y, [[y - lo * 100], [hi * 100 - y]], color="black", lw=1, capsize=2)
            if not k:
                ax.hlines(a["guessing"] * 100, i - .42, i + .42, color="black", ls=":", label=None if i else "Guessing")
    ax.set_xticks(range(len(SETS)), SETS.values(), fontsize=9)
    ax.set(ylabel="Balanced accuracy (%)", ylim=(0, 100))
    ax.legend(frameon=False, ncols=3, loc="upper center", bbox_to_anchor=(.5, 1.13))
    save(name)


def confusion(name, tables):
    """Figure 5: what each true emotion was called, as row percentages."""
    fig, axes = plt.subplots(1, len(tables), figsize=(4.7 * len(tables), 4.3), squeeze=False)
    for ax, (title, labels, counts) in zip(axes[0], tables):
        share = np.array(counts) / np.sum(counts, 1, keepdims=True) * 100
        ax.imshow(share, cmap="Blues", vmin=0, vmax=100)
        for i in range(len(labels)):
            for j in range(len(labels)):
                ax.text(j, i, f"{share[i, j]:.0f}", ha="center", va="center", color="white" if share[i, j] > 55 else "black")
        names = [FULL.get(x, x.capitalize()) for x in labels]
        ax.set_xticks(range(len(labels)), names, rotation=40, ha="right")
        ax.set_yticks(range(len(labels)), names)
        ax.set(title=title, xlabel="Model's answer", ylabel="Label" if ax is axes[0][0] else "")
    plt.tight_layout()
    save(name)


MEASURES = {"voice_loudness_db": "Average loudness", "voice_loudness_sd_db": "Loudness variation", "voice_loudness_change_db": "Loudness change",
            "voice_brightness_db": "Brightness", "voice_pitch_semitones": "Typical pitch", "voice_pitch_sd_semitones": "Pitch variation",
            "voice_pitch_change_pct": "Pitch change", "voice_hnr_db": "Harmonics-to-noise ratio"}


def links(name, model):
    """Figure 6: how each emotion's share moves with named voice measures."""
    table = N["voice"]["share_and_voice_measure_spearman"][model]
    values = np.array([[table[m][e] for e in SIX] for m in MEASURES])
    fig, ax = plt.subplots(figsize=(7, 4.3))
    picture = ax.imshow(values, cmap="RdBu_r", vmin=-1, vmax=1, aspect="auto")
    for i in range(len(MEASURES)):
        for j in range(6):
            ax.text(j, i, f"{values[i, j]:.2f}", ha="center", va="center", color="white" if abs(values[i, j]) > .6 else "black")
    ax.set_xticks(range(6), [FULL[e] for e in SIX])
    ax.set_yticks(range(len(MEASURES)), MEASURES.values())
    fig.colorbar(picture, label="Spearman correlation")
    save(name)


def arousal():
    """All result figures of the arousal paper."""
    import soundfile as sf
    a = N["arousal"]
    rename = lambda d: {k: v for k, v in d.items()}
    stacked("arousal_labels", {"Training (72 actors)": rename(a["train_emotions"]), "Test (19 other actors)": rename(a["test_emotions"])},
            ["ANG", "FEA", "HAP", "NEU", "SAD"], "Clips (anger, fear, happiness = high; neutral, sadness = low)")
    other = json.loads((HERE.parents[1] / "voice-sample/arousal-model/other_speech.json").read_text())
    names = [n for n in other if isinstance(other[n], dict) and "auc" in other[n]]
    fig, ax = plt.subplots(figsize=(7.5, 3.2))
    for i, n in enumerate(names):
        x, (lo, hi) = other[n]["auc"], other[n]["auc_95ci"]
        ax.barh(i, x, color=BLUE)
        ax.errorbar(x, i, xerr=[[x - lo], [hi - x]], color="black", capsize=3)
        ax.text(.02, i, f"{x:.2f}", color="white", va="center", weight="bold")
    ax.axvline(.5, color="black", ls=":")
    ax.text(.505, -.62, "guessing", fontsize=9)
    ax.set_yticks(range(len(names)), names)
    ax.invert_yaxis()
    ax.set(xlim=(0, 1), xlabel="AUC: how often a high-arousal clip outranks a low one")
    save("arousal_performance")
    confusion("arousal_confusion", [("CREMA-D, 19 unseen actors", ["low arousal", "high arousal"], a["test"]["confusion_rows_low_high"])])
    order = sorted(a["measures"], key=lambda m: a["measures"][m]["auc_drop_when_shuffled"])
    fig, axes = plt.subplots(1, 2, figsize=(9, 3.6), sharey=True)
    for i, m in enumerate(order):
        x = a["measures"][m]
        axes[0].barh(i, x["auc_drop_when_shuffled"], color=BLUE)
        d, (lo, hi) = x["effect_size_d"], x["effect_size_95"]
        axes[1].errorbar(d, i, xerr=[[d - lo], [hi - d]], fmt="o", color=ORANGE, capsize=3)
    axes[0].set_yticks(range(7), [MEASURES[m] for m in order])
    axes[0].set_xlabel("Loss of AUC when shuffled (test actors)")
    axes[1].set_xlabel("High minus low arousal, in SDs (training actors)")
    axes[1].axvline(0, color="black", ls=":")
    plt.tight_layout()
    save("arousal_importance")
    # The example: what the model measures, drawn from the wave itself
    fig, axes = plt.subplots(2, 2, figsize=(8, 4), sharex="col", sharey="row")
    for column, (code, title) in enumerate((("ANG", "Anger"), ("SAD", "Sadness"))):
        sound, rate = sf.read(HOME / f"crema/wav/1001_DFA_{code}_XX.wav", dtype="float32")
        axes[0, column].plot(np.arange(len(sound)) / rate, sound, lw=.4, color=BLUE)
        axes[0, column].set_title(f"{title}: same actor, same sentence")
        starts = range(0, len(sound) - 640, 160)
        level = [10 * np.log10(np.mean(sound[s:s + 640] ** 2) + 1e-10) for s in starts]
        axes[1, column].plot([(s + 320) / rate for s in starts], level, color=ORANGE)
        axes[1, column].set_xlabel("Seconds")
    axes[0, 0].set_ylabel("Wave")
    axes[1, 0].set_ylabel("Loudness of each\n40 ms frame (dB)")
    plt.tight_layout()
    save("arousal_example")


def words():
    """All result figures of the words paper."""
    w, t = N["words"], N["data"]["texts"]
    published = json.loads((HERE.parents[1] / "voice-sample/word-emotion/final_words.json").read_text())["sets"]
    names = {"envent": "crowd-enVENT\n(life events)", "mosei": "CMU-MOSEI\n(speech)", "brighter": "BRIGHTER\n(social media)", "isear": "ISEAR\n(life events)", "meld": "MELD\n(TV show)"}
    order = ["anger", "disgust", "fear", "happiness", "sadness", "surprise", "neutral"]
    label = {"envent": "crowd-enVENT", "empathetic": "EmpatheticDialogues", "mosei": "CMU-MOSEI", "goemotions": "GoEmotions", "meld": "MELD"}
    stacked("words_labels", {label[s]: t[f"{s} train"]["emotions"] for s in label}, order, "Training texts, before sampling")
    fig, ax = plt.subplots(figsize=(7.5, 3.4))
    rows = [(f"{label.get(s, s.upper())}, {p}", t[f"{s} {p}"]) for s, p in (("envent", "train"), ("empathetic", "train"), ("mosei", "train"), ("goemotions", "train"), ("meld", "train"), ("envent", "test"), ("mosei", "test"), ("brighter", "test"), ("isear", "check"), ("meld", "check"))]
    ax.barh(range(len(rows)), [r["words_mean"] for _, r in rows], color=[BLUE if "train" in n else ORANGE for n, _ in rows])
    for i, (_, r) in enumerate(rows):
        ax.text(r["words_mean"], i, f" {r['words_mean']:.0f} (longest {r['words_max']})", va="center", fontsize=9)
    ax.set_yticks(range(len(rows)), [n.replace(", check", ", test") for n, _ in rows])
    ax.invert_yaxis()
    ax.set(xlabel="Average words in a text", xlim=(0, 30))
    save("words_lengths")
    fig, ax = plt.subplots(figsize=(8, 4))
    for k, (m, text, color) in enumerate((("old", "Earlier public model", GRAY), ("new", "Retrained model", BLUE))):
        for i, s in enumerate(names):
            a = published[s][m]   # the published test: all seven emotions allowed
            y, (lo, hi) = a["balanced_accuracy"] * 100, a["interval_95"]
            ax.bar(i + (k - .5) * .38, y, .36, color=color, label=text if not i else None)
            ax.errorbar(i + (k - .5) * .38, y, [[y - lo * 100], [hi * 100 - y]], color="black", lw=1, capsize=2)
            if k:
                ax.hlines(published[s]["chance"] * 100, i - .42, i + .42, color="black", ls=":", label=None if i else "Guessing")
    ax.set_xticks(range(5), names.values())
    ax.set(ylabel="Balanced accuracy (%)", ylim=(0, 100))
    ax.legend(frameon=False, ncols=3, loc="upper center", bbox_to_anchor=(.5, 1.13))
    save("words_performance")
    confusion("words_confusion", [(n, w["new"][s]["labels"], w["new"][s]["confusion_rows_truth"]) for s, n in (("mosei", "CMU-MOSEI transcripts"), ("envent", "crowd-enVENT"))])
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    for i, e in enumerate(order):
        x = [w[m]["mosei"]["by_emotion"][e]["recall"] * 100 for m in ("old", "new")]
        ax.plot(x, [i, i], color=GRAY, zorder=1)
        ax.scatter(x[0], i, color=GRAY, label=None if i else "Earlier public model", s=50)
        ax.scatter(x[1], i, color=BLUE, label=None if i else "Retrained model", s=50)
    ax.set_yticks(range(7), [e.capitalize() for e in order])
    ax.invert_yaxis()
    ax.set(xlabel="Share of each emotion found in CMU-MOSEI transcripts (%)", xlim=(0, 100))
    ax.legend(frameon=False, loc="upper right")
    save("words_by_emotion")


def youtube():
    """All figures of the YouTube ratings paper."""
    final = json.loads((HERE.parents[1] / "voice-sample/word-emotion/youtube_final.json").read_text())
    n = json.loads((HERE / "youtube_numbers.json").read_text())
    pipeline("youtube_pipeline", [
        ("1. Text with an emotion label", "The present model's 70,831 training texts: 80% of draws"), ("2. Text rated good, bad, or neither", "YouTube comments or spoken YouTube opinions, one kind per model: 20%"),
        ("3. One RoBERTa model", "Layers 1 to 6 kept as they were; layers 7 to 12 trained"), ("4. Seven shares", "Anger, disgust, fear, happiness, sadness, surprise, neutral"),
        ("5. Correction", "On the emotion if there is one; on the sum for its group if there is only a rating"), ("6. Choice", "The better new model on held-out emotion texts"),
        ("7. Tests, scored once", "Five emotion sets decide; three rated sets show good or bad")])
    # Ratings in each part
    names = {"comments train": "Comments, training", "spoken train": "Spoken opinions, training", "comments test": "Comments, test", "spoken test": "Spoken opinions, test", "reviews test": "Movie reviews, test"}
    fig, ax = plt.subplots(figsize=(7.5, 3))
    left = np.zeros(len(names))
    for rating, color in (("good", BLUE), ("bad", ORANGE), ("neither", GRAY)):
        share = np.array([n["texts"][k]["ratings"].get(rating, 0) / n["texts"][k]["texts"] * 100 for k in names])
        ax.barh(range(len(names)), share, left=left, color=color, label=rating.capitalize())
        for i, s in enumerate(share):
            ax.text(left[i] + s / 2, i, f"{s:.0f}%", ha="center", va="center", color="black" if rating == "neither" else "white")
        left += share
    ax.set_yticks(range(len(names)), names.values())
    ax.invert_yaxis()
    ax.set(xlabel="Share of texts (%)", xlim=(0, 100))
    ax.legend(frameon=False, ncols=3, loc="upper center", bbox_to_anchor=(.5, 1.18))
    save("youtube_labels")
    # Change from the present model
    fig, axes = plt.subplots(1, 2, figsize=(10, 3.8))
    panels = (("emotions", "Naming emotions", {"envent": "crowd-enVENT", "mosei": "CMU-MOSEI", "brighter": "BRIGHTER", "isear": "ISEAR", "meld": "MELD"}),
              ("good_or_bad", "Good or bad", {"comments": "Comments", "spoken": "Spoken opinions", "reviews": "Movie reviews"}))
    for ax, (part, title, sets) in zip(axes, panels):
        for k, (m, text, color) in enumerate((("comments", "Comments added", ORANGE), ("spoken", "Spoken opinions added", BLUE))):
            for i, s in enumerate(sets):
                x, (lo, hi) = final[part][s][m]["gain"] * 100, final[part][s][m]["gain_95"]
                ax.errorbar(x, i + (k - .5) * .3, xerr=[[max(x - lo * 100, 0)], [max(hi * 100 - x, 0)]], fmt="o", color=color, capsize=3, label=None if i else text)
        ax.axvline(0, color="black", ls=":")
        ax.set_yticks(range(len(sets)), sets.values())
        ax.set_ylim(len(sets) - .5, -.5)
        ax.set(title=title, xlabel="Change in balanced accuracy (points)")
    handles, texts = axes[0].get_legend_handles_labels()
    fig.legend(handles, texts, frameon=False, ncols=2, loc="lower center", bbox_to_anchor=(.5, -.07))
    plt.tight_layout()
    save("youtube_gains")
    # Each emotion in speech transcripts
    order = ["anger", "disgust", "fear", "happiness", "sadness", "surprise", "neutral"]
    fig, ax = plt.subplots(figsize=(7.5, 3.8))
    for k, (m, text, color, mark) in enumerate((("present", "Present model", GRAY, "s"), ("comments", "Comments added", ORANGE, "o"), ("spoken", "Spoken opinions added", BLUE, "D"))):
        ax.scatter([final["emotions"]["mosei"][m]["found"][e] * 100 for e in order], np.arange(7) + (k - 1) * .2, color=color, marker=mark, label=text, s=36)
    for i in range(6):
        ax.axhline(i + .5, color="#e3e7ea", lw=.8)
    ax.set_yticks(range(7), [e.capitalize() for e in order])
    ax.invert_yaxis()
    ax.set(xlabel="Share of each emotion found in CMU-MOSEI transcripts (%)", xlim=(0, 100))
    ax.legend(frameon=False, ncols=3, loc="upper center", bbox_to_anchor=(.5, 1.14))
    save("youtube_by_emotion")
    # Ratings against emotion labels for the same passages
    table = n["spoken_repeats"]["emotions_by_rating"]
    counts = np.array([[table[r].get(e, 0) for e in order] for r in ("good", "bad", "neither")])
    share = counts / counts.sum(1, keepdims=True) * 100
    fig, ax = plt.subplots(figsize=(7.5, 2.9))
    ax.imshow(share, cmap="Blues", vmin=0, vmax=100, aspect="auto")
    for i in range(3):
        for j in range(7):
            ax.text(j, i, f"{share[i, j]:.0f}", ha="center", va="center", color="white" if share[i, j] > 55 else "black")
    ax.set_xticks(range(7), [e.capitalize() for e in order])
    ax.set_yticks(range(3), ["Good", "Bad", "Neither"])
    ax.set(xlabel="Emotion label", ylabel="Rating")
    save("youtube_agreement")


def main():
    """Draw everything."""
    OUT.mkdir(exist_ok=True)
    pipeline("whisper_pipeline", [
        ("1. Public recordings", "CREMA-D, MELD, CMU-MOSEI, EARS: 15,471 clips"), ("2. One format", "One channel, 16,000 samples a second; up to 5 random seconds, random loudness"),
        ("3. Spectrogram", "25 ms windows every 10 ms, 80 mel bands, log scale"), ("4. Whisper layers 1 to 4", "Kept as OpenAI trained them"),
        ("5. Whisper layers 5 to 8", "Trained further on emotion: 28.3 million numbers"), ("6. Five small classifiers", "After layers 4 to 8, on the average over time; their answers are averaged"),
        ("7. Six shares", "Anger, disgust, fear, happiness, neutral, sadness"), ("8. Tests, scored once", "Three new sets decide; four acted sets check for losses")])
    pipeline("wavlm_pipeline", [
        ("1. Public recordings", "CREMA-D, MELD, CMU-MOSEI, EARS: 15,471 clips"), ("2. One format", "One channel, 16,000 samples a second, fixed scaling"),
        ("3. Seven learned filters", "One set of 512 values every 20 ms, from 25 ms of sound"), ("4. WavLM layers 1 to 10", "Podcast-tuned by the 3loi team; not changed here"),
        ("5. Average over time", "After layer 7 and after layer 10: 1,024 values each"), ("6. Two logistic regressions", "Trained here: 12,300 numbers; their answers are averaged"),
        ("7. Six shares", "Joined with the Whisper model's shares on computers"), ("8. Tests, scored once", "Three new sets decide; four acted sets check for losses")])
    pipeline("arousal_pipeline", [
        ("1. CREMA-D", "6,166 clips from 91 actors: anger, fear, happiness, neutral, sadness"), ("2. Split by actor", "72 actors to train, 19 other actors to test"),
        ("3. Frames", "40 ms every 10 ms: loudness, pitch, and brightness"), ("4. Seven voice measures", "One set for each clip, put on one scale"),
        ("5. Logistic regression", "Strength chosen by five-fold cross-validation, whole actors together"), ("6. Score from 0 to 100", "0 is low arousal, 100 is high"),
        ("7. Tests", "Unseen actors, joined clips, and three other data sets")])
    pipeline("words_pipeline", [
        ("1. Five public text sources", "70,831 training texts, sorted into seven emotions"), ("2. Remove overlap", "No writer, video, or conversation in two splits; no test text in training"),
        ("3. Word pieces", "Up to 128 for each text"), ("4. RoBERTa layers 1 to 6", "Kept as they were"), ("5. RoBERTa layers 7 to 12", "Trained further, with a new last step for seven emotions"),
        ("6. Seven shares", "Averaged over passages of up to 80 words"), ("7. Tests, scored once", "Three sets decide; two earlier sets check for losses")])
    old = {"crema": {"ANG": 1006, "DIS": 1006, "FEA": 1006, "HAP": 1006, "NEU": 861, "SAD": 1006}, "meld": {"ANG": 450, "DIS": 256, "FEA": 244, "HAP": 450, "NEU": 700, "SAD": 450}}
    stacked("voice_labels", {"CREMA-D": old["crema"], "MELD": old["meld"], "CMU-MOSEI": N["data"]["mosei_train_emotions"], "EARS": N["data"]["ears_train_emotions"]}, SIX, "Training clips")
    example()
    for m, text in (("whisper", "Whisper model alone (phones)"), ("wavlm", "WavLM model alone")):
        performance(f"{m}_performance", m, text)
        links(f"{m}_measures", m)
        acc = N["voice"]["accuracy"][m]
        confusion(f"{m}_confusion", [(n, acc[s]["labels"], acc[s]["confusion_rows_truth"]) for s, n in (("mosei", "CMU-MOSEI (natural)"), ("crema", "CREMA-D (acted, unseen actors)"))])
    arousal()
    if "words" in N:
        words()
    youtube()


if __name__ == "__main__":
    youtube() if sys.argv[2:] == ["youtube"] else main()
