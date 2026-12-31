"""Build the five papers: four on the models ACT uses, one on the YouTube ratings test.

    python3 build_papers.py

Writes WHISPER_VOICE_EMOTION.md, WAVLM_VOICE_EMOTION.md, VOICE_AROUSAL.md,
EMOTION_IN_WORDS.md, and YOUTUBE_RATINGS.md beside this file. Edit the text in
text_voice.py, text_arousal.py, text_words.py, text_youtube.py, or shared.py, not in those files.
Also writes ../../reproduce/PATHS.md.

Tables are filled from saved results, so numbers are not typed twice:
    paper_numbers.json                          made by paper_numbers.py
    ../../voice-sample/affect-training/final_voice.json    published voice test
    ../../voice-sample/word-emotion/final_words.json       published words test
    ../../voice-sample/word-emotion/youtube_final.json     YouTube ratings test
    youtube_numbers.json                        made by youtube_numbers.py
    ../../voice-sample/arousal-model/*.json                published arousal test
Text shared by several papers is in shared.py. Figures: paper_figures.py.
"""
import json
import re
import sys
from pathlib import Path

from text_methods import fill
from shared import (ACOUSTIC_NOT_USED, DATA_TEXT, DATA_VOICE, ETHICS, FIGURES, GUIDELINES, HEAD, INTRO_VOICE, PACKAGES, REFERENCES, REPO,
                    locations, reproduce)

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
N = json.loads((HERE / "paper_numbers.json").read_text())
VOICE = json.loads((ROOT / "voice-sample/affect-training/final_voice.json").read_text())
WORDS = json.loads((ROOT / "voice-sample/word-emotion/final_words.json").read_text())
OTHER = json.loads((ROOT / "voice-sample/arousal-model/other_speech.json").read_text())
SIX = {"ANG": "Anger", "DIS": "Disgust", "FEA": "Fear", "HAP": "Happiness", "NEU": "Neutral", "SAD": "Sadness"}
SETS = {"mosei": "CMU-MOSEI, natural", "emilia": "Emo-Emilia, real-world", "bench": "VocalAffectBench, performed", "esd": "ESD, acted",
        "jl": "JL Corpus, acted", "crema": "CREMA-D unseen actors, acted", "rav": "RAVDESS, acted"}
TEXTS = {"envent": "crowd-enVENT, life events", "mosei": "CMU-MOSEI, speech transcripts", "brighter": "BRIGHTER, social media",
         "isear": "ISEAR, life events", "meld": "MELD, TV lines"}
MEASURES = {"voice_loudness_sd_db": "Loudness variation (dB)", "voice_loudness_change_db": "Loudness change (dB)", "voice_pitch_semitones": "Typical pitch (semitones above 100 Hz)",
            "voice_brightness_db": "Brightness (dB)", "voice_hnr_db": "Harmonics-to-noise ratio (dB)", "voice_pitch_change_pct": "Pitch change (%)",
            "voice_pitch_sd_semitones": "Pitch variation (semitones)"}
pc = lambda x: f"{x * 100:.1f}%"
span = lambda v: f"{v[0] * 100:.1f} to {v[1] * 100:.1f}"
d3 = lambda x: f"{x:.3f}"


def table(title, head, rows):
    """A numbered table with its title above it."""
    lines = [f"**{title}**", "", "| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    return "\n".join(lines + ["| " + " | ".join(str(c) for c in r) + " |" for r in rows])


def figure(name, number, alt, caption):
    """A figure with a description for screen readers and a caption."""
    return f"![{alt}]({FIGURES}{name}.png)\n\n**Figure {number}.** {caption}"


# ---------- tables used by both voice papers ----------

def voice_sample():
    """Table 1 for the voice models."""
    d, L = N["data"], N["data"]["lengths"]
    who = {"crema train": "72 actors", "meld train": "Not listed with the clips", "mosei train": f"{d['mosei_train_groups']:,} videos", "ears train": "92 speakers",
           "crema test": "19 actors", "mosei test": "325 videos", "emilia test": "Not described", "bench test": "Not described", "esd test": "10 speakers", "jl test": "4 speakers", "rav test": "24 speakers"}
    names = {"crema": "CREMA-D", "meld": "MELD", "mosei": "CMU-MOSEI", "ears": "EARS", "bench": "VocalAffectBench", "emilia": "Emo-Emilia", "esd": "ESD", "jl": "JL Corpus", "rav": "RAVDESS"}
    rows = []
    for key in who:
        source, part = key.split()
        x = L[key]
        rows.append([names[source], "Training" if part == "train" else "Test", who[key], f"{x['clips']:,}", f"{x['hours']:.2f}", f"{x['mean']:.1f} ({x['sd']:.1f})", f"{x['median']:.1f}", f"{x['shortest']:.1f} to {x['longest']:.1f}"])
    train = [L[k] for k in who if k.endswith("train")]
    test = [L[k] for k in who if k.endswith("test")]
    for name, part in (("**Total**", train), ("**Total**", test)):
        rows.append([name, "Training" if part is train else "Test", "", f"**{sum(x['clips'] for x in part):,}**", f"**{sum(x['hours'] for x in part):.2f}**", "", "", ""])
    return table("Table 1. Sample characteristics", ["Data set", "Used for", "People", "Clips", "Hours", "Mean seconds (SD)", "Median", "Range"], rows)


def voice_labels():
    """Counts and shares of each emotion."""
    d = N["data"]
    old = {"CREMA-D": dict(ANG=1006, DIS=1006, FEA=1006, HAP=1006, NEU=861, SAD=1006), "MELD": dict(ANG=450, DIS=256, FEA=244, HAP=450, NEU=700, SAD=450)}
    sets = {**old, "CMU-MOSEI": d["mosei_train_emotions"], "EARS": d["ears_train_emotions"]}
    rows = [[n, *(f"{c.get(e, 0):,} ({c.get(e, 0) / sum(c.values()):.0%})" for e in SIX)] for n, c in sets.items()]
    rows += [[SETS[s].split(",")[0] + ", test", *(f"{d[s + '_test']['emotions'].get(e, 0):,}" if e in d[s + "_test"]["emotions"] else "-" for e in SIX)] for s in SETS]
    return table("Emotion labels in each set", ["Set", *SIX.values()], rows)


def voice_main(model, device, name):
    """Table 5: every accuracy measure on every test set."""
    a = N["voice"]["accuracy"][model]
    rows = [[SETS[s], f"{a[s]['clips']:,}", pc(a[s]["guessing"]), f"**{pc(a[s]['balanced_accuracy'])}** ({span(a[s]['balanced_accuracy_95'])})", pc(a[s]["accuracy"]), pc(a[s]["always_commonest"]["accuracy"]),
             d3(a[s]["macro_f1"]), d3(a[s]["weighted_f1"]), d3(a[s]["auroc_one_vs_rest"]), d3(a[s]["auprc_one_vs_rest"]), f"{a[s]['brier']:.3f} / {a[s]['brier_equal_shares']:.3f}", d3(a[s]["calibration_error"])] for s in SETS]
    return table(f"Table 5. {name}: performance on each test set", ["Test set", "Clips", "Guessing", "Balanced accuracy (95% interval)", "Accuracy", "Accuracy if always the commonest", "Macro F1", "Weighted F1", "AUROC", "AUPRC", "Brier score / equal shares", "Calibration error"], rows)


def voice_compare(model):
    """The outline's Table 2: this model beside simpler ones, CREMA-D test actors."""
    v = N["voice"]
    rows = [["Always the commonest emotion", pc(v["accuracy"][model]["crema"]["always_commonest"]["accuracy"]), "16.7%", d3(v["accuracy"][model]["crema"]["always_commonest"]["macro_f1"]), "0.500"]]
    show = lambda n, a: [n, pc(a["accuracy"]), f"{pc(a['balanced_accuracy'])} ({span(a['balanced_accuracy_95'])})", d3(a["macro_f1"]), d3(a["auroc_one_vs_rest"])]
    rows += [show(n, a) for n, a in v["conventional_on_crema"].items()]
    rows += [show("**Whisper model**", v["accuracy"]["whisper"]["crema"]), show("**WavLM model**", v["accuracy"]["wavlm"]["crema"]), show("**Both together**", v["accuracy"]["together"]["crema"])]
    return table("Model comparison on 19 unseen CREMA-D actors", ["Model", "Accuracy", "Balanced accuracy (95% interval)", "Macro F1", "AUROC"], rows)


def by_emotion(answers, names, sets):
    """Table 6: precision, recall, specificity, and F1 for each emotion."""
    rows = [[sets[s], names[e], f"{x['clips']:,}", *(pc(x[k]) for k in ("precision", "recall", "specificity")), d3(x["f1"]), d3(x["auroc"])] for s in sets for e, x in answers[s]["by_emotion"].items()]
    return table("Table 6. Performance for each emotion", ["Test set", "Emotion", "Number", "Precision", "Recall", "Specificity", "F1", "AUROC"], rows)


def voice_groups(model):
    """Table 7: groups of speakers."""
    rows = [[k.split()[0].upper().replace("CREMA", "CREMA-D").replace("RAV", "RAVDESS"), " ".join(k.split()[1:]).replace(" minus ", " and "), " and ".join(map(str, x["speakers"])), " and ".join(pc(b) for b in x["balanced_accuracy"]), f"{x['difference'] * 100:+.1f}", span(x["difference_95"])] for k, x in N["voice"]["subgroups"][model].items()]
    return table("Table 7. Balanced accuracy in groups of speakers", ["Test set", "Groups (first and second)", "Speakers", "Accuracy", "First minus second, points", "95% interval"], rows)


def voice_change(device):
    """First version against the retrained one, scored once."""
    s = VOICE[device]["sets"]
    rows = [[SETS[k], f"{pc(s[k]['old']['balanced_accuracy'])}", f"{pc(s[k]['new']['balanced_accuracy'])}", f"{s[k]['gain'] * 100:+.1f} ({span(s[k]['gain_95'])})"] for k in SETS]
    return table("First version against the retrained version, same clips", ["Test set", "First version", "Retrained", "Change in points (95% interval)"], rows)


def voice_length(model):
    """Accuracy for short, middle, and long clips."""
    x = N["voice"]["length"][model]
    rows = [[SETS[s], *(f"{pc(t['balanced_accuracy'])} ({t['median_seconds']:.1f} s)" for t in x[s])] for s in x]
    return table("Balanced accuracy by clip length (middle length of each third)", ["Test set", "Shortest third", "Middle third", "Longest third"], rows)


VOICE_AUDIO = table("Table 2. Audio acquisition and preprocessing", ["Parameter", "Value"], [
    ["Original sampling rate", "CREMA-D 48,000 Hz video sound, obtained as 16,000 Hz; EARS 48,000 Hz; RAVDESS 48,000 Hz; JL Corpus 44,100 Hz; the others were obtained at 16,000 Hz"],
    ["Rate used", "16,000 Hz"], ["Resampling", "Polyphase filter (SciPy `resample_poly`)"], ["Channels", "One; stereo files were averaged"],
    ["Bit depth as stored", "16-bit; 24-bit for MELD training clips"], ["Working data type", "32-bit floating point"],
    ["Loudness normalization", "None. Loudness is part of how emotion sounds"], ["Pre-emphasis, high-pass filter, noise reduction", "None"],
    ["Voice activity detection in training", "None for CREMA-D and MELD. EARS recordings were cut into pieces of up to 8 s"],
    ["Silence rule on the website", "A piece is skipped if no 0.3-second stretch has a root mean square level above 0.003 of full scale"],
    ["Shortest clip", "1 s in training and tests; 2 s for a piece on the website"], ["Longest clip in training data", "12.0 s (MELD); CMU-MOSEI and EARS pieces 8.0 s"],
    ["Overlap between pieces", "None"], ["Clipping detection, signal-to-noise screening", "Not done"]])

VOICE_AIMS = """1. Does the model name the emotion in a voice better than guessing, for speakers it has never heard?
2. How does it compare with conventional models built on named voice measures, and with the other ACT voice model?
3. Which voice measures move with its answers?
4. Does it hold up on natural speech and on recordings from other sources?

We expected it to beat guessing everywhere and to be weaker on natural speech than on acted speech. The rule for replacing the earlier version was published before training. No other hypothesis was registered."""

VOICE_LABEL_METHOD = """**What is predicted.** One of six emotions for each clip: anger, disgust, fear, happiness, neutral, or sadness. The categories exclude each other. The model gives a share to each, and the shares add to 1. **It estimates portrayed or perceived emotion, not what the speaker felt.**

| Data set | Where the label came from | Raters for each clip | Agreement |
|---|---|---|---|
| CREMA-D | The emotion the actor was told to show | About 10 for each way of presenting it (used by its authors to check, not used here) | People hearing the sound alone named the intended emotion [40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/) |
| MELD | Majority vote of people watching the video | 3 | [Fleiss' kappa 0.43](https://aclanthology.org/P19-1050.pdf) |
| CMU-MOSEI | Ratings of six emotions from 0 to 3 by [three Mechanical Turk workers with Master status](https://aclanthology.org/P18-1208.pdf) | 3 | Not used here |
| EARS | The emotion the speaker was asked to improvise | None | Not reported |
| Emo-Emilia | Machine labels [checked by at least two experts](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia) | 2 or more | Not used here |
| VocalAffectBench | Labels supplied by its authors | Not used here | Not used here |
| ESD, RAVDESS, JL Corpus | The emotion the speaker was told to show | Rated separately by their authors | RAVDESS about [63% correct from sound alone](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0196391); JL Corpus [about 70%](https://www.isca-archive.org/interspeech_2018/james18_interspeech.pdf) |

**CMU-MOSEI labels.** The top-rated emotion was the label, and a clip rated zero on everything was neutral. Clips with tied top emotions or surprise on top were left out. In training, half of the target was the top emotion and half was shared among the emotions in proportion to their ratings, because several are often present.

**Not available:** whether raters were blinded, how ratings lined up in time within a clip, and any self-report of feeling. We collected no labels ourselves."""

VOICE_SPLIT = """| Part | What it was for | Clips |
|---|---|---|
| Training | Fitting | 15,471 |
| Development | Choosing settings | 1,558: CMU-MOSEI 448, EARS 210 (15 other speakers), and 300 each from RAVDESS, JL Corpus, and MELD test clips |
| Test, new | Deciding whether to adopt the model. Never scored before | CMU-MOSEI 1,043, Emo-Emilia 600, VocalAffectBench 240 |
| Test, check | Looking for losses on acted speech. **Seen during development**, except that ESD was not used for choices | ESD 1,715, JL Corpus 960, CREMA-D 1,551, RAVDESS 1,056 |

- **CREMA-D:** split by actor. The 19 test actors are in no training set.
- **CMU-MOSEI:** split by video. The 817 videos in our earlier tests were left out everywhere. It does not name speakers, so one person could appear in two videos and in two parts.
- **EARS:** split by speaker.
- **MELD:** its own published split. The same television actors appear throughout, so it is not independent by speaker.
- **Cross-validation:** not used for the final fit. The development set served that purpose."""

VOICE_STATS = """**Main measure:** balanced accuracy, also called unweighted average recall: the share of each emotion named correctly, averaged over emotions. For sets with four emotions the model chose among those four. As on the website, each test clip was cut into pieces of up to 8 seconds, up to 60 seconds in all, and the shares were averaged. Every test used the 8-bit files the website downloads.

**Also reported:** accuracy, macro and weighted F1, precision, recall, specificity, AUROC and AUPRC (each emotion against the rest, averaged), multiclass Brier score, and expected calibration error in 10 equal bins.

**Uncertainty.** Intervals are the middle 95% of 2,000 bootstrap resamples of whole speakers, videos, or source recordings, because clips from one person are alike. VocalAffectBench names no speakers, so its clips were resampled one by one. A permutation test (1,000 shuffles) compared each result with chance.

**Planned and unplanned.** The comparison with the first version was planned, published, and scored once. **All other measures were worked out afterward,** from the saved answers of that one scoring. They were not used to change the model. No correction was made for the number of comparisons. The model was trained once, so variation between random seeds is unknown. No sample-size calculation was made."""


def layers_table(model):
    """Sensitivity analyses that use saved answers of the final model."""
    a = N["voice"]["accuracy"]
    rows = [["WavLM model as used: layers 7 and 10", *(d3(a["wavlm"][s]["macro_f1"]) for s in SETS)], ["Layer 7 only", *(d3(a["layer7"][s]["macro_f1"]) for s in SETS)],
            ["Layer 10 only", *(d3(a["layer10"][s]["macro_f1"]) for s in SETS)], ["Whisper model alone", *(d3(a["whisper"][s]["macro_f1"]) for s in SETS)], ["Both models together", *(d3(a["together"][s]["macro_f1"]) for s in SETS)]]
    return table("Supplementary Table 4. Sensitivity: macro F1 with parts removed or joined", ["Version", *(v.split(",")[0] for v in SETS.values())], rows)


def closing(which, files):
    """Sections that end every paper."""
    return "\n\n".join([reproduce(which), locations(which), "## Reporting guidelines\n\n" + GUIDELINES,
                        "## Funding, authorship, and interests\n\nACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Authors: to be determined.** Contributions and competing interests: to be completed. Written with AI assistance (Perplexity). Draft, not peer reviewed.",
                        "## References\n\n" + "\n".join(f"{i}. {REFERENCES[k]}" for i, k in enumerate(sorted(files, key=lambda k: REFERENCES[k]), 1))])


BUILD = {"HEAD": HEAD}


def write(name, title, parts):
    """Save a paper and check that its abstract is 250 to 300 words."""
    text = f"# {title}\n\n{HEAD}\n\n" + "\n\n".join(p.strip() for p in parts) + "\n"
    text = fill(name, text)   # model type, training routine, and libraries
    abstract = re.sub(r"\]\([^)]*\)|[*\[]", "", text.split("## 2. Abstract")[1].split("## 3.")[0])
    print(name, "abstract words:", len(abstract.split()), "all words:", len(text.split()))
    (HERE / name).write_text(text)


def paths_file():
    """Write reproduce/PATHS.md: every folder, command, and model of all five."""
    names = {"whisper": "Emotion in the voice, Whisper part", "wavlm": "Emotion in the voice, WavLM part", "arousal": "Arousal in the voice", "words": "Emotion in the words", "youtube": "YouTube ratings test (models not used)"}
    papers = {"whisper": "WHISPER_VOICE_EMOTION", "wavlm": "WAVLM_VOICE_EMOTION", "arousal": "VOICE_AROUSAL", "words": "EMOTION_IN_WORDS", "youtube": "YOUTUBE_RATINGS"}
    text = "# Where every model, data set, and training folder is\n\nMade by `docs/papers/build_papers.py` from the lists in `docs/papers/shared.py`. Edit those, not this file. `pwd` is the folder a command was run from.\n\n"
    text += "\n\n".join(f"# {names[k]}\n\nPaper: [{papers[k]}.md](../docs/papers/{papers[k]}.md)\n\n" + locations(k).split("The repository was at")[0].replace("## Where everything is\n\n", "").strip() for k in names)
    text += "\n\n# When you retrain\n\n`retrain.sh WORK_FOLDER` makes the same folders inside `WORK_FOLDER`. Code is copied to `WORK_FOLDER/code`, and starting models go to `WORK_FOLDER/huggingface`.\n"
    (ROOT / "reproduce" / "PATHS.md").write_text(text)


if __name__ == "__main__":
    # Let the text files import this one by name without running it twice.
    sys.modules["build_papers"] = sys.modules["__main__"]
    import text_arousal, text_voice, text_words, text_youtube
    for module in (text_voice, text_arousal, text_words, text_youtube):
        module.build()
    paths_file()
