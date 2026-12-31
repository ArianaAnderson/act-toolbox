"""Text of the two voice emotion papers. See build_papers.py."""
from build_papers import *


def measures(model):
    """Supplementary Table 2 for a voice model: links with named measures."""
    t = N["voice"]["share_and_voice_measure_spearman"][model]
    names = {**MEASURES, "voice_loudness_db": "Average loudness (dB)"}
    return t, names


def discussion(model, own):
    """Discussion parts that are true of both voice models."""
    return f"""### 6.2 What the voice measures suggest

Louder, brighter, higher, and more varied voices received more anger and happiness. Quiet and dark ones received more sadness. This fits the general finding that activated emotions raise loudness and pitch (Juslin and Laukka, 2003). Fear, disgust, and neutral had weak links with every measure, so the model must use something else for them, or guess. **These are associations with the model's answers, not causes of emotion.** Loudness also depends on the microphone and its distance.

### 6.3 Comparison with earlier work

A WavLM model tuned on podcasts reported a [macro F1 of 0.31](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) for eight emotions in natural speech. Ours was {N['voice']['accuracy'][model]['mosei']['macro_f1']:.2f} for six in CMU-MOSEI. The data, emotions, and speakers differ, so this shows only that natural speech is hard for both.

### 6.4 What the model may really be learning

- **Portrayal.** Accuracy on acted CREMA-D ({pc(N['voice']['accuracy'][model]['crema']['balanced_accuracy'])}) was more than twice that on natural CMU-MOSEI ({pc(N['voice']['accuracy'][model]['mosei']['balanced_accuracy'])}). It is much better at acting than at everyday emotion.
- **Speaker identity.** The CREMA-D test actors were unseen, so this does not explain that result. It could help on CMU-MOSEI, where one person may appear in several videos.
- **Recording conditions.** Each training set has its own rooms and its own mix of emotions. We drew emotions evenly within each set, but did not test whether the model can tell the sets apart.
- **Words.** The model hears speech, so it could respond to words. CREMA-D, RAVDESS, and JL Corpus use the same sentences for each emotion, so words cannot help there. In CMU-MOSEI they could. We did not test this.

### 6.5 Possible uses

Research on how a voice sample sounds, beside other measures, once checked in the people being studied. **It must not be used to diagnose or screen.** No one with PTSD and no ACT participant has been tested.

### 6.6 Strengths

- Seven test sets, from other collections, with whole speakers or videos kept apart where the source allows.
- Natural speech in training and testing.
- Plan and rule published before training; new tests scored once; the failure to meet the rule is reported.
- Code, exact versions, fingerprints, and model files are public.

### 6.7 Limits

1. Labels are portrayed or perceived emotion, not felt emotion.
2. {own}
3. The model did not meet the published rule. **The lab chose to use it after seeing the results.** The lab prefers models that do better on natural speech, and the retrained models did.
4. Four of the seven test sets were seen during development or used to make choices. Only CMU-MOSEI, Emo-Emilia, and VocalAffectBench were fully new. ESD had been scored for the first version.
5. CMU-MOSEI is in both training and testing, by different videos but perhaps some of the same people.
6. Several sets have few speakers. The JL Corpus has 4, so its group differences say little.
7. Women's emotions were named more accurately than men's in several sets.
8. English only. Accents were not studied. Race could be compared only in CREMA-D, with 19 people.
9. One training run. Results from another random seed would differ by an unknown amount.
10. Natural fear is rare: 200 training clips and 44 test clips in CMU-MOSEI.
11. Most measures were worked out after the planned test, with no correction for their number.
12. The model gives one answer for each piece and does not follow change over time.

### 6.8 Next steps

1. Collect ACT recordings, with consent and approval, and compare the model with trained human raters.
2. Ask for the MSP-Podcast corpus, which has far more natural speech.
3. Repeat training with several seeds, and test noise and different microphones.
4. Test an adjustment that makes accuracy more even between men and women."""


def intro_end():
    """Aims, in the same place in both papers."""
    return "### 3.4 Aims\n\n" + VOICE_AIMS


def build_whisper():
    """The Whisper paper."""
    m, a, s = "whisper", N["voice"]["accuracy"]["whisper"], N["speed"]["whisper"]
    t, names = measures(m)
    write("WHISPER_VOICE_EMOTION.md", "Naming Emotion in the Voice with a Fine-Tuned Whisper Model: Development and Testing", [
f"""## 2. Abstract

**Background.** Emotion can be heard in the voice, but most models learn from actors and are weaker on everyday speech. ACT needs a model small enough to run in a browser, so that recordings stay on the participant's device.

**Objective.** To name one of six portrayed or perceived emotions (anger, disgust, fear, happiness, neutral, sadness) from up to 8 seconds of English speech.

**Methods.** We used 15,471 public clips (18.6 hours): acted speech (CREMA-D), television dialogue (MELD), natural video speech (CMU-MOSEI), and improvised speech (EARS). Sound at 16,000 samples a second became an 80-band spectrogram, with 25-millisecond windows every 10 milliseconds. The first eight encoder layers of Whisper small.en, a transformer (not a CNN), turned it into features. Layers 5 to 8 and five linear classifiers were trained in PyTorch. Testing used 7,165 clips from seven sets. Three sets were new and scored once. Intervals resampled whole speakers or videos.

**Results.** Balanced accuracy was {pc(a['mosei']['balanced_accuracy'])} on natural speech ({span(a['mosei']['balanced_accuracy_95'])}; guessing 16.7%), {pc(a['emilia']['balanced_accuracy'])} on real-world recordings, {pc(a['bench']['balanced_accuracy'])} on longer performed clips, and {pc(a['crema']['balanced_accuracy'])} on 19 unseen actors. The best conventional model reached 45.6% on those actors, though it learned from CREMA-D alone. On natural speech, plain accuracy ({pc(a['mosei']['accuracy'])}) was below always answering happiness ({pc(a['mosei']['always_commonest']['accuracy'])}). Compared with its first version, the model gained 9.9 points on natural speech and lost 2.3 on real-world recordings. That loss broke one of three rules published in advance, and the lab chose to use the model anyway.

**Conclusions.** The model beats guessing on every set but is right only about one time in three on natural speech. It suits exploratory research on groups, not judgments about a person. It has not been tested in patients or against felt emotion.""",
"## 3. Introduction\n\n" + INTRO_VOICE + "\n\n" + intro_end(),
"""## 4. Methods

### 4.1 Design

The model was built from public recordings, with settings chosen on a development set and results taken from separate test sets (Figure 1). It is used alone on phones. On computers its shares are combined with those of the WavLM model.

""" + figure("whisper_pipeline", 1, "Eight steps from public recordings through the spectrogram, Whisper layers, and classifiers to six shares and tests", "From recordings to six shares."),
"### 4.2 Data sources and people\n\n" + DATA_VOICE,
"### 4.3 Emotion labels\n\n" + VOICE_LABEL_METHOD,
"### 4.4 Preparing the sound\n\n" + VOICE_AUDIO + """

Noise removal and loudness normalization were left out on purpose, because both can remove signs of emotion. The cost is that microphone and room differences remain.

### 4.5 Pieces and frames

| Unit | Length | Starts every | Overlap |
|---|---|---|---|
| Recording (Voice Sample) | About 60 s | - | - |
| Piece given to the model | Up to 8 s; in training, a random stretch of up to 5 s | 8 s | None |
| Frame | 25 ms (400 samples) | 10 ms (160 samples) | 15 ms, 60% |
| Step inside Whisper | About 20 ms | 20 ms | - |

Window: Hann. Fourier transform: 400 points, so 201 frequencies. Frames are centered, with the edges filled by mirroring. An 8-second piece gives 800 frames, and then 400 steps inside Whisper. Whisper usually pads sound to 30 seconds. That padding was removed.

### 4.6 Acoustic features

This model is given **no named measures**. Eight were worked out only to interpret it (Section 4.14). """ + ACOUSTIC_NOT_USED + """

### 4.7 Spectrogram and learned features

""" + table("Table 3. From sound to features, for a 2.5-second clip", ["Step", "What is done", "Size of the result"], [
    ["1. Sound", "One channel, 16,000 samples a second", "40,000"], ["2. Frames", "400 samples every 160, Hann window", "250 x 400"], ["3. Frequencies", "Fourier transform; power at each frequency, 0 to 8,000 Hz", "250 x 201"],
    ["4. Mel bands", "80 bands, narrow at low pitch and wide at high pitch", "250 x 80"], ["5. Scale", "Logarithm (base 10, floor 1e-10). Values more than 8 below the highest are raised to that limit. Then (x + 4) / 4", "250 x 80"],
    ["6. Two convolutions", "Kernel 3; strides 1 and 2; GELU; position values added", "125 x 768"], ["7. Layers 1 to 4", "Whisper's own, unchanged", "125 x 768"], ["8. Layers 5 to 8", "Trained further here", "125 x 768"],
    ["9. Average over time", "After layers 4, 5, 6, 7, and 8", "**5 x 768 features**"]]) + """

**Starting model:** [openai/whisper-small.en](https://huggingface.co/openai/whisper-small.en), version `e8727524f962ee844a7319d92be39ac1bd25655a`, Apache 2.0. Whisper learned from [680,000 hours of internet audio](http://proceedings.mlr.press/v202/radford23a/radford23a.pdf) (Radford et al., 2022). The 768 features have no names: we cannot say that one is pitch.

### 4.8 Feature selection

None. All 3,840 features (5 x 768) are used. No principal component or factor analysis was done. Overfitting was limited by dropout, weight decay, and early layers held fixed.

### 4.9 Model

@@MODEL_TYPE@@

""" + table("Table 4. Model and training settings", ["Setting", "Value"], [
    ["Input", "80 mel bands x up to 800 frames"], ["Layers", "2 convolutions and 8 of 12 encoder layers; width 768; 12 attention heads; feed-forward width 3,072; GELU"], ["Pooling", "Average over time, after layers 4 to 8"],
    ["Classifiers", "5, each: scaling to the training average and SD, dropout 0.2, one linear step to 6 emotions"], ["Output", "Log shares of the 5 classifiers averaged, then a softmax"], ["Trained numbers", f"{s['trained_numbers']['layers']:,} in layers 5 to 8 and {s['trained_numbers']['classifiers']:,} in the classifiers"],
    ["Numbers in all", f"About {s['stored_numbers'] / 1e6:.0f} million"], ["Starting values", "Our first version, itself started from Whisper (below)"], ["Optimizer", "AdamW, weight decay 0.05"], ["Learning rate", "0.00002 for layers, 0.0001 for classifiers"],
    ["Schedule", "100-step warm-up, then a straight fall to 2%"], ["Batch size and steps", "16 clips x 3,000 steps = 48,000 draws"], ["Loss", "Cross-entropy, label smoothing 0.1, averaged over the 5 classifiers"], ["CMU-MOSEI targets", "Half the top emotion, half shared by ratings"],
    ["Gradient limit", "1.0"], ["Early stopping", "None. The version at 3,000 steps was used"], ["Random seed and runs", "0; one run"], ["Time", "213 minutes on 2 processor cores"]]) + """

**Conventional models, for comparison.** Logistic regression (C 1), support vector machine (radial kernel), random forest, and gradient boosting were trained on seven or eight named voice measures from CREMA-D. Exact settings are in [`paper_numbers.py`](""" + REPO + """docs/papers/paper_numbers.py). They had less data than our model, so this is not an even contest. CNNs from scratch, LSTMs, and wav2vec 2.0 were not trained.

### 4.10 Training and choice of settings

@@ROUTINE@@

**First version.** Three passes over 8,441 CREMA-D and MELD clips (1,584 steps, about 45 minutes). Its classifiers began from logistic regressions fitted to unchanged Whisper.

**Retrained version, described here.** It continued from the first version with natural and improvised speech added. The choices made on the development set were few, not an automated search (Supplementary Table 3). No missing features occur. Training did not stop by a convergence rule; the average development score rose from 50.3% to 56.0%.

### 4.11 Changes to the sound, and uneven emotions

| Change, in training only | Setting |
|---|---|
| Random stretch | Up to 5 s, every clip |
| Loudness | A random change from -8 to +4 dB, every clip |
| Blanking | One stretch of up to 15% of the clip set to zero after layer 4 |
| Noise, echo, pitch shift, speed change | Not used; the last two can change how emotion sounds |

Clips were drawn by data set (CREMA-D 25%, MELD 25%, CMU-MOSEI 35%, EARS 15%) and then evenly by emotion. No clip was drawn at more than 6 times the average rate.

### 4.12 Training, development, and test data

""" + VOICE_SPLIT + "\n\n### 4.13 Measures and statistics\n\n" + VOICE_STATS + """

### 4.14 Interpreting the model

We correlated (Spearman) each emotion's share with eight named voice measures on the CREMA-D test actors. SHAP values, saliency maps, and integrated gradients were not used. Importance in the model is not evidence of cause.

### 4.15 Software and computer

@@LIBRARIES@@

### 4.16 Ethics

""" + ETHICS,
"## 5. Results\n\n### 5.1 Sample\n\n" + voice_sample() + """

CREMA-D training actors: mean age 37.3 (SD 14.0, range 20 to 74), 39 men and 33 women. Test actors: 33.1 (SD 9.7, range 21 to 56), 9 men and 10 women.

### 5.2 Labels

""" + voice_labels() + "\n\n" + figure("voice_labels", 2, "Bars of training clips for each emotion by data set. Happiness has the most and fear the fewest", "Training clips by emotion. Fear is scarce, above all in natural speech.") + """

### 5.3 How emotions sound

""" + figure("voice_example", 3, "Waves and spectrograms of one actor saying the same sentence in anger and in sadness", "One CREMA-D training actor saying the same sentence in anger and sadness. Top: the wave. Bottom: the 80-band spectrogram given to Whisper. Shown as an example only.") + """

Averages and effect sizes for each voice measure are in the [arousal paper](""" + REPO + """docs/papers/VOICE_AROUSAL.md).

### 5.4 Main results

""" + voice_main(m, "phone", "Whisper model") + "\n\n" + figure("whisper_performance", 4, "Bars of balanced accuracy on seven test sets, all above guessing, lowest on CMU-MOSEI", "Balanced accuracy with 95% intervals. Dotted lines mark guessing.") + f"""

All sets were above chance (permutation p = 0.001, the smallest possible with 1,000 shuffles). **On CMU-MOSEI, plain accuracy ({pc(a['mosei']['accuracy'])}) was below always answering happiness ({pc(a['mosei']['always_commonest']['accuracy'])}).**

""" + voice_compare(m) + """

The conventional models used only CREMA-D and could not measure 1 of the 1,551 clips.

### 5.5 Each emotion

""" + by_emotion(a, SIX, {k: SETS[k] for k in ("mosei", "crema")}) + "\n\n" + figure("whisper_confusion", 5, "Two confusion matrices. Acted emotions fall mostly on the diagonal; natural ones are spread out", "What each labeled emotion was called, in percent of its row.") + """

In natural speech, happiness was found most often (50.9%) and anger least (9.3%). Anger was usually called sadness, happiness, or neutral. In acted speech, neutral was found most often and fear was often called sadness.

### 5.6 Continuous emotion

Not applicable. The model names categories. ACT's arousal score comes from another model.

### 5.7 Interpretation

""" + figure("whisper_measures", 6, "Grid of correlations between eight voice measures and six emotion shares. Loudness rises with anger and falls with sadness", "Correlation of each emotion's share with named voice measures, CREMA-D test actors.") + f"""

The strongest links were with average loudness: {t['voice_loudness_db']['ANG']:+.2f} for anger and {t['voice_loudness_db']['SAD']:+.2f} for sadness.

### 5.8 Sensitivity

""" + voice_change("phone") + """

| Rule published before training | Result on phones, where this model is used alone |
|---|---|
| 1. Average gain on CMU-MOSEI and Emo-Emilia is above 0 | **Met:** +3.8 points (1.2 to 6.4) |
| 2. Neither falls by more than 2 points | **Not met:** Emo-Emilia fell 2.3 |
| 3. The four acted sets fall by 3 points or less on average | **Met:** they fell 2.0 |

""" + voice_length(m) + """

There was no steady change with clip length. Removing augmentation, one data set, or the soft labels was not tested.

### 5.9 Generalization and groups

""" + voice_groups(m) + """

Women were ahead in every set, clearly so in three. Age and race differences in CREMA-D were small and uncertain. Other groups, other languages, background noise, devices, and clinical groups were not tested.

### 5.10 Speed

""" + f"""| Measure | Value |
|---|---|
| Size of the 8-bit version | {s['megabytes']} MB |
| Time to load, on the training computer | {s['load_seconds']} s |
| Time for an 8-second piece | {s['seconds_for_one_piece_median']} s (about {s['seconds_for_one_piece_median'] / 8:.3f} of real time) |
| Memory in use; time in a phone browser | Not measured |""",
f"""## 6. Discussion

### 6.1 Main findings

The model beat guessing on all seven sets. It was right {pc(a['crema']['balanced_accuracy'])} of the time on unseen actors and {pc(a['mosei']['balanced_accuracy'])} on natural speech. Happiness was easiest to find in natural speech, anger hardest. It did better than conventional models on the same actors, with more training data. Adding the WavLM model changed natural speech by {(N['voice']['accuracy']['together']['mosei']['balanced_accuracy'] - a['mosei']['balanced_accuracy']) * 100:+.1f} points.

""" + discussion(m, "On natural speech it is wrong about two times in three, and its plain accuracy is below always answering happiness."),
f"""### 6.9 Conclusion

A trimmed and retrained Whisper model can name portrayed emotion fairly well in acted English speech and poorly, though above chance, in natural speech. It runs on a phone and keeps the voice private. It should be used only for exploratory research until tested against human raters in the people ACT is meant for.""",
"## Supplementary tables\n\n" + PACKAGES + "\n\n**Supplementary Table 2. Full feature list**\n\n| Feature | Number | Named? |\n|---|---|---|\n| Average of layer 4 | 768 | No |\n| Average of layer 5 | 768 | No |\n| Average of layer 6 | 768 | No |\n| Average of layer 7 | 768 | No |\n| Average of layer 8 | 768 | No |\n\n" + table("Supplementary Table 3. Settings tried", ["Setting", "Values tried", "Chosen", "Judged on"], [
    ["Layers used for the average", "Each of 12 separately, on unchanged Whisper", "4 to 8", "Development fold of CREMA-D, MELD, RAVDESS"], ["Layers trained", "None; 5 to 8", "5 to 8", "Same: average 0.54 to 0.57"],
    ["Share of the retrained version in a blend with the first", "0, 0.5, 0.75, 1", "1", "Average development score 0.503, 0.531, 0.550, 0.560"], ["Training length", "Scored at 1,000, 2,000, and 3,000 steps", "3,000, as planned", "Average development score"]]) + f"\n\nEarlier working scripts, including those not listed, are kept in [`experiments/`]({REPO}voice-sample/affect-training/experiments/README.md).\n\n" + layers_table(m),
closing(m, "antoniou barrett cao collins eyben guo james juslin livingstone poria radford richter schuller wu zadeh zhao zhou".split())])


def build_wavlm():
    """The WavLM paper."""
    m, a, s = "wavlm", N["voice"]["accuracy"]["wavlm"], N["speed"]["wavlm"]
    both = N["voice"]["accuracy"]["together"]
    t, names = measures(m)
    write("WAVLM_VOICE_EMOTION.md", "Naming Emotion in the Voice with Podcast-Tuned WavLM Features: Development and Testing", [
f"""## 2. Abstract

**Background.** Large speech models hold information about emotion in their inner layers. If fixed layers are enough, a useful model can be built by training only a small classifier.

**Objective.** To name one of six portrayed or perceived emotions (anger, disgust, fear, happiness, neutral, sadness) from English speech, and to test whether this adds to ACT's Whisper model on computers.

**Methods.** We used the first 10 of 24 layers of a public WavLM Large transformer (not a CNN), tuned by others on emotional podcast speech and unchanged here. For each clip, 1,024 values were averaged over time after layers 7 and 10. Two logistic regressions, 12,300 numbers in all, were fitted in PyTorch to 15,471 public clips (18.6 hours) of acted, television, natural, and improvised speech. Strength and data mix were chosen among seven settings on a development set. Testing used 7,165 clips from seven sets, three of them new and scored once. Intervals resampled whole speakers or videos.

**Results.** Alone, balanced accuracy was {pc(a['mosei']['balanced_accuracy'])} on natural speech ({span(a['mosei']['balanced_accuracy_95'])}; guessing 16.7%), {pc(a['emilia']['balanced_accuracy'])} on real-world recordings, {pc(a['bench']['balanced_accuracy'])} on longer performed clips, and {pc(a['crema']['balanced_accuracy'])} on 19 unseen actors. Joined with the Whisper model, these were {pc(both['mosei']['balanced_accuracy'])}, {pc(both['emilia']['balanced_accuracy'])}, {pc(both['bench']['balanced_accuracy'])}, and {pc(both['crema']['balanced_accuracy'])}. The retrained pair gained 10.6 points on natural speech over the first pair but lost 3.9 on average on acted speech, more than the 3 allowed by a rule published in advance. The lab chose to use it anyway.

**Conclusions.** Fixed podcast-tuned features with a very small classifier do about as well as a fine-tuned Whisper model, and the two together do slightly better on most sets. On natural speech the answer is right about one time in three. The model is for exploratory research, not for diagnosis or decisions about a person, and has not been tested in patients.""",
"## 3. Introduction\n\n" + INTRO_VOICE + "\n\n" + intro_end() + "\n\nWe also asked whether adding this model to the Whisper model improves accuracy enough to justify a larger download on computers.",
"""## 4. Methods

### 4.1 Design

The layers of a public model were kept as they were, and only the last step was trained (Figure 1). **ACT never uses this model alone.** On computers its shares are combined with those of the [Whisper model](""" + REPO + """docs/papers/WHISPER_VOICE_EMOTION.md). Phones do not download it.

""" + figure("wavlm_pipeline", 1, "Eight steps from public recordings through learned filters, WavLM layers, and two logistic regressions to six shares and tests", "From recordings to six shares."),
"### 4.2 Data sources and people\n\n" + DATA_VOICE + """

#### What the starting model had learned from

- **WavLM Large** ([paper](https://arxiv.org/html/2110.13900v5)): 94,000 hours of unlabeled speech.
- **Tuning by others** ([model page](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical)): the MSP-Podcast corpus of natural podcast speech, in eight emotions. The [challenge it was built for](https://www.isca-archive.org/odyssey_2024/lafore24_odyssey.pdf) had 68,119 training turns of 5.8 seconds on average, each rated by at least five people. We did not have these recordings.""",
"### 4.3 Emotion labels\n\n" + VOICE_LABEL_METHOD,
"### 4.4 Preparing the sound\n\n" + VOICE_AUDIO + """

One fixed scaling was applied to every clip: (x + 0.0000828) / 0.0849, the values supplied with the starting model. Louder clips stay louder.

### 4.5 Pieces and frames

| Unit | Length | Starts every | Overlap |
|---|---|---|---|
| Recording (Voice Sample) | About 60 s | - | - |
| Piece given to the model | Up to 8 s | 8 s | None |
| Learned filter | 25 ms (400 samples) | 20 ms (320 samples) | 5 ms, 20% |

In training, older clips were read up to 15 seconds and new ones in pieces of up to 8. There is no Fourier transform and no window function, because the filters work on the wave. An 8-second piece gives 399 steps. A last incomplete step is dropped.

### 4.6 Acoustic features

This model is given **no named measures**. Eight were worked out only to interpret it (Section 4.14). """ + ACOUSTIC_NOT_USED + """

### 4.7 Learned features

""" + table("Table 3. From sound to features, for a 2.5-second clip", ["Step", "What is done", "Size of the result"], [
    ["1. Sound", "One channel, 16,000 samples a second", "40,000"], ["2. Fixed scaling", "(x + 0.0000828) / 0.0849", "40,000"], ["3. Seven convolutions", "Learned filters; kernels 10, 3, 3, 3, 3, 2, 2; strides 5, 2, 2, 2, 2, 2, 2", "124 x 512"],
    ["4. Widening", "One linear step", "124 x 1,024"], ["5. Layers 1 to 10", "WavLM's own, unchanged", "124 x 1,024"], ["6. Average over time", "After layers 7 and 10", "**2 x 1,024 features**"]]) + """

**Spectrogram:** not used. **Starting model:** [3loi/SER-Odyssey-Baseline-WavLM-Categorical](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical), version `50632bbc8b89cbaa45077f1404601d9776cfe387`, MIT license. The 1,024 features have no names.

### 4.8 Feature selection

Layers 7 and 10 were chosen during development of the first version. Within them, all 2,048 features are used. No principal component or factor analysis was done.

### 4.9 Model

@@MODEL_TYPE@@

""" + table("Table 4. Model and training settings", ["Setting", "Value"], [
    ["Input", "The sound wave, up to 8 s"], ["Fixed layers", "7 convolutions and 10 of 24 transformer layers; width 1,024"], ["Classifiers", "2 multinomial logistic regressions, one for each layer"], ["Scaling", "Each feature: minus the training average, divided by the training SD"],
    ["Trained numbers", "12,300"], ["Numbers in all", f"About {s['stored_numbers'] / 1e6:.0f} million"], ["Fitting", "L-BFGS, up to 250 rounds"], ["Restraint (L2 penalty)", "0.3 on the scale used in `choose_second.py`; the first version used C = 0.0003"],
    ["Loss", "Weighted cross-entropy"], ["Data shares", "CREMA-D 25%, MELD 25%, CMU-MOSEI 35%, EARS 15%, even by emotion within each"], ["CMU-MOSEI targets", "Half the top emotion, half shared by ratings"], ["Dropout, batches, learning rate, early stopping", "Not applicable"], ["Runs", "One; fitting is not random"],
    ["Time", "About 2.7 hours to measure the clips, then minutes to fit, on 2 processor cores"]]) + """

**Joining with the Whisper model.** For each emotion, the two shares are multiplied and the square root is taken. The six results are scaled to add to 1. An emotion therefore needs support from both.

**Conventional models, for comparison.** Logistic regression, support vector machine, random forest, and gradient boosting on seven or eight named measures from CREMA-D. Settings are in [`paper_numbers.py`](""" + REPO + """docs/papers/paper_numbers.py). They had less data, so this is not an even contest.

### 4.10 Training and choice of settings

@@ROUTINE@@

Seven settings were compared on the development set (Supplementary Table 3), and b was chosen for the best average when joined with the Whisper model. The averages of the 8,441 older clips had been computed earlier and stored in 16-bit precision. New clips were measured with the same 8-bit copy the website uses.

### 4.11 Changes to the sound, and uneven emotions

The sound was not changed for training. Uneven numbers were handled by weights: each data set had its set share, divided evenly among its emotions.

### 4.12 Training, development, and test data

""" + VOICE_SPLIT + "\n\n### 4.13 Measures and statistics\n\n" + VOICE_STATS + """

### 4.14 Interpreting the model

We correlated (Spearman) each emotion's share with eight named voice measures on the CREMA-D test actors, and scored each layer's classifier alone. SHAP values and saliency maps were not used. The weights are not reported as importance, because the features have no names.

### 4.15 Software and computer

@@LIBRARIES@@

### 4.16 Ethics

""" + ETHICS,
"## 5. Results\n\n### 5.1 Sample\n\n" + voice_sample() + """

CREMA-D training actors: mean age 37.3 (SD 14.0, range 20 to 74), 39 men and 33 women. Test actors: 33.1 (SD 9.7, range 21 to 56), 9 men and 10 women.

### 5.2 Labels

""" + voice_labels() + "\n\n" + figure("voice_labels", 2, "Bars of training clips for each emotion by data set. Happiness has the most and fear the fewest", "Training clips by emotion.") + """

### 5.3 How emotions sound

""" + figure("voice_example", 3, "Waves and spectrograms of one actor saying the same sentence in anger and in sadness", "One CREMA-D training actor saying the same sentence in anger and sadness. WavLM receives the wave (top). The spectrogram is shown only to help the reader.") + """

### 5.4 Main results

""" + voice_main(m, "computer", "WavLM model alone") + "\n\n" + figure("wavlm_performance", 4, "Bars of balanced accuracy on seven test sets, all above guessing, lowest on CMU-MOSEI", "Balanced accuracy with 95% intervals. Dotted lines mark guessing.") + f"""

All sets were above chance (permutation p = 0.001, the smallest possible with 1,000 shuffles). **On CMU-MOSEI, plain accuracy ({pc(a['mosei']['accuracy'])}) was below always answering happiness ({pc(a['mosei']['always_commonest']['accuracy'])}).**

""" + voice_compare(m) + """

### 5.5 Each emotion

""" + by_emotion(a, SIX, {k: SETS[k] for k in ("mosei", "crema")}) + "\n\n" + figure("wavlm_confusion", 5, "Two confusion matrices. Acted emotions fall mostly on the diagonal; natural ones are spread out", "What each labeled emotion was called, in percent of its row.") + """

### 5.6 Continuous emotion

Not applicable. The model names categories.

### 5.7 Interpretation

""" + figure("wavlm_measures", 6, "Grid of correlations between eight voice measures and six emotion shares. Loudness rises with anger and falls with sadness", "Correlation of each emotion's share with named voice measures, CREMA-D test actors.") + f"""

The strongest links were with average loudness: {t['voice_loudness_db']['ANG']:+.2f} for anger and {t['voice_loudness_db']['SAD']:+.2f} for sadness.

### 5.8 Sensitivity

""" + voice_change("computer") + """

This table is for the **two models together**, as used on computers. The model alone was not part of the published test.

| Rule published before training | Result on computers |
|---|---|
| 1. Average gain on CMU-MOSEI and Emo-Emilia is above 0 | **Met:** +7.7 points (4.9 to 10.3) |
| 2. Neither falls by more than 2 points | **Met** |
| 3. The four acted sets fall by 3 points or less on average | **Not met:** they fell 3.9 |

""" + voice_length(m) + """

### 5.9 Generalization and groups

""" + voice_groups(m) + """

Women were ahead in every set, and clearly in RAVDESS and CREMA-D. Other languages, noise, devices, and clinical groups were not tested.

### 5.10 Speed

""" + f"""| Measure | Value |
|---|---|
| Size of the 8-bit version | {s['megabytes']} MB |
| Time to load, on the training computer | {s['load_seconds']} s |
| Time for an 8-second piece | {s['seconds_for_one_piece_median']} s (about {s['seconds_for_one_piece_median'] / 8:.2f} of real time), against {N['speed']['whisper']['seconds_for_one_piece_median']} s for the Whisper model |
| Memory in use; time in a browser | Not measured |""",
f"""## 6. Discussion

### 6.1 Main findings

A classifier of 12,300 numbers on fixed features was right {pc(a['crema']['balanced_accuracy'])} of the time on unseen actors and {pc(a['mosei']['balanced_accuracy'])} on natural speech, close to the Whisper model on both. Joined with it, natural speech was {pc(both['mosei']['balanced_accuracy'])}. The gain is small, and the cost is another download, about twice the size of the Whisper model's, and about ten times its computing.

""" + discussion(m, "Alone or joined, it is wrong about two times in three on natural speech."),
"""### 6.9 Conclusion

Fixed features from a podcast-tuned WavLM model support a small, quick-to-train emotion classifier that matches a fine-tuned Whisper model. Joining the two helps slightly. Natural emotion remains hard for both, and use should be limited to exploratory research.""",
"## Supplementary tables\n\n" + PACKAGES + "\n\n**Supplementary Table 2. Full feature list**\n\n| Feature | Number | Named? |\n|---|---|---|\n| Average of layer 7 | 1,024 | No |\n| Average of layer 10 | 1,024 | No |\n\n" + table("Supplementary Table 3. Settings tried (average development score)", ["Name", "CREMA-D / MELD / CMU-MOSEI / EARS", "Restraint", "Alone", "With Whisper"], [
    ["First version", "CREMA-D and MELD only", "C 0.0003", "0.495", "0.564"], ["a", "25 / 25 / 35 / 15", "1.0", "0.542", "0.567"], ["**b, chosen**", "25 / 25 / 35 / 15", "0.3", "0.566", "0.577"], ["c", "25 / 25 / 35 / 15", "3.0", "0.508", "0.559"],
    ["d", "35 / 25 / 25 / 15", "1.0", "0.547", "0.572"], ["e", "20 / 20 / 50 / 10", "1.0", "0.533", "0.560"], ["f", "25 / 25 / 35 / 15", "0.1", "0.559", "0.578"], ["g", "25 / 25 / 35 / 15", "0.03", "0.557", "0.574"]]) + "\n\nSetting f was 0.001 higher when joined, but b was better alone.\n\n" + layers_table(m),
closing(m, "antoniou barrett cao chen collins eyben goncalves guo james juslin livingstone poria richter schuller wu zadeh zhao zhou".split())])


def build():
    """Both voice papers."""
    build_whisper()
    build_wavlm()
