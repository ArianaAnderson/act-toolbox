# Estimating Vocal Arousal from Seven Measures of the Voice: Development and Testing

ACT Toolbox, Laboratory of Computational Neuropsychology, UCLA. Draft of December 31, 2026. **Not peer reviewed.**

One of five papers. Four describe the models ACT uses: [Whisper voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WHISPER_VOICE_EMOTION.md), [WavLM voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WAVLM_VOICE_EMOTION.md), [voice arousal](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md), and [emotion in the words](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md). The fifth tests [training on YouTube ratings](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md), which was not adopted.

## 2. Abstract

**Background.** Arousal, or how activated a person sounds, is one of the emotional signals most clearly carried by the voice. A small model built on named measures can be read and checked, unlike a large network.

**Objective.** To estimate from a short clip of English speech whether the voice sounds high in arousal, and to report which voice measures drive the answer.

**Methods.** We used CREMA-D, in which 91 actors spoke 12 sentences in set emotions. Anger, fear, and happiness counted as high arousal, and neutral and sadness as low. Seven measures of pitch, loudness, periodicity, and brightness were taken from 40-millisecond frames every 10 milliseconds and summarized for each clip. A logistic regression, not a neural network, was trained in scikit-learn on 4,881 clips from 72 actors, with its penalty chosen by cross-validation that kept actors together. It was tested on 1,285 clips from 19 other actors and on three other collections. Intervals resampled whole actors.

**Results.** The area under the curve (AUC) was 0.807 (95% interval 0.775 to 0.844). At a cutoff of 50, sensitivity was 68.3%, specificity 80.6%, and balanced accuracy 74.5%. Loudness variation mattered most. Random forests did slightly better in cross-validation (0.844 against 0.832). In other collections, AUC ranged from 0.693 to 0.908, but nearly every clip was called high, including most neutral and sad ones.

**Conclusions.** Seven measures can rank acted voices by arousal fairly well, and the whole model can be written on one line. The ranking carries over to other recordings, but the 0 to 100 score does not keep its meaning across microphones and rooms. It suits comparisons within one person on one device. It has not been tested on felt arousal, patients, or natural speech with arousal ratings.

## 3. Introduction

### 3.1 Scientific background

Emotion changes breathing, muscle tension, and the control of the vocal folds, and so can change the voice. A review of [104 studies of vocal expression and 41 of music](https://doi.org/10.1037/0033-2909.129.5.770) found that listeners recognize emotion well above chance from cues such as pitch, loudness, rate, and voice quality (Juslin and Laukka, 2003). Anger and joy tend to be loud, high, and bright, and sadness quiet, low, and dark. These are tendencies, not rules.

Three things must be kept apart: the emotion a person **shows**, the emotion a listener **hears**, and the emotion the person **feels**. The link between expression and feeling [varies between people and settings](https://doi.org/10.1177/1529100619832930) (Barrett et al., 2019, writing about faces).

### 3.2 Existing approaches

- **People.** Hearing the sound alone, people named the intended emotion in CREMA-D [40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/) (Cao et al., 2014).
- **Named measures.** Many studies compute pitch, loudness, and voice quality and give them to a classifier. [GeMAPS](https://ieeexplore.ieee.org/document/7160715/) is a standard set of such measures (Eyben et al., 2016).
- **Large speech models.** Networks trained on many hours of speech can be reused. [EMO-SUPERB](https://arxiv.org/abs/2402.13018) compared 15 of them on six data sets, and reported that 80.77% of published results in this field could not be reproduced (Wu et al., 2024).
- **Several channels.** Words, faces, and body signals can be added. ACT reports voice and words separately and does not use video.

### 3.3 Gaps

Much of the field uses acted speech and tests on the collection used for training. Accuracy usually [falls on other collections](https://doi.org/10.1109/T-AFFC.2010.8) (Schuller et al., 2010). A review of work on one popular data set found [wide differences in assumptions and testing](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) that make results hard to compare or repeat (Antoniou et al., 2023). We therefore report tests on other collections, every setting, and code that repeats the work.

Arousal has been rated [without any training data](http://ieeexplore.ieee.org/document/6823638/) from pitch, loudness, and brightness (Bone et al., 2014). That work guided our choice of measures.

### 3.4 Aims

1. Can seven named measures separate high-arousal from low-arousal acted speech in people the model has never heard?
2. How much is lost by using a simple model in place of a more flexible one?
3. Which measures matter most?
4. Does it hold up on other recordings?

We expected louder, more varied, higher, and brighter voices to score higher. No hypothesis was registered.

## 4. Methods

### 4.1 Design

One logistic regression on seven measures (Figure 1). **It is one model, not an average of several,** and uses neither Whisper nor WavLM.

![Steps from CREMA-D recordings through frames and seven voice measures to a logistic regression and a score from 0 to 100](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_pipeline.png)

**Figure 1.** From recordings to the arousal score.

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

**Table 2. Audio acquisition and preprocessing**

| Parameter | Value |
|---|---|
| Rate used | 16,000 Hz, one channel, 16-bit files |
| Loudness normalization | None, but average loudness is not a measure in this model |
| Pre-emphasis, filtering, noise reduction | None |
| Speech detection | By loudness: a frame counts as speech if louder than the background (10th percentile) plus 10 dB, with the cutoff kept 10 to 25 dB below the 95th percentile |
| Silent clips | Not scored if the 95th percentile is under -55 dB |
| Pitch errors | Frames an octave or more from the clip's median pitch are dropped |
| Least voice needed | 20 voiced frames |
| Clipping and noise screening | Not done |

### 4.5 Pieces and frames

| Unit | Length | Starts every | Overlap |
|---|---|---|---|
| Training or test clip, scored whole | 1.3 to 5.0 s | - | - |
| Piece of a Voice Sample recording | 2.5 s, to match the training clips | 2.5 s | None |
| Frame | 40 ms (640 samples) | 10 ms (160 samples) | 30 ms, 75% |

A 2.5-second clip has 247 frames. A shorter last piece of a recording is dropped. The final score is the average over the pieces.

### 4.6 Acoustic features

Pitch comes from [the autocorrelation of each speech frame](https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf) (Boersma, 1993), between 75 and 400 Hz, corrected for the window's shape and refined between samples. A frame is voiced if it matches its own repeat with a strength above 0.5.

**Table 3. The seven measures and their part in the score**

| Measure | How it is worked out | Training average | Training SD | Weight |
|---|---|---|---|---|
| Typical pitch | Median over voiced frames, in semitones above 100 Hz | 9.85 | 6.01 | 0.38 |
| Pitch variation | SD over voiced frames, in semitones | 3.29 | 1.21 | 0.19 |
| Pitch change | Average change between neighboring voiced frames, in percent | 5.54 | 4.77 | -0.09 |
| Loudness variation | SD over speech frames, in dB | 4.46 | 1.38 | 0.78 |
| Loudness change | Average change between neighboring voiced frames, in dB | 1.01 | 0.27 | 0.35 |
| Harmonics-to-noise ratio | 10 x log10(r / (1 - r)), r being how closely the frame repeats. Low in breathy or hoarse voices | 6.60 | 2.03 | 0.15 |
| Brightness | Energy at 1 to 5 kHz against 50 Hz to 1 kHz, in dB, over voiced frames | -15.27 | 4.57 | 0.30 |

Average loudness was left out because it depends on the microphone and its distance. Pauses were left out because the clips are short. **Not used:** MFCCs, jitter, shimmer, cepstral peak prominence, formants, spectral centroid, roll-off, flux, zero-crossing rate, speech rate, and the GeMAPS, eGeMAPS, and ComParE sets. The measuring code was written for this project and has not been compared with Praat or openSMILE.

### 4.7 Spectrograms and learned features

Not used as model input. A 1,024-point Fourier transform is used only to work out brightness.

### 4.8 Feature selection

The seven were chosen from earlier research, not by an automated search. All are used.

### 4.9 Model

**Model type: logistic regression, not a neural network.** It is not a CNN or a transformer, and nothing in it was pretrained. It is a linear model with two outcomes, high or low arousal, fitted to seven named measures of the voice.

**Table 4. Model and training settings**

| Setting | Value |
|---|---|
| Type | Logistic regression |
| Input | 7 measures, each minus its training average and divided by its training SD |
| Output | Score from 0 to 100 |
| Numbers in the model | 22: 7 averages, 7 SDs, 7 weights, 1 constant |
| Penalty | L2; C = 0.006, chosen from 10 values |
| Class weights | High and low given equal total weight |
| Time | Seconds, once the measures are made |

**The whole model.** With each measure standardized: z = 0.32 + 0.38 pitch + 0.19 pitch variation - 0.09 pitch change + 0.78 loudness variation + 0.35 loudness change + 0.15 harmonics-to-noise ratio + 0.30 brightness. Score = 100 / (1 + e^-z). The weights here are rounded; the exact ones are in the model file.

**Compared with:** support vector machine (radial kernel), random forest (500 trees), and gradient boosting, on the same measures and folds.

### 4.10 Training and choice of settings

**Training routine, step by step.** The measures are made by [`extract_features.mjs`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/arousal-model/extract_features.mjs), and the model is fitted by [`train_arousal.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/arousal-model/train_arousal.py).

1. **Measure.** The website's own code works out the seven measures for each clip, in Node.js.
2. **Set test actors aside.** `GroupShuffleSplit` picks 20% of actors for testing (random seed 34030). No actor is in both parts.
3. **Standardize.** `StandardScaler` subtracts each measure's training average and divides by its training SD.
4. **Choose the penalty.** `LogisticRegressionCV` tries 10 values of C, evenly spaced on a log scale from 0.0001 to 10,000, with an L2 penalty and balanced class weights. `GroupKFold` makes five folds of whole actors. The value with the best average AUC is kept.
5. **Fit.** The model is fitted again on all training clips with that value, by the L-BFGS method, for up to 2,000 rounds.
6. **Test** on the actors set aside, with 2,000 bootstrap samples of whole actors.
7. **Save.** The averages, SDs, weights, and constant are written to a small JavaScript file. The model that was tested is the one the website uses.

There are no batches, learning rate, dropout, or early stopping, because this is not a neural network.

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

The model was trained in Python 3.14.8 on an Intel Xeon processor (2 cores, 7 GB of memory), with no graphics card.

**Main software used for this model**

| Library | Version | What it did here |
|---|---|---|
| scikit-learn | 1.10.0 | The model (`StandardScaler`, `LogisticRegressionCV`), splits (`GroupShuffleSplit`, `GroupKFold`), comparison models, and scoring |
| numpy | 2.5.5 | Arrays and bootstrap intervals |
| pandas | 3.1.2 | Reading the table of measures |
| soundfile | 0.14.0 | Reading the other collections |
| Node.js | 20.20.2 | Not Python: runs the website's code that makes the seven measures |

Supplementary Table 1 lists all packages used across ACT's speech models. TensorFlow and Keras were not used.

### 4.16 Ethics

- **Approval.** Only public data were used, with no contact with the people in it. **Whether UCLA requires an Institutional Review Board determination is to be confirmed by the authors.** Consent was handled by those who made each data set; MELD and CMU-MOSEI come from broadcast or posted video.
- **Terms.** Several sources allow noncommercial use only, and MELD comes from a copyrighted show. See the [license table](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/README.md#licenses).
- **Privacy.** On the website, analysis happens on the participant's own device. Voices can identify people even without a name, so recordings are not uploaded. We publish totals only for the CMU-MOSEI videos.
- **Intended use.** Research description of a voice sample. **Not for** diagnosis, screening, lie detection, surveillance, hiring, or decisions about care or benefits.

## 5. Results

### 5.1 Sample

**Table 1. Sample characteristics**

| Measure | Training | Test |
|---|---|---|
| Actors | 72 | 19 |
| Men, women | 39, 33 | 9, 10 |
| Mean age (SD), range | 37.3 (14.0), 20 to 74 | 33.1 (9.7), 21 to 56 |
| Clips | 4,881 | 1,285 |
| Hours | 3.4 | 0.9 |
| Mean length, s | 2.5 | 2.5 |
| SD of length, s | 0.5 | 0.5 |
| Median length, s | 2.4 | 2.5 |
| Shortest, s | 1.3 | 1.4 |
| Longest, s | 5.0 | 4.5 |

### 5.2 Labels

**Clips by emotion**

| Emotion | Arousal | Training | Test |
|---|---|---|---|
| Anger | High | 1,006 | 265 |
| Fear | High | 1,005 | 265 |
| Happiness | High | 1,005 | 265 |
| Neutral | Low | 860 | 226 |
| Sadness | Low | 1,005 | 264 |

![Bars of clips for each emotion in training and test actors, nearly even](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_labels.png)

**Figure 2.** Clips by emotion.

### 5.3 How emotions sound

**Each measure by emotion, training actors: average (SD)**

| Measure | Anger | Fear | Happiness | Neutral | Sadness | Effect size, high minus low (95% interval) |
|---|---|---|---|---|---|---|
| Typical pitch (semitones above 100 Hz) | 12.8 (5.1) | 11.1 (6.0) | 11.5 (5.7) | 6.9 (5.0) | 6.7 (5.4) | +0.91 (0.82 to 1.02) |
| Pitch variation (semitones) | 3.3 (1.0) | 3.1 (1.2) | 3.5 (1.2) | 2.9 (0.9) | 3.7 (1.4) | -0.03 (-0.14 to 0.09) |
| Pitch change (%) | 4.2 (2.9) | 5.3 (4.5) | 4.8 (3.7) | 4.6 (3.2) | 8.6 (6.9) | -0.41 (-0.49 to -0.33) |
| Loudness variation (dB) | 6.0 (1.2) | 4.4 (1.3) | 4.6 (1.2) | 3.7 (0.6) | 3.5 (0.6) | +1.18 (1.10 to 1.28) |
| Loudness change (dB) | 1.2 (0.2) | 1.0 (0.3) | 1.1 (0.2) | 0.9 (0.2) | 0.8 (0.2) | +1.08 (1.01 to 1.15) |
| Harmonics-to-noise ratio (dB) | 7.1 (1.7) | 7.0 (2.3) | 6.9 (1.8) | 6.5 (1.7) | 5.5 (2.2) | +0.51 (0.43 to 0.59) |
| Brightness (dB) | -11.4 (4.3) | -16.0 (4.4) | -14.2 (3.8) | -16.4 (3.2) | -18.6 (3.3) | +0.88 (0.80 to 0.98) |

Loudness variation and loudness change separated the groups most, then pitch and brightness. **Pitch variation did not separate them.** Pitch change was larger in low arousal, mostly in sadness.

![Loudness and pitch over time for one actor saying the same sentence in anger and in sadness](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_example.png)

**Figure 3.** Loudness and pitch in one training actor saying the same sentence in anger and sadness. An example only.

### 5.4 Main results

**Table 5. Performance on 19 unseen actors, cutoff 50**

| Measure | Value |
|---|---|
| AUC (95% interval) | **0.807** (0.775 to 0.844) |
| AUC within an actor | 0.841 |
| AUPRC (share that are high: 61.9%) | 0.888 |
| Balanced accuracy (95% interval) | 74.5% (70.9 to 78.0) |
| Accuracy | 73.0% |
| Accuracy if always called high | 61.9% |
| Sensitivity | 68.3% |
| Specificity | 80.6% |
| Precision | 85.1% |
| F1, high arousal | 0.758 |
| Macro F1 | 0.726 |
| Brier score / always the average | 0.178 / 0.236 |
| Calibration error | 0.082 |

![Bars of AUC for unseen CREMA-D actors, ESD, JL Corpus, and RAVDESS, all above guessing](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_performance.png)

**Figure 4.** AUC with 95% intervals on unseen CREMA-D actors and three other collections.

**Model comparison, five-fold cross-validation in training actors**

| Model | Mean AUC | Lowest and highest fold |
|---|---|---|
| **Logistic regression, used** | 0.832 | 0.817 to 0.855 |
| Support vector machine | 0.830 | 0.816 to 0.851 |
| Random forest | 0.844 | 0.830 to 0.860 |
| Gradient boosting | 0.836 | 0.821 to 0.862 |

The random forest was 0.012 higher. We kept the simpler model because it can be read in full.

### 5.5 Each emotion

**Table 6. Test clips by emotion**

| Emotion | Label | Average score | Called high |
|---|---|---|---|
| Anger | High | 81 | 91.7% |
| Fear | High | 48 | 40.8% |
| Happiness | High | 65 | 72.5% |
| Neutral | Low | 41 | 28.8% |
| Sadness | Low | 30 | 11.4% |

![Confusion matrix of low and high arousal on unseen actors](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_confusion.png)

**Figure 5.** Low and high arousal in unseen actors, in percent of each row.

**Fear was missed more often than found:** only 40.8% of fear clips were called high. Anger was almost always found.

### 5.6 Continuous arousal

The score runs from 0 to 100, but was trained on two groups. No continuous ratings were available, so correlation with rated arousal and error size cannot be reported.

### 5.7 Which measures matter

**Importance of each measure, unseen actors**

| Measure | Fall in AUC when shuffled | AUC without it | AUC alone |
|---|---|---|---|
| Loudness variation (dB) | 0.094 | 0.784 | 0.788 |
| Typical pitch (semitones above 100 Hz) | 0.014 | 0.806 | 0.704 |
| Loudness change (dB) | 0.014 | 0.805 | 0.758 |
| Brightness (dB) | 0.009 | 0.805 | 0.727 |
| Pitch variation (semitones) | 0.006 | 0.806 | 0.491 |
| Harmonics-to-noise ratio (dB) | 0.002 | 0.805 | 0.598 |
| Pitch change (%) | 0.000 | 0.807 | 0.555 |

![Bars of the fall in AUC when each measure is shuffled. Loudness variation is far ahead](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/arousal_importance.png)

**Figure 6.** Fall in AUC when each measure is shuffled.

Loudness variation alone reached 0.788, close to the whole model's 0.807.

### 5.8 Sensitivity

Leaving out any one measure changed AUC by at most 0.023, because the measures overlap. For joined speech of up to a minute from the test actors, AUC was 0.877, or 0.939 within an actor. Those longer samples are clips of one emotion joined together, not real conversation.

### 5.9 Generalization and groups

**CREMA-D test actors beside three other collections**

| Test set | Clips | Speakers | AUC (95% interval) | AUC within a speaker | Low-arousal clips called high: neutral, sad |
|---|---|---|---|---|---|
| CREMA-D held-out speakers | 1,285 | 19 | 0.807 (0.776 to 0.843) | 0.841 | 28.8%, 11.4% |
| ESD | 1,715 | 10 | 0.770 (0.725 to 0.824) | 0.816 | 100.0%, 98.2% |
| JL Corpus | 960 | 4 | 0.908 (0.834 to 0.969) | 0.922 | 84.2%, 84.2% |
| RAVDESS | 861 | 24 | 0.693 (0.666 to 0.724) | 0.738 | 96.9%, 98.4% |

**The ranking carried over, but the cutoff did not.** Nearly all clips in the other collections scored above 50. Loudness varies more in them, which pushes scores up. Such a difference can come from a quieter room or a better microphone.

**Table 7. AUC in groups of test actors**

| Group | Actors | AUC |
|---|---|---|
| Women | 10 | 0.839 |
| Men | 9 | 0.798 |
| Under 40 | 14 | 0.822 |
| 40 and over | 5 | 0.802 |
| Caucasian | 9 | 0.788 |
| All others | 10 | 0.823 |

These groups are small, and no test of difference was made. Natural speech, noise, other languages, and clinical groups were not tested.

### 5.10 Speed

The model file is a few kilobytes. Scoring is one sum of seven products. Time and memory in a browser were not measured.

## 6. Discussion

### 6.1 Main findings

Seven measures ranked acted voices by arousal with an AUC of 0.807 in people the model had never heard. Most of that came from how much loudness varied. More flexible models gained little.

### 6.2 What the measures suggest

Activated speech has stronger bursts, higher pitch, and more high-frequency energy. This fits earlier findings (Juslin and Laukka, 2003). Fear was often quiet in these recordings, and so was often scored low.

### 6.3 Comparison with earlier work

We know of no published result with the same data, labels, and split, so we make no direct comparison. The measures resemble those of Bone et al. (2014).

### 6.4 What the model may really be learning

- **Recording conditions.** Background noise limits how much loudness can vary. The scores on other collections show that this matters.
- **Anatomy.** Women's voices are usually higher, and pitch raises the score. AUC within an actor was 0.841, higher than across actors, which suggests that differences between people add noise.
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

A readable model of seven measures ranks acted speech by arousal fairly well. It can support research comparisons within a person, but the number itself does not carry over between recording conditions.

## Supplementary tables

**Supplementary Table 1. Software used across ACT's speech models.** Section 4.15 says which this paper used.

| Package | Version | Used for |
|---|---|---|
| Python | 3.14.8 | Everything except the arousal measures |
| Node.js | 20.20.2 | Arousal measures, with the website's own code |
| torch | 2.16.0+cpu | Neural networks and training loops |
| transformers | 5.27.1 | Starting models, preparing their input, learning-rate schedule |
| tokenizers | 0.23.3 | Word pieces |
| scikit-learn | 1.10.0 | Logistic regression, comparison models, scoring |
| numpy | 2.5.5 | Arithmetic |
| scipy | 1.18.1 | Resampling, correlations |
| pandas | 3.1.2 | Tables |
| pyarrow | 27.0.0 | Reading data files |
| soundfile | 0.14.0 | Reading and writing sound |
| audb | 1.15.0 | CMU-MOSEI |
| onnx, onnxruntime | 1.24.0, 1.32.0 | Packaging and running the small versions |
| safetensors, huggingface_hub, requests | 0.8.0, 2.8.0, 2.34.2 | Saving and downloading |
| matplotlib | 3.11.2 | Figures |

Not used: librosa, openSMILE, Praat, webrtcvad, noisereduce, audiomentations, imbalanced-learn, XGBoost, torchaudio, Optuna, SHAP, statsmodels, seaborn.

**Computer:** a temporary cloud computer with Ubuntu 26.04.1, an Intel Xeon processor at 2.90 GHz (2 cores), and 7 GB of memory. **No graphics card, so no CUDA.** Random seed 0 unless stated.

**Supplementary Table 2. Full feature list.** See Table 3.

**Supplementary Table 3. Settings tried.** Ten values of C, chosen by cross-validated AUC. 0.006 was best.

**Supplementary Table 4. Sensitivity.** See Sections 5.7 to 5.9.

## Getting the exact model, and retraining it

**To have exactly this model, download it.** This checks each file's SHA-256 fingerprint. We ran it on December 31, 2026, and all 28 files were exact. No password is needed.

```bash
git clone https://github.com/ArianaAnderson/act-toolbox
cd act-toolbox/reproduce
python3 get_models.py ../../act-models --checkpoints
```

**To retrain it from public data:**

```bash
pip install -r requirements.txt
sh retrain.sh ../../act-work data arousal check
```

The [`reproduce/`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/README.md) folder is separate from the website and explains every stage. Results are written to a new folder, so the published models are not changed.

**What we checked.** Measuring was not needed again: training on the saved measures gave a **file identical to the one on the website**. Retraining on another processor or another version of PyTorch may give a slightly different model, because the order of rounding changes. The commands above that download the data have not been run from start to finish on an empty computer.

Access needs the lab's permission for use beyond reading: see [the terms](https://github.com/ArianaAnderson/act-toolbox/blob/main/LICENSE.md).

## Where everything is

It was trained in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Measure the clips | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `node extract_features.mjs /home/user/workspace/crema/wav /home/user/workspace/crema/features.csv` | `crema/features.csv` |
| Train and test | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `python3 train_arousal.py /home/user/workspace/crema/features.csv /home/user/workspace/crema/demo.csv` | `act/assets/arousal-model.js, act/voice-sample/arousal-model/results.json` |
| Test on other speech | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `python3 check_other_speech.py /home/user/workspace/affect/testclips_path.csv` | `act/voice-sample/arousal-model/other_speech.json` |

(*) The folder of these scripts. The `pwd` from which they were first run was not recorded. Repeating them from this folder gives the identical model.

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/crema/wav` | CREMA-D, 7,442 WAV files, 16,000 Hz | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) |
| `/home/user/workspace/crema/demo.csv` | CREMA-D actor age, sex, race, ethnicity | Same |
| `/home/user/workspace/crema/features.csv` | Voice measures of each CREMA-D clip | Remade by `extract_features.mjs` |
| `/home/user/workspace/affect/jl, /home/user/workspace/affect/esd, /home/user/workspace/affect/ravdess` | Acted speech for choices and tests | Links in Section 4.2 |
| `/home/user/workspace/affect/testclips_path.csv` | List of acted development and test clips | [`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| The whole model, 22 numbers | `/home/user/workspace/act/assets/arousal-model.js` | [arousal-model.js](https://github.com/ArianaAnderson/act-toolbox/blob/main/assets/arousal-model.js) |

The repository was at `/home/user/workspace/act`, a copy of [ArianaAnderson/act-toolbox](https://github.com/ArianaAnderson/act-toolbox). The paths of all models are together in [`reproduce/PATHS.md`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/PATHS.md).

## Reporting guidelines

This paper follows the headings of the outline supplied by Dr. Anderson, and draws on [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) (Collins et al., 2024) and on advice for speech emotion work by [Antoniou et al. (2023)](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) and [Wu et al. (2024)](https://arxiv.org/abs/2402.13018). A full TRIPOD+AI checklist has not been completed. This is not a clinical prediction model. The [MSP-Podcast corpus](https://lab-msp.com/MSP/MSP-Podcast.html), a large set of natural speech, needs an agreement with its owners and was not available to us directly.

## Funding, authorship, and interests

ACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Authors: to be determined.** Contributions and competing interests: to be completed. Written with AI assistance (Perplexity). Draft, not peer reviewed.

## References

1. Antoniou N, Katsamanis A, Giannakopoulos T, Narayanan S. Designing and evaluating speech emotion recognition systems: a reality check case study with IEMOCAP. ICASSP 2023. <https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf>
2. Barrett LF, Adolphs R, Marsella S, Martinez AM, Pollak SD. Emotional expressions reconsidered. Psychological Science in the Public Interest. 2019;20(1):1-68. <https://doi.org/10.1177/1529100619832930>
3. Boersma P. Accurate short-term analysis of the fundamental frequency and the harmonics-to-noise ratio of a sampled sound. Proceedings of the Institute of Phonetic Sciences. 1993;17:97-110. <https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf>
4. Bone D, Lee CC, Narayanan S. Robust unsupervised arousal rating. IEEE Transactions on Affective Computing. 2014;5(2):201-213. <https://doi.org/10.1109/TAFFC.2014.2326393>
5. Cao H, Cooper DG, Keutmann MK, Gur RC, Nenkova A, Verma R. CREMA-D: Crowd-sourced Emotional Multimodal Actors Dataset. IEEE Transactions on Affective Computing. 2014;5(4):377-390. <https://doi.org/10.1109/TAFFC.2014.2336244>
6. Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>
7. Eyben F, and others. The Geneva Minimalistic Acoustic Parameter Set (GeMAPS) for voice research and affective computing. IEEE Transactions on Affective Computing. 2016. <https://ieeexplore.ieee.org/document/7160715/>
8. James J, Tian L, Watson CI. An open source emotional speech corpus for human robot interaction applications. Interspeech 2018. 2018:2768-2772. <https://doi.org/10.21437/Interspeech.2018-1349>
9. Juslin PN, Laukka P. Communication of emotions in vocal expression and music performance: different channels, same code? Psychological Bulletin. 2003;129(5):770-814. <https://doi.org/10.1037/0033-2909.129.5.770>
10. Livingstone SR, Russo FA. The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS). PLOS ONE. 2018;13(5):e0196391. <https://doi.org/10.1371/journal.pone.0196391>
11. Schuller B, Vlasenko B, Eyben F, and others. Cross-corpus acoustic emotion recognition: variances and strategies. IEEE Transactions on Affective Computing. 2010;1(2):119-131. <https://doi.org/10.1109/T-AFFC.2010.8>
12. Wu H, Chou HC, Chang KW, and others. EMO-SUPERB: an in-depth look at speech emotion recognition. 2024. <https://arxiv.org/abs/2402.13018>
13. Zhou K, Sisman B, Liu R, Li H. Emotional voice conversion: theory, databases and ESD. Speech Communication. 2022;137:1-18. <https://arxiv.org/abs/2105.14762>
