"""Text of the voice arousal paper. See build_papers.py."""
from build_papers import *

LONG = json.loads((ROOT / "voice-sample/arousal-model/results.json").read_text())["long_speech"]


def build():
    """The arousal paper."""
    a = N["arousal"]
    t, m, c = a["test"], a["measures"], a["methods_cross_validated_auc"]
    five = {"ANG": "Anger", "FEA": "Fear", "HAP": "Happiness", "NEU": "Neutral", "SAD": "Sadness"}
    (tn, fp), (fn, tp) = t["confusion_rows_low_high"]
    outside = table("CREMA-D test actors beside three other collections", ["Test set", "Clips", "Speakers", "AUC (95% interval)", "AUC within a speaker", "Low-arousal clips called high: neutral, sad"], [
        [n, f"{x['clips']:,}", x["speakers"], f"{x['auc']:.3f} ({x['auc_95ci'][0]:.3f} to {x['auc_95ci'][1]:.3f})", d3(x["auc_within_speaker"]), f"{pc(x['called_high_by_emotion']['NEU'])}, {pc(x['called_high_by_emotion']['SAD'])}"]
        for n, x in OTHER.items() if "called_high_by_emotion" in x and "NEU" in x["called_high_by_emotion"]])
    write("VOICE_AROUSAL.md", "Estimating Vocal Arousal from Seven Measures of the Voice: Development and Testing", [
f"""## 2. Abstract

**Background.** Arousal, or how activated a person sounds, is one of the emotional signals most clearly carried by the voice. A small model built on named measures can be read and checked, unlike a large network.

**Objective.** To estimate from a short clip of English speech whether the voice sounds high in arousal, and to report which voice measures drive the answer.

**Methods.** We used CREMA-D, in which 91 actors spoke 12 sentences in set emotions. Anger, fear, and happiness counted as high arousal, and neutral and sadness as low. Seven measures of pitch, loudness, periodicity, and brightness were taken from 40-millisecond frames every 10 milliseconds and summarized for each clip. A logistic regression, not a neural network, was trained in scikit-learn on 4,881 clips from 72 actors, with its penalty chosen by cross-validation that kept actors together. It was tested on 1,285 clips from 19 other actors and on three other collections. Intervals resampled whole actors.

**Results.** The area under the curve (AUC) was {t['auc']:.3f} (95% interval {t['auc_95'][0]:.3f} to {t['auc_95'][1]:.3f}). At a cutoff of 50, sensitivity was {pc(tp / (tp + fn))}, specificity {pc(tn / (tn + fp))}, and balanced accuracy {pc(t['balanced_accuracy'])}. Loudness variation mattered most. Random forests did slightly better in cross-validation ({c['Random forest']['mean']:.3f} against {c['Logistic regression']['mean']:.3f}). In other collections, AUC ranged from {OTHER['RAVDESS']['auc']:.3f} to {OTHER['JL Corpus']['auc']:.3f}, but nearly every clip was called high, including most neutral and sad ones.

**Conclusions.** Seven measures can rank acted voices by arousal fairly well, and the whole model can be written on one line. The ranking carries over to other recordings, but the 0 to 100 score does not keep its meaning across microphones and rooms. It suits comparisons within one person on one device. It has not been tested on felt arousal, patients, or natural speech with arousal ratings.""",
"## 3. Introduction\n\n" + INTRO_VOICE + """

Arousal has been rated [without any training data](http://ieeexplore.ieee.org/document/6823638/) from pitch, loudness, and brightness (Bone et al., 2014). That work guided our choice of measures.

### 3.4 Aims

1. Can seven named measures separate high-arousal from low-arousal acted speech in people the model has never heard?
2. How much is lost by using a simple model in place of a more flexible one?
3. Which measures matter most?
4. Does it hold up on other recordings?

We expected louder, more varied, higher, and brighter voices to score higher. No hypothesis was registered.""",
"""## 4. Methods

### 4.1 Design

One logistic regression on seven measures (Figure 1). **It is one model, not an average of several,** and uses neither Whisper nor WavLM.

""" + figure("arousal_pipeline", 1, "Steps from CREMA-D recordings through frames and seven voice measures to a logistic regression and a score from 0 to 100", "From recordings to the arousal score.") + """

### 4.2 Data sources and people

No recordings were made for this study. No patient and no participant in an ACT study was included.

**Training and main test: [CREMA-D](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/)** (Cao et al., 2014). 7,442 clips from 91 actors (48 men, 43 women; aged 20 to 74), who said 12 fixed sentences in six emotions on camera, guided by theater directors. The recordings are in English. We used the 16,000 Hz sound files.

| Reason | Clips |
|---|---|
| All clips | 7,442 |
| Left out: disgust, which is not clearly high or low | 1,271 |
| Left out: could not be measured (fewer than 20 voiced frames) | 5 |
| **Used** | **6,166** |
| Training, 72 actors | 4,881 |
| Test, 19 other actors | 1,285 |

**Other tests.** [ESD](https://arxiv.org/abs/2105.14762) English part (10 speakers), [JL Corpus](https://www.isca-archive.org/interspeech_2018/james18_interspeech.pdf) (4 speakers of New Zealand English), and [RAVDESS](https://doi.org/10.1371/journal.pone.0196391) (24 actors, two sentences). All are acted.

### 4.3 Labels

| Label | Emotions |
|---|---|
| High arousal | Anger, fear, happiness |
| Low arousal | Neutral, sadness |

The emotion is the one the actor was told to show. **No one rated arousal directly.** This grouping is a simplification: sadness can be agitated, and happiness can be calm. CREMA-D raters who heard only the sound named the intended emotion [40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/), so some clips may not sound like their label.

### 4.4 Preparing the sound

""" + table("Table 2. Audio acquisition and preprocessing", ["Parameter", "Value"], [
    ["Rate used", "16,000 Hz, one channel, 16-bit files"], ["Loudness normalization", "None, but average loudness is not a measure in this model"], ["Pre-emphasis, filtering, noise reduction", "None"],
    ["Speech detection", "By loudness: a frame counts as speech if louder than the background (10th percentile) plus 10 dB, with the cutoff kept 10 to 25 dB below the 95th percentile"],
    ["Silent clips", "Not scored if the 95th percentile is under -55 dB"], ["Pitch errors", "Frames an octave or more from the clip's median pitch are dropped"], ["Least voice needed", "20 voiced frames"], ["Clipping and noise screening", "Not done"]]) + """

### 4.5 Pieces and frames

| Unit | Length | Starts every | Overlap |
|---|---|---|---|
| Training or test clip, scored whole | 1.3 to 5.0 s | - | - |
| Piece of a Voice Sample recording | 2.5 s, to match the training clips | 2.5 s | None |
| Frame | 40 ms (640 samples) | 10 ms (160 samples) | 30 ms, 75% |

A 2.5-second clip has 247 frames. A shorter last piece of a recording is dropped. The final score is the average over the pieces.

### 4.6 Acoustic features

Pitch comes from [the autocorrelation of each speech frame](https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf) (Boersma, 1993), between 75 and 400 Hz, corrected for the window's shape and refined between samples. A frame is voiced if it matches its own repeat with a strength above 0.5.

""" + table("Table 3. The seven measures and their part in the score", ["Measure", "How it is worked out", "Training average", "Training SD", "Weight"], [
    ["Typical pitch", "Median over voiced frames, in semitones above 100 Hz", "9.85", "6.01", "0.38"], ["Pitch variation", "SD over voiced frames, in semitones", "3.29", "1.21", "0.19"],
    ["Pitch change", "Average change between neighboring voiced frames, in percent", "5.54", "4.77", "-0.09"], ["Loudness variation", "SD over speech frames, in dB", "4.46", "1.38", "0.78"],
    ["Loudness change", "Average change between neighboring voiced frames, in dB", "1.01", "0.27", "0.35"], ["Harmonics-to-noise ratio", "10 x log10(r / (1 - r)), r being how closely the frame repeats. Low in breathy or hoarse voices", "6.60", "2.03", "0.15"],
    ["Brightness", "Energy at 1 to 5 kHz against 50 Hz to 1 kHz, in dB, over voiced frames", "-15.27", "4.57", "0.30"]]) + """

Average loudness was left out because it depends on the microphone and its distance. Pauses were left out because the clips are short. """ + ACOUSTIC_NOT_USED + """ The measuring code was written for this project and has not been compared with Praat or openSMILE.

### 4.7 Spectrograms and learned features

Not used as model input. A 1,024-point Fourier transform is used only to work out brightness.

### 4.8 Feature selection

The seven were chosen from earlier research, not by an automated search. All are used.

### 4.9 Model

@@MODEL_TYPE@@

""" + table("Table 4. Model and training settings", ["Setting", "Value"], [
    ["Type", "Logistic regression"], ["Input", "7 measures, each minus its training average and divided by its training SD"], ["Output", "Score from 0 to 100"], ["Numbers in the model", "22: 7 averages, 7 SDs, 7 weights, 1 constant"],
    ["Penalty", "L2; C = 0.006, chosen from 10 values"], ["Class weights", "High and low given equal total weight"], ["Time", "Seconds, once the measures are made"]]) + """

**The whole model.** With each measure standardized: z = 0.32 + 0.38 pitch + 0.19 pitch variation - 0.09 pitch change + 0.78 loudness variation + 0.35 loudness change + 0.15 harmonics-to-noise ratio + 0.30 brightness. Score = 100 / (1 + e^-z). The weights here are rounded; the exact ones are in the model file.

**Compared with:** support vector machine (radial kernel), random forest (500 trees), and gradient boosting, on the same measures and folds.

### 4.10 Training and choice of settings

@@ROUTINE@@

The penalty was chosen by AUC in five-fold cross-validation. Each actor was in one fold only. Nothing else was tuned. Clips that could not be measured were left out, not filled in.

### 4.11 Changes to the sound, and uneven groups

The sound was not changed. High-arousal clips outnumbered low ones by 3,016 to 1,865, which class weights corrected.

### 4.12 Training, development, and test data

The 19 test actors were set aside first, at random by actor (seed 34030). Cross-validation used only the other 72. The three other collections were never used for training.

### 4.13 Measures and statistics

**Main measure:** AUC, the chance that a high-arousal clip scores above a low-arousal one. 0.5 is guessing. We also report AUPRC, sensitivity, specificity, precision, F1, balanced accuracy, Brier score, and calibration error. Intervals are the middle 95% of bootstrap resamples of whole actors. Measures other than AUC, and the comparison with other methods, were added after the model was in use and did not change it. No sample-size calculation was made.

### 4.14 Interpreting the model

For each measure we report its weight, the effect size (Cohen's d, high minus low), the AUC using it alone, the AUC without it, and the fall in AUC when its values are shuffled among test clips. The measures overlap, so weights should not be read one at a time. SHAP was not used. None of this shows cause.

### 4.15 Software and computer

The measures use the website's own JavaScript, run in Node.js.

@@LIBRARIES@@

### 4.16 Ethics

""" + ETHICS,
"## 5. Results\n\n### 5.1 Sample\n\n" + table("Table 1. Sample characteristics", ["Measure", "Training", "Test"], [
    ["Actors", "72", "19"], ["Men, women", "39, 33", "9, 10"], ["Mean age (SD), range", "37.3 (14.0), 20 to 74", "33.1 (9.7), 21 to 56"],
    *[[n, *(f"{a['lengths'][k][q]:,}" if q == "clips" else f"{a['lengths'][k][q]:.1f}" for k in ("train", "test"))] for n, q in (("Clips", "clips"), ("Hours", "hours"), ("Mean length, s", "mean"), ("SD of length, s", "sd"), ("Median length, s", "median"), ("Shortest, s", "shortest"), ("Longest, s", "longest"))]]) + """

### 5.2 Labels

""" + table("Clips by emotion", ["Emotion", "Arousal", "Training", "Test"], [[n, "Low" if e in ("NEU", "SAD") else "High", f"{a['train_emotions'][e]:,}", a["test_emotions"][e]] for e, n in five.items()]) + "\n\n" + figure("arousal_labels", 2, "Bars of clips for each emotion in training and test actors, nearly even", "Clips by emotion.") + """

### 5.3 How emotions sound

""" + table("Each measure by emotion, training actors: average (SD)", ["Measure", *five.values(), "Effect size, high minus low (95% interval)"], [
    [MEASURES[k], *(f"{v['by_emotion'][e][0]:.1f} ({v['by_emotion'][e][1]:.1f})" for e in five), f"{v['effect_size_d']:+.2f} ({v['effect_size_95'][0]:.2f} to {v['effect_size_95'][1]:.2f})"] for k, v in m.items()]) + """

Loudness variation and loudness change separated the groups most, then pitch and brightness. **Pitch variation did not separate them.** Pitch change was larger in low arousal, mostly in sadness.

""" + figure("arousal_example", 3, "Loudness and pitch over time for one actor saying the same sentence in anger and in sadness", "Loudness and pitch in one training actor saying the same sentence in anger and sadness. An example only.") + """

### 5.4 Main results

""" + table("Table 5. Performance on 19 unseen actors, cutoff 50", ["Measure", "Value"], [
    ["AUC (95% interval)", f"**{t['auc']:.3f}** ({t['auc_95'][0]:.3f} to {t['auc_95'][1]:.3f})"], ["AUC within an actor", d3(OTHER["CREMA-D held-out speakers"]["auc_within_speaker"])], ["AUPRC (share that are high: " + pc(t["share_high"]) + ")", d3(t["auprc"])],
    ["Balanced accuracy (95% interval)", f"{pc(t['balanced_accuracy'])} ({span(t['balanced_accuracy_95'])})"], ["Accuracy", pc(t["accuracy"])], ["Accuracy if always called high", pc(t["share_high"])], ["Sensitivity", pc(tp / (tp + fn))], ["Specificity", pc(tn / (tn + fp))],
    ["Precision", pc(t["precision"])], ["F1, high arousal", d3(t["f1"])], ["Macro F1", d3(t["macro_f1"])], ["Brier score / always the average", f"{t['brier']:.3f} / {t['brier_base_rate']:.3f}"], ["Calibration error", d3(t["calibration_error"])]]) + "\n\n" + figure("arousal_performance", 4, "Bars of AUC for unseen CREMA-D actors, ESD, JL Corpus, and RAVDESS, all above guessing", "AUC with 95% intervals on unseen CREMA-D actors and three other collections.") + "\n\n" + table("Model comparison, five-fold cross-validation in training actors", ["Model", "Mean AUC", "Lowest and highest fold"], [[f"**{n}, used**" if n.startswith("Logistic") else n, d3(x["mean"]), f"{x['lowest']:.3f} to {x['highest']:.3f}"] for n, x in c.items()]) + f"""

The random forest was {c['Random forest']['mean'] - c['Logistic regression']['mean']:.3f} higher. We kept the simpler model because it can be read in full.

### 5.5 Each emotion

""" + table("Table 6. Test clips by emotion", ["Emotion", "Label", "Average score", "Called high"], [[n, "Low" if e in ("NEU", "SAD") else "High", OTHER["CREMA-D held-out speakers"]["average_score_by_emotion"][e], pc(OTHER["CREMA-D held-out speakers"]["called_high_by_emotion"][e])] for e, n in five.items()]) + "\n\n" + figure("arousal_confusion", 5, "Confusion matrix of low and high arousal on unseen actors", "Low and high arousal in unseen actors, in percent of each row.") + f"""

**Fear was missed more often than found:** only {pc(OTHER['CREMA-D held-out speakers']['called_high_by_emotion']['FEA'])} of fear clips were called high. Anger was almost always found.

### 5.6 Continuous arousal

The score runs from 0 to 100, but was trained on two groups. No continuous ratings were available, so correlation with rated arousal and error size cannot be reported.

### 5.7 Which measures matter

""" + table("Importance of each measure, unseen actors", ["Measure", "Fall in AUC when shuffled", "AUC without it", "AUC alone"], [[MEASURES[k], d3(v["auc_drop_when_shuffled"]), d3(v["auc_without_it"]), d3(v["auc_alone"])] for k, v in sorted(m.items(), key=lambda q: -q[1]["auc_drop_when_shuffled"])]) + "\n\n" + figure("arousal_importance", 6, "Bars of the fall in AUC when each measure is shuffled. Loudness variation is far ahead", "Fall in AUC when each measure is shuffled.") + f"""

Loudness variation alone reached {m['voice_loudness_sd_db']['auc_alone']:.3f}, close to the whole model's {t['auc']:.3f}.

### 5.8 Sensitivity

Leaving out any one measure changed AUC by at most {max(t['auc'] - v['auc_without_it'] for v in m.values()):.3f}, because the measures overlap. For joined speech of up to a minute from the test actors, AUC was {LONG["auc"]:.3f}, or {LONG["auc_within_actor"]:.3f} within an actor. Those longer samples are clips of one emotion joined together, not real conversation.

### 5.9 Generalization and groups

""" + outside + """

**The ranking carried over, but the cutoff did not.** Nearly all clips in the other collections scored above 50. Loudness varies more in them, which pushes scores up. Such a difference can come from a quieter room or a better microphone.

""" + table("Table 7. AUC in groups of test actors", ["Group", "Actors", "AUC"], [[k[0].upper() + k[1:], x["actors"], d3(x["auc"])] for k, x in a["subgroups_auc"].items()]) + """

These groups are small, and no test of difference was made. Natural speech, noise, other languages, and clinical groups were not tested.

### 5.10 Speed

The model file is a few kilobytes. Scoring is one sum of seven products. Time and memory in a browser were not measured.""",
f"""## 6. Discussion

### 6.1 Main findings

Seven measures ranked acted voices by arousal with an AUC of {t['auc']:.3f} in people the model had never heard. Most of that came from how much loudness varied. More flexible models gained little.

### 6.2 What the measures suggest

Activated speech has stronger bursts, higher pitch, and more high-frequency energy. This fits earlier findings (Juslin and Laukka, 2003). Fear was often quiet in these recordings, and so was often scored low.

### 6.3 Comparison with earlier work

We know of no published result with the same data, labels, and split, so we make no direct comparison. The measures resemble those of Bone et al. (2014).

### 6.4 What the model may really be learning

- **Recording conditions.** Background noise limits how much loudness can vary. The scores on other collections show that this matters.
- **Anatomy.** Women's voices are usually higher, and pitch raises the score. AUC within an actor was {OTHER['CREMA-D held-out speakers']['auc_within_speaker']:.3f}, higher than across actors, which suggests that differences between people add noise.
- **Acting.** Actors may show arousal more plainly than people do in daily life.

### 6.5 Possible uses

Comparing recordings **of the same person, on the same device, in the same room.** A score of 70 has no fixed meaning, and there are no norms. It must not be used to diagnose, screen, or measure stress.

### 6.6 Strengths

- The full model can be read, checked by hand, and repeated exactly.
- Test actors were kept apart, and three other collections were used.
- The website and the training use the same measuring code.

### 6.7 Limits

1. Arousal was inferred from the acted emotion, never rated or measured in the body.
2. All training and test speech was acted, from one main collection.
3. Scores run high on other recordings, so the cutoff of 50 cannot be trusted outside CREMA-D.
4. Fear was missed more often than found.
5. Only 19 test actors, so intervals are wide and group results are weak.
6. The measuring code has not been compared with standard programs.
7. The same test actors have been examined more than once during the project.

### 6.8 Next steps

1. Test on natural speech with rated arousal, such as MSP-Podcast.
2. Adjust each score to the person's own neutral speech.
3. Compare the measures with Praat.
4. Compare with heart rate or skin conductance.

### 6.9 Conclusion

A readable model of seven measures ranks acted speech by arousal fairly well. It can support research comparisons within a person, but the number itself does not carry over between recording conditions.""",
"## Supplementary tables\n\n" + PACKAGES + "\n\n**Supplementary Table 2. Full feature list.** See Table 3.\n\n**Supplementary Table 3. Settings tried.** Ten values of C, chosen by cross-validated AUC. 0.006 was best.\n\n**Supplementary Table 4. Sensitivity.** See Sections 5.7 to 5.9.",
closing("arousal", "antoniou barrett boersma bone cao collins eyben james juslin livingstone schuller wu zhou".split())])

