# Naming Emotion in the Voice with a Fine-Tuned Whisper Model: Development and Testing

ACT Toolbox, Laboratory of Computational Neuropsychology, UCLA. Draft of December 31, 2026. **Not peer reviewed.**

One of five papers. Four describe the models ACT uses: [Whisper voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WHISPER_VOICE_EMOTION.md), [WavLM voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WAVLM_VOICE_EMOTION.md), [voice arousal](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md), and [emotion in the words](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md). The fifth tests [training on YouTube ratings](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md), which was not adopted.

## 2. Abstract

**Background.** Emotion can be heard in the voice, but most models learn from actors and are weaker on everyday speech. ACT needs a model small enough to run in a browser, so that recordings stay on the participant's device.

**Objective.** To name one of six portrayed or perceived emotions (anger, disgust, fear, happiness, neutral, sadness) from up to 8 seconds of English speech.

**Methods.** We used 15,471 public clips (18.6 hours): acted speech (CREMA-D), television dialogue (MELD), natural video speech (CMU-MOSEI), and improvised speech (EARS). Sound at 16,000 samples a second became an 80-band spectrogram, with 25-millisecond windows every 10 milliseconds. The first eight encoder layers of Whisper small.en, a transformer (not a CNN), turned it into features. Layers 5 to 8 and five linear classifiers were trained in PyTorch. Testing used 7,165 clips from seven sets. Three sets were new and scored once. Intervals resampled whole speakers or videos.

**Results.** Balanced accuracy was 31.2% on natural speech (26.9 to 35.2; guessing 16.7%), 49.5% on real-world recordings, 60.8% on longer performed clips, and 76.3% on 19 unseen actors. The best conventional model reached 45.6% on those actors, though it learned from CREMA-D alone. On natural speech, plain accuracy (37.0%) was below always answering happiness (37.9%). Compared with its first version, the model gained 9.9 points on natural speech and lost 2.3 on real-world recordings. That loss broke one of three rules published in advance, and the lab chose to use the model anyway.

**Conclusions.** The model beats guessing on every set but is right only about one time in three on natural speech. It suits exploratory research on groups, not judgments about a person. It has not been tested in patients or against felt emotion.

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

### 3.4 Aims

1. Does the model name the emotion in a voice better than guessing, for speakers it has never heard?
2. How does it compare with conventional models built on named voice measures, and with the other ACT voice model?
3. Which voice measures move with its answers?
4. Does it hold up on natural speech and on recordings from other sources?

We expected it to beat guessing everywhere and to be weaker on natural speech than on acted speech. The rule for replacing the earlier version was published before training. No other hypothesis was registered.

## 4. Methods

### 4.1 Design

The model was built from public recordings, with settings chosen on a development set and results taken from separate test sets (Figure 1). It is used alone on phones. On computers its shares are combined with those of the WavLM model.

![Eight steps from public recordings through the spectrogram, Whisper layers, and classifiers to six shares and tests](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/whisper_pipeline.png)

**Figure 1.** From recordings to six shares.

### 4.2 Data sources and people

No recordings were made for this study. All are public, in English, and from people with no reported diagnosis. **No participant in an ACT study and no patient was included.**

#### Data used for training

**CREMA-D** ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/), [files](https://github.com/CheyneyComputerScience/CREMA-D), version `1658cd34`). 7,442 clips of 91 actors, 48 men and 43 women aged 20 to 74, saying 12 sentences in six emotions under theatre directors. Actors were recorded in a sound-attenuated room with a Panasonic AG-HPX170 video camera and a far-field microphone. The sound was stored as AAC at 48,000 Hz. By race: Caucasian 61, African American 22, Asian 7, unspecified 1. By ethnicity: Hispanic 10. All clips were used: 5,891 from 72 actors to train and 1,551 from 19 to test. Collection dates, distance to the microphone, and number of sessions: not found in the source.

**MELD** ([paper](https://aclanthology.org/P19-1050.pdf), [our copy](https://huggingface.co/datasets/ajyy/MELD_audio), version `90175e52`). About 13,000 lines from 1,433 conversations in the television show Friends, with several speakers, studio sound, and an audience. Three people labeled each line while watching the video. We used 2,550 lines from its training part: all that fit six emotions, up to a limit for common ones. Speaker age, sex, and microphones are not reported with the clips.

**CMU-MOSEI** ([paper](https://aclanthology.org/P18-1208.pdf), [our copy](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html), version 1.2.4). 23,453 sentences, 65.9 hours, from 3,228 YouTube videos of about 1,000 people (57% men, 43% women) talking to a camera on 250 topics. Equipment and rooms vary and are unknown. This is the only **natural** speech in training. We used 5,800 clips from 1,382 videos. Age, race, and accent are not reported.

**EARS** ([paper](https://arxiv.org/pdf/2406.06185), [files](https://github.com/facebookresearch/ears_dataset)). 100 hours from 107 speakers aged 18 to 75 (44% men, 53% women, 3% non-binary), in an anechoic chamber with GRAS 40HH and 48BL microphones about 1 meter away, at 48,000 Hz and 32 bits. We used only the improvised recordings, about 30 seconds for each emotion, cut into pieces of up to 8 seconds: 1,230 pieces from 92 speakers.

#### Data used only for choices or tests

- **RAVDESS** ([paper](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0196391), [files](https://zenodo.org/records/1188976)): 24 Toronto actors, 12 men and 12 women, mean age 26.0 (SD 3.75, range 21 to 33), two sentences, professional studio, Rode NTK microphone at 20 cm, 48,000 Hz, 16 bits. Caucasian 20, East Asian 2, mixed 2. We used 1,056 speech clips in six emotions.
- **JL Corpus** ([paper](https://www.isca-archive.org/interspeech_2018/james18_interspeech.pdf)): 4 New Zealand actors, 2 men and 2 women, soundproofed room, AKG C460B microphone at 15 cm, 44,100 Hz, 16 bits. We used 960 clips in four emotions.
- **ESD** ([paper](https://arxiv.org/pdf/2105.14762), [our copy](https://huggingface.co/datasets/AbstractTTS/ESD_english)): 10 English speakers, ordinary indoor room, noise more than 20 dB below speech, 16,000 Hz. We used a random 12%: 1,715 clips in four emotions.
- **Emo-Emilia** ([page](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia)): 1,400 real-world clips in Chinese and English. We used the 600 English clips in six emotions. Speakers are not described.
- **VocalAffectBench** ([page](https://huggingface.co/datasets/besimple-ai/vocal-affect-bench)): 280 longer performed clips, 16.6 to 85.9 seconds. We used 240 in six emotions, up to 60 seconds of each. Speakers are not described.

#### Included, left out, and missing

Included: English speech of at least 1 second with one of the six emotions. Left out: surprise and other emotions, tied labels, and every CMU-MOSEI video used in our earlier tests (817). We found no unreadable files in the clips used. One MELD test file of 235 seconds is probably a fault in the source; it served only as a development clip.

### 4.3 Emotion labels

**What is predicted.** One of six emotions for each clip: anger, disgust, fear, happiness, neutral, or sadness. The categories exclude each other. The model gives a share to each, and the shares add to 1. **It estimates portrayed or perceived emotion, not what the speaker felt.**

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

**Not available:** whether raters were blinded, how ratings lined up in time within a clip, and any self-report of feeling. We collected no labels ourselves.

### 4.4 Preparing the sound

**Table 2. Audio acquisition and preprocessing**

| Parameter | Value |
|---|---|
| Original sampling rate | CREMA-D 48,000 Hz video sound, obtained as 16,000 Hz; EARS 48,000 Hz; RAVDESS 48,000 Hz; JL Corpus 44,100 Hz; the others were obtained at 16,000 Hz |
| Rate used | 16,000 Hz |
| Resampling | Polyphase filter (SciPy `resample_poly`) |
| Channels | One; stereo files were averaged |
| Bit depth as stored | 16-bit; 24-bit for MELD training clips |
| Working data type | 32-bit floating point |
| Loudness normalization | None. Loudness is part of how emotion sounds |
| Pre-emphasis, high-pass filter, noise reduction | None |
| Voice activity detection in training | None for CREMA-D and MELD. EARS recordings were cut into pieces of up to 8 s |
| Silence rule on the website | A piece is skipped if no 0.3-second stretch has a root mean square level above 0.003 of full scale |
| Shortest clip | 1 s in training and tests; 2 s for a piece on the website |
| Longest clip in training data | 12.0 s (MELD); CMU-MOSEI and EARS pieces 8.0 s |
| Overlap between pieces | None |
| Clipping detection, signal-to-noise screening | Not done |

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

This model is given **no named measures**. Eight were worked out only to interpret it (Section 4.14). **Not used:** MFCCs, jitter, shimmer, cepstral peak prominence, formants, spectral centroid, roll-off, flux, zero-crossing rate, speech rate, and the GeMAPS, eGeMAPS, and ComParE sets.

### 4.7 Spectrogram and learned features

**Table 3. From sound to features, for a 2.5-second clip**

| Step | What is done | Size of the result |
|---|---|---|
| 1. Sound | One channel, 16,000 samples a second | 40,000 |
| 2. Frames | 400 samples every 160, Hann window | 250 x 400 |
| 3. Frequencies | Fourier transform; power at each frequency, 0 to 8,000 Hz | 250 x 201 |
| 4. Mel bands | 80 bands, narrow at low pitch and wide at high pitch | 250 x 80 |
| 5. Scale | Logarithm (base 10, floor 1e-10). Values more than 8 below the highest are raised to that limit. Then (x + 4) / 4 | 250 x 80 |
| 6. Two convolutions | Kernel 3; strides 1 and 2; GELU; position values added | 125 x 768 |
| 7. Layers 1 to 4 | Whisper's own, unchanged | 125 x 768 |
| 8. Layers 5 to 8 | Trained further here | 125 x 768 |
| 9. Average over time | After layers 4, 5, 6, 7, and 8 | **5 x 768 features** |

**Starting model:** [openai/whisper-small.en](https://huggingface.co/openai/whisper-small.en), version `e8727524f962ee844a7319d92be39ac1bd25655a`, Apache 2.0. Whisper learned from [680,000 hours of internet audio](http://proceedings.mlr.press/v202/radford23a/radford23a.pdf) (Radford et al., 2022). The 768 features have no names: we cannot say that one is pitch.

### 4.8 Feature selection

None. All 3,840 features (5 x 768) are used. No principal component or factor analysis was done. Overfitting was limited by dropout, weight decay, and early layers held fixed.

### 4.9 Model

**Model type: a transformer, not a CNN.** The model is the listening half (encoder) of Whisper small.en. It has two one-dimensional convolution layers at the front, which shorten the spectrogram, followed by transformer layers, which do most of the work. A transformer compares every part of its input with every other part (self-attention). It is not recurrent (no LSTM or GRU). Whisper's other half, which writes text, is not used. The model was fine-tuned: it began with Whisper's weights, not from random values.

**Table 4. Model and training settings**

| Setting | Value |
|---|---|
| Input | 80 mel bands x up to 800 frames |
| Layers | 2 convolutions and 8 of 12 encoder layers; width 768; 12 attention heads; feed-forward width 3,072; GELU |
| Pooling | Average over time, after layers 4 to 8 |
| Classifiers | 5, each: scaling to the training average and SD, dropout 0.2, one linear step to 6 emotions |
| Output | Log shares of the 5 classifiers averaged, then a softmax |
| Trained numbers | 28,348,416 in layers 5 to 8 and 23,070 in the classifiers |
| Numbers in all | About 60 million |
| Starting values | Our first version, itself started from Whisper (below) |
| Optimizer | AdamW, weight decay 0.05 |
| Learning rate | 0.00002 for layers, 0.0001 for classifiers |
| Schedule | 100-step warm-up, then a straight fall to 2% |
| Batch size and steps | 16 clips x 3,000 steps = 48,000 draws |
| Loss | Cross-entropy, label smoothing 0.1, averaged over the 5 classifiers |
| CMU-MOSEI targets | Half the top emotion, half shared by ratings |
| Gradient limit | 1.0 |
| Early stopping | None. The version at 3,000 steps was used |
| Random seed and runs | 0; one run |
| Time | 213 minutes on 2 processor cores |

**Conventional models, for comparison.** Logistic regression (C 1), support vector machine (radial kernel), random forest, and gradient boosting were trained on seven or eight named voice measures from CREMA-D. Exact settings are in [`paper_numbers.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/paper_numbers.py). They had less data than our model, so this is not an even contest. CNNs from scratch, LSTMs, and wav2vec 2.0 were not trained.

### 4.10 Training and choice of settings

**Training routine, step by step.** This is the retrained version, made by [`retrain_affect.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/retrain_affect.py). The training loop was written by hand in PyTorch. The `Trainer` class in `transformers` was not used.

1. **Load.** The first version's weights are loaded. The convolutions and layers 1 to 4 are held fixed. Layers 5 to 8 and the five classifiers are trained.
2. **Draw.** All 48,000 draws are made at the start, at random with replacement (NumPy `default_rng(0)`), using the chances in Section 4.11.
3. **Prepare each clip.** Up to 15 seconds are read. A random 5 seconds are kept if the clip is longer, and the loudness is changed at random. `WhisperFeatureExtractor` makes the 80-band spectrogram.
4. **Batch.** Each batch has 16 clips, padded to the longest. Padding is ignored in the layers and in the averages.
5. **Fixed part.** The batch passes through the convolutions and layers 1 to 4. One random stretch of up to 15% of each clip is then set to zero.
6. **Loss.** The batch passes through layers 5 to 8. Cross-entropy, with label smoothing of 0.1, is worked out for each of the five classifiers and averaged.
7. **Update.** Gradients are limited to a length of 1 (`clip_grad_norm_`). `torch.optim.AdamW` then changes the weights, with a learning rate of 0.00002 for the layers and 0.0001 for the classifiers. The rate rises over 100 steps, then falls in a straight line to 2% of its peak (`LambdaLR`).
8. **Repeat** for 3,000 steps. Development clips are scored every 1,000 steps, for information only. The last version is kept.
9. **Package.** `torch.onnx.export` (opset 17) and ONNX Runtime's `quantize_dynamic` make the 8-bit copy, in which only the matrix multiplications are reduced to 8 bits ([`export_v2.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/export_v2.py)). **All test results come from the 8-bit copy.**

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

| Part | What it was for | Clips |
|---|---|---|
| Training | Fitting | 15,471 |
| Development | Choosing settings | 1,558: CMU-MOSEI 448, EARS 210 (15 other speakers), and 300 each from RAVDESS, JL Corpus, and MELD test clips |
| Test, new | Deciding whether to adopt the model. Never scored before | CMU-MOSEI 1,043, Emo-Emilia 600, VocalAffectBench 240 |
| Test, check | Looking for losses on acted speech. **Seen during development**, except that ESD was not used for choices | ESD 1,715, JL Corpus 960, CREMA-D 1,551, RAVDESS 1,056 |

- **CREMA-D:** split by actor. The 19 test actors are in no training set.
- **CMU-MOSEI:** split by video. The 817 videos in our earlier tests were left out everywhere. It does not name speakers, so one person could appear in two videos and in two parts.
- **EARS:** split by speaker.
- **MELD:** its own published split. The same television actors appear throughout, so it is not independent by speaker.
- **Cross-validation:** not used for the final fit. The development set served that purpose.

### 4.13 Measures and statistics

**Main measure:** balanced accuracy, also called unweighted average recall: the share of each emotion named correctly, averaged over emotions. For sets with four emotions the model chose among those four. As on the website, each test clip was cut into pieces of up to 8 seconds, up to 60 seconds in all, and the shares were averaged. Every test used the 8-bit files the website downloads.

**Also reported:** accuracy, macro and weighted F1, precision, recall, specificity, AUROC and AUPRC (each emotion against the rest, averaged), multiclass Brier score, and expected calibration error in 10 equal bins.

**Uncertainty.** Intervals are the middle 95% of 2,000 bootstrap resamples of whole speakers, videos, or source recordings, because clips from one person are alike. VocalAffectBench names no speakers, so its clips were resampled one by one. A permutation test (1,000 shuffles) compared each result with chance.

**Planned and unplanned.** The comparison with the first version was planned, published, and scored once. **All other measures were worked out afterward,** from the saved answers of that one scoring. They were not used to change the model. No correction was made for the number of comparisons. The model was trained once, so variation between random seeds is unknown. No sample-size calculation was made.

### 4.14 Interpreting the model

We correlated (Spearman) each emotion's share with eight named voice measures on the CREMA-D test actors. SHAP values, saliency maps, and integrated gradients were not used. Importance in the model is not evidence of cause.

### 4.15 Software and computer

The model was trained in Python 3.14.8 on an Intel Xeon processor (2 cores, 7 GB of memory), with no graphics card.

**Main software used for this model**

| Library | Version | What it did here |
|---|---|---|
| torch | 2.16.0+cpu | The network (`nn.Module`), loss, optimizer, schedule, and ONNX export |
| transformers | 5.27.1 | `WhisperModel` and `WhisperFeatureExtractor` |
| scikit-learn | 1.10.0 | Starting values of the first version's classifiers, comparison models, and scoring |
| numpy | 2.5.5 | Random draws, arrays, and bootstrap intervals |
| pandas | 3.1.2 | Reading and joining tables of clips or texts |
| soundfile | 0.14.0 | Reading sound files |
| scipy | 1.18.1 | Changing the sampling rate (`resample_poly`) |
| audb | 1.15.0 | Downloading CMU-MOSEI |
| onnx | 1.24.0 | Editing the packaged model |
| onnxruntime | 1.32.0 | 8-bit copy, and running it for every test |

Supplementary Table 1 lists all packages used across ACT's speech models. TensorFlow and Keras were not used.

### 4.16 Ethics

- **Approval.** Only public data were used, with no contact with the people in it. **Whether UCLA requires an Institutional Review Board determination is to be confirmed by the authors.** Consent was handled by those who made each data set; MELD and CMU-MOSEI come from broadcast or posted video.
- **Terms.** Several sources allow noncommercial use only, and MELD comes from a copyrighted show. See the [license table](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/README.md#licenses).
- **Privacy.** On the website, analysis happens on the participant's own device. Voices can identify people even without a name, so recordings are not uploaded. We publish totals only for the CMU-MOSEI videos.
- **Intended use.** Research description of a voice sample. **Not for** diagnosis, screening, lie detection, surveillance, hiring, or decisions about care or benefits.

## 5. Results

### 5.1 Sample

**Table 1. Sample characteristics**

| Data set | Used for | People | Clips | Hours | Mean seconds (SD) | Median | Range |
|---|---|---|---|---|---|---|---|
| CREMA-D | Training | 72 actors | 5,891 | 4.15 | 2.5 (0.5) | 2.5 | 1.3 to 5.0 |
| MELD | Training | Not listed with the clips | 2,550 | 2.42 | 3.4 (2.1) | 2.8 | 1.0 to 12.0 |
| CMU-MOSEI | Training | 1,382 videos | 5,800 | 9.49 | 5.9 (2.1) | 6.3 | 1.1 to 8.0 |
| EARS | Training | 92 speakers | 1,230 | 2.51 | 7.3 (1.3) | 8.0 | 3.0 to 8.0 |
| CREMA-D | Test | 19 actors | 1,551 | 1.10 | 2.6 (0.5) | 2.5 | 1.4 to 4.9 |
| CMU-MOSEI | Test | 325 videos | 1,043 | 2.44 | 8.4 (4.5) | 7.6 | 1.1 to 29.1 |
| Emo-Emilia | Test | Not described | 600 | 1.63 | 9.8 (4.6) | 9.0 | 3.0 to 24.6 |
| VocalAffectBench | Test | Not described | 240 | 1.92 | 28.8 (10.4) | 25.6 | 17.0 to 60.0 |
| ESD | Test | 10 speakers | 1,715 | 1.32 | 2.8 (0.7) | 2.7 | 1.2 to 5.5 |
| JL Corpus | Test | 4 speakers | 960 | 0.56 | 2.1 (0.3) | 2.0 | 1.4 to 3.8 |
| RAVDESS | Test | 24 speakers | 1,056 | 1.09 | 3.7 (0.3) | 3.7 | 3.1 to 5.3 |
| **Total** | Training |  | **15,471** | **18.57** |  |  |  |
| **Total** | Test |  | **7,165** | **10.07** |  |  |  |

CREMA-D training actors: mean age 37.3 (SD 14.0, range 20 to 74), 39 men and 33 women. Test actors: 33.1 (SD 9.7, range 21 to 56), 9 men and 10 women.

### 5.2 Labels

**Emotion labels in each set**

| Set | Anger | Disgust | Fear | Happiness | Neutral | Sadness |
|---|---|---|---|---|---|---|
| CREMA-D | 1,006 (17%) | 1,006 (17%) | 1,006 (17%) | 1,006 (17%) | 861 (15%) | 1,006 (17%) |
| MELD | 450 (18%) | 256 (10%) | 244 (10%) | 450 (18%) | 700 (27%) | 450 (18%) |
| CMU-MOSEI | 1,150 (20%) | 702 (12%) | 200 (3%) | 1,239 (21%) | 1,254 (22%) | 1,255 (22%) |
| EARS | 166 (13%) | 180 (15%) | 183 (15%) | 336 (27%) | 183 (15%) | 182 (15%) |
| CMU-MOSEI, test | 118 | 66 | 44 | 395 | 203 | 217 |
| Emo-Emilia, test | 100 | 100 | 100 | 100 | 100 | 100 |
| VocalAffectBench, test | 40 | 40 | 40 | 40 | 40 | 40 |
| ESD, test | 405 | - | - | 444 | 430 | 436 |
| JL Corpus, test | 240 | - | - | 240 | 240 | 240 |
| CREMA-D unseen actors, test | 265 | 265 | 265 | 265 | 226 | 265 |
| RAVDESS, test | 192 | 192 | 192 | 192 | 96 | 192 |

![Bars of training clips for each emotion by data set. Happiness has the most and fear the fewest](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/voice_labels.png)

**Figure 2.** Training clips by emotion. Fear is scarce, above all in natural speech.

### 5.3 How emotions sound

![Waves and spectrograms of one actor saying the same sentence in anger and in sadness](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/voice_example.png)

**Figure 3.** One CREMA-D training actor saying the same sentence in anger and sadness. Top: the wave. Bottom: the 80-band spectrogram given to Whisper. Shown as an example only.

Averages and effect sizes for each voice measure are in the [arousal paper](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md).

### 5.4 Main results

**Table 5. Whisper model: performance on each test set**

| Test set | Clips | Guessing | Balanced accuracy (95% interval) | Accuracy | Accuracy if always the commonest | Macro F1 | Weighted F1 | AUROC | AUPRC | Brier score / equal shares | Calibration error |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CMU-MOSEI, natural | 1,043 | 16.7% | **31.2%** (26.9 to 35.2) | 37.0% | 37.9% | 0.295 | 0.382 | 0.669 | 0.303 | 0.746 / 0.833 | 0.032 |
| Emo-Emilia, real-world | 600 | 16.7% | **49.5%** (46.2 to 52.8) | 49.5% | 16.7% | 0.441 | 0.441 | 0.865 | 0.624 | 0.624 / 0.833 | 0.089 |
| VocalAffectBench, performed | 240 | 16.7% | **60.8%** (55.7 to 66.2) | 60.8% | 16.7% | 0.579 | 0.579 | 0.890 | 0.695 | 0.606 / 0.833 | 0.202 |
| ESD, acted | 1,715 | 25.0% | **62.3%** (57.5 to 67.2) | 61.5% | 25.9% | 0.596 | 0.594 | 0.913 | 0.787 | 0.490 / 0.750 | 0.042 |
| JL Corpus, acted | 960 | 25.0% | **66.8%** (56.4 to 81.3) | 66.8% | 25.0% | 0.665 | 0.665 | 0.914 | 0.795 | 0.447 / 0.750 | 0.036 |
| CREMA-D unseen actors, acted | 1,551 | 16.7% | **76.3%** (72.5 to 80.0) | 75.9% | 17.1% | 0.758 | 0.757 | 0.951 | 0.824 | 0.376 / 0.833 | 0.141 |
| RAVDESS, acted | 1,056 | 16.7% | **69.8%** (65.6 to 74.2) | 68.3% | 18.2% | 0.673 | 0.674 | 0.943 | 0.809 | 0.454 / 0.833 | 0.138 |

![Bars of balanced accuracy on seven test sets, all above guessing, lowest on CMU-MOSEI](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/whisper_performance.png)

**Figure 4.** Balanced accuracy with 95% intervals. Dotted lines mark guessing.

All sets were above chance (permutation p = 0.001, the smallest possible with 1,000 shuffles). **On CMU-MOSEI, plain accuracy (37.0%) was below always answering happiness (37.9%).**

**Model comparison on 19 unseen CREMA-D actors**

| Model | Accuracy | Balanced accuracy (95% interval) | Macro F1 | AUROC |
|---|---|---|---|---|
| Always the commonest emotion | 17.1% | 16.7% | 0.049 | 0.500 |
| Logistic regression, 7 measures | 42.3% | 42.5% (39.5 to 45.8) | 0.414 | 0.761 |
| Logistic regression, 8 measures, with loudness | 42.7% | 42.9% (39.2 to 46.7) | 0.417 | 0.776 |
| Support vector machine, 7 measures | 43.6% | 43.9% (40.9 to 47.2) | 0.425 | 0.784 |
| Support vector machine, 8 measures, with loudness | 44.9% | 45.1% (41.3 to 48.8) | 0.437 | 0.798 |
| Random forest, 7 measures | 42.5% | 43.0% (40.0 to 46.2) | 0.409 | 0.771 |
| Random forest, 8 measures, with loudness | 45.2% | 45.6% (41.9 to 49.1) | 0.436 | 0.789 |
| Gradient boosting, 7 measures | 39.3% | 39.6% (36.7 to 42.7) | 0.388 | 0.753 |
| Gradient boosting, 8 measures, with loudness | 41.7% | 41.9% (38.7 to 45.4) | 0.412 | 0.775 |
| **Whisper model** | 75.9% | 76.3% (72.5 to 80.0) | 0.758 | 0.951 |
| **WavLM model** | 73.6% | 73.9% (69.7 to 77.9) | 0.736 | 0.940 |
| **Both together** | 76.8% | 77.2% (73.7 to 80.9) | 0.768 | 0.954 |

The conventional models used only CREMA-D and could not measure 1 of the 1,551 clips.

### 5.5 Each emotion

**Table 6. Performance for each emotion**

| Test set | Emotion | Number | Precision | Recall | Specificity | F1 | AUROC |
|---|---|---|---|---|---|---|---|
| CMU-MOSEI, natural | Anger | 118 | 13.8% | 9.3% | 92.5% | 0.111 | 0.583 |
| CMU-MOSEI, natural | Disgust | 66 | 30.0% | 27.3% | 95.7% | 0.286 | 0.737 |
| CMU-MOSEI, natural | Fear | 44 | 9.7% | 31.8% | 86.9% | 0.148 | 0.605 |
| CMU-MOSEI, natural | Happiness | 395 | 60.5% | 50.9% | 79.8% | 0.553 | 0.747 |
| CMU-MOSEI, natural | Neutral | 203 | 28.9% | 36.0% | 78.6% | 0.320 | 0.623 |
| CMU-MOSEI, natural | Sadness | 217 | 39.9% | 31.8% | 87.4% | 0.354 | 0.719 |
| CREMA-D unseen actors, acted | Anger | 265 | 86.9% | 84.9% | 97.4% | 0.859 | 0.980 |
| CREMA-D unseen actors, acted | Disgust | 265 | 72.6% | 78.1% | 93.9% | 0.753 | 0.947 |
| CREMA-D unseen actors, acted | Fear | 265 | 74.2% | 60.8% | 95.6% | 0.668 | 0.910 |
| CREMA-D unseen actors, acted | Happiness | 265 | 85.6% | 74.0% | 97.4% | 0.794 | 0.966 |
| CREMA-D unseen actors, acted | Neutral | 226 | 72.6% | 93.8% | 94.0% | 0.819 | 0.981 |
| CREMA-D unseen actors, acted | Sadness | 265 | 65.4% | 66.4% | 92.8% | 0.659 | 0.922 |

![Two confusion matrices. Acted emotions fall mostly on the diagonal; natural ones are spread out](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/whisper_confusion.png)

**Figure 5.** What each labeled emotion was called, in percent of its row.

In natural speech, happiness was found most often (50.9%) and anger least (9.3%). Anger was usually called sadness, happiness, or neutral. In acted speech, neutral was found most often and fear was often called sadness.

### 5.6 Continuous emotion

Not applicable. The model names categories. ACT's arousal score comes from another model.

### 5.7 Interpretation

![Grid of correlations between eight voice measures and six emotion shares. Loudness rises with anger and falls with sadness](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/whisper_measures.png)

**Figure 6.** Correlation of each emotion's share with named voice measures, CREMA-D test actors.

The strongest links were with average loudness: +0.68 for anger and -0.78 for sadness.

### 5.8 Sensitivity

**First version against the retrained version, same clips**

| Test set | First version | Retrained | Change in points (95% interval) |
|---|---|---|---|
| CMU-MOSEI, natural | 21.3% | 31.2% | +9.9 (6.2 to 13.6) |
| Emo-Emilia, real-world | 51.8% | 49.5% | -2.3 (-5.9 to 1.4) |
| VocalAffectBench, performed | 48.3% | 60.8% | +12.5 (6.4 to 18.3) |
| ESD, acted | 66.0% | 62.3% | -3.7 (-7.3 to -0.5) |
| JL Corpus, acted | 73.1% | 66.8% | -6.3 (-14.6 to 3.0) |
| CREMA-D unseen actors, acted | 77.4% | 76.3% | -1.1 (-3.1 to 1.0) |
| RAVDESS, acted | 66.7% | 69.8% | +3.1 (-0.1 to 6.1) |

| Rule published before training | Result on phones, where this model is used alone |
|---|---|
| 1. Average gain on CMU-MOSEI and Emo-Emilia is above 0 | **Met:** +3.8 points (1.2 to 6.4) |
| 2. Neither falls by more than 2 points | **Not met:** Emo-Emilia fell 2.3 |
| 3. The four acted sets fall by 3 points or less on average | **Met:** they fell 2.0 |

**Balanced accuracy by clip length (middle length of each third)**

| Test set | Shortest third | Middle third | Longest third |
|---|---|---|---|
| CMU-MOSEI, natural | 27.0% (4.6 s) | 32.9% (7.6 s) | 31.3% (12.0 s) |
| Emo-Emilia, real-world | 52.8% (5.4 s) | 45.8% (9.0 s) | 52.2% (14.6 s) |
| VocalAffectBench, performed | 58.7% (21.0 s) | 60.0% (25.6 s) | 64.7% (33.4 s) |
| ESD, acted | 63.7% (2.2 s) | 62.4% (2.7 s) | 58.9% (3.4 s) |

There was no steady change with clip length. Removing augmentation, one data set, or the soft labels was not tested.

### 5.9 Generalization and groups

**Table 7. Balanced accuracy in groups of speakers**

| Test set | Groups (first and second) | Speakers | Accuracy | First minus second, points | 95% interval |
|---|---|---|---|---|---|
| ESD | women and men | 5 and 5 | 66.6% and 57.7% | +8.9 | 0.9 to 15.7 |
| JL | women and men | 2 and 2 | 76.9% and 56.7% | +20.2 | 5.4 to 35.0 |
| CREMA-D | women and men | 10 and 9 | 76.9% and 75.7% | +1.2 | -6.6 to 8.3 |
| RAVDESS | women and men | 12 and 12 | 74.5% and 65.1% | +9.4 | 1.2 to 17.7 |
| CREMA-D | under 40 and 40 and over | 14 and 5 | 76.8% and 75.0% | +1.7 | -5.0 to 8.1 |
| CREMA-D | Caucasian and all others | 9 and 10 | 74.7% and 77.8% | -3.1 | -10.0 to 4.3 |

Women were ahead in every set, clearly so in three. Age and race differences in CREMA-D were small and uncertain. Other groups, other languages, background noise, devices, and clinical groups were not tested.

### 5.10 Speed

| Measure | Value |
|---|---|
| Size of the 8-bit version | 65.3 MB |
| Time to load, on the training computer | 0.521 s |
| Time for an 8-second piece | 0.094 s (about 0.012 of real time) |
| Memory in use; time in a phone browser | Not measured |

## 6. Discussion

### 6.1 Main findings

The model beat guessing on all seven sets. It was right 76.3% of the time on unseen actors and 31.2% on natural speech. Happiness was easiest to find in natural speech, anger hardest. It did better than conventional models on the same actors, with more training data. Adding the WavLM model changed natural speech by +2.0 points.

### 6.2 What the voice measures suggest

Louder, brighter, higher, and more varied voices received more anger and happiness. Quiet and dark ones received more sadness. This fits the general finding that activated emotions raise loudness and pitch (Juslin and Laukka, 2003). Fear, disgust, and neutral had weak links with every measure, so the model must use something else for them, or guess. **These are associations with the model's answers, not causes of emotion.** Loudness also depends on the microphone and its distance.

### 6.3 Comparison with earlier work

A WavLM model tuned on podcasts reported a [macro F1 of 0.31](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) for eight emotions in natural speech. Ours was 0.29 for six in CMU-MOSEI. The data, emotions, and speakers differ, so this shows only that natural speech is hard for both.

### 6.4 What the model may really be learning

- **Portrayal.** Accuracy on acted CREMA-D (76.3%) was more than twice that on natural CMU-MOSEI (31.2%). It is much better at acting than at everyday emotion.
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
2. On natural speech it is wrong about two times in three, and its plain accuracy is below always answering happiness.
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
4. Test an adjustment that makes accuracy more even between men and women.

### 6.9 Conclusion

A trimmed and retrained Whisper model can name portrayed emotion fairly well in acted English speech and poorly, though above chance, in natural speech. It runs on a phone and keeps the voice private. It should be used only for exploratory research until tested against human raters in the people ACT is meant for.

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

**Supplementary Table 2. Full feature list**

| Feature | Number | Named? |
|---|---|---|
| Average of layer 4 | 768 | No |
| Average of layer 5 | 768 | No |
| Average of layer 6 | 768 | No |
| Average of layer 7 | 768 | No |
| Average of layer 8 | 768 | No |

**Supplementary Table 3. Settings tried**

| Setting | Values tried | Chosen | Judged on |
|---|---|---|---|
| Layers used for the average | Each of 12 separately, on unchanged Whisper | 4 to 8 | Development fold of CREMA-D, MELD, RAVDESS |
| Layers trained | None; 5 to 8 | 5 to 8 | Same: average 0.54 to 0.57 |
| Share of the retrained version in a blend with the first | 0, 0.5, 0.75, 1 | 1 | Average development score 0.503, 0.531, 0.550, 0.560 |
| Training length | Scored at 1,000, 2,000, and 3,000 steps | 3,000, as planned | Average development score |

Earlier working scripts, including those not listed, are kept in [`experiments/`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/experiments/README.md).

**Supplementary Table 4. Sensitivity: macro F1 with parts removed or joined**

| Version | CMU-MOSEI | Emo-Emilia | VocalAffectBench | ESD | JL Corpus | CREMA-D unseen actors | RAVDESS |
|---|---|---|---|---|---|---|---|
| WavLM model as used: layers 7 and 10 | 0.295 | 0.474 | 0.508 | 0.621 | 0.742 | 0.736 | 0.627 |
| Layer 7 only | 0.272 | 0.455 | 0.454 | 0.570 | 0.771 | 0.682 | 0.567 |
| Layer 10 only | 0.308 | 0.493 | 0.569 | 0.641 | 0.692 | 0.739 | 0.644 |
| Whisper model alone | 0.295 | 0.441 | 0.579 | 0.596 | 0.665 | 0.758 | 0.673 |
| Both models together | 0.312 | 0.475 | 0.603 | 0.619 | 0.720 | 0.768 | 0.667 |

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
sh retrain.sh ../../act-work data first voice check
```

The [`reproduce/`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/README.md) folder is separate from the website and explains every stage. Results are written to a new folder, so the published models are not changed.

**What we checked.** Packaging the saved weights again gave **files identical to the website's**. Starting the training again gave the same five development scores before any training, and the same loss after the first 100 of 3,000 steps (1.556). The remaining steps were not repeated, so the full training has not been reproduced from start to finish. Retraining on another processor or another version of PyTorch may give a slightly different model, because the order of rounding changes. The commands above that download the data have not been run from start to finish on an empty computer.

Access needs the lab's permission for use beyond reading: see [the terms](https://github.com/ArianaAnderson/act-toolbox/blob/main/LICENSE.md).

## Where everything is

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect natural speech | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_natural_speech.py /home/user/workspace/v2 /home/user/workspace/v2/tested.txt` | `v2/clips.csv, v2/audio/` |
| Collect final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_final_tests.py /home/user/workspace/v2` | `v2/final_tests.csv, v2/final_audio/` |
| Train the first version | `/home/user/workspace/affect` | `sh fin.sh (runs train_affect.py)` | `affect/final/affect.pt` |
| Retrain | `/home/user/workspace/act/voice-sample/affect-training` | `python3 retrain_affect.py /home/user/workspace/crema/wav /home/user/workspace/affect/meldtr/train /home/user/workspace/v2 /home/user/workspace/affect/testclips_path.csv /home/user/workspace/affect/final/affect.pt v1 --steps 3000` | `v2/v1.pt, v2/v1.log` |
| Compare blends with the first version | `/home/user/workspace/act/voice-sample/affect-training` | `python3 blend_affect.py /home/user/workspace/crema/wav /home/user/workspace/affect/meldtr/train /home/user/workspace/v2 /home/user/workspace/affect/testclips_path.csv /home/user/workspace/affect/final/affect.pt /home/user/workspace/v2/v1.pt 0 .5 .75 1` | `v2/blend.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/affect-training` | `python3 export_v2.py /home/user/workspace/v2/v1.pt /home/user/workspace/v2/second_b.pt /home/user/workspace/v2` | `act/voice-sample/affect-models/whisper-v2/` |
| Score the final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 final_voice.py /home/user/workspace/v2 /home/user/workspace/v2/checks.csv` | `act/voice-sample/affect-training/final_voice.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/crema/wav` | CREMA-D, 7,442 WAV files, 16,000 Hz | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) |
| `/home/user/workspace/crema/demo.csv` | CREMA-D actor age, sex, race, ethnicity | Same |
| `/home/user/workspace/affect/meldtr/train` | MELD training sound, 2,550 FLAC files | [Copy on Hugging Face](https://huggingface.co/datasets/ajyy/MELD_audio) |
| `/home/user/workspace/affect/meld` | MELD test sound, 2,610 files | [Copy on Hugging Face](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test) |
| `/home/user/workspace/affect/jl, /home/user/workspace/affect/esd, /home/user/workspace/affect/ravdess` | Acted speech for choices and tests | Links in Section 4.2 |
| `/home/user/workspace/affect/testclips_path.csv` | List of acted development and test clips | [`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv) |
| `/home/user/workspace/v2/audio` | CMU-MOSEI and EARS clips | Remade by `get_natural_speech.py` |
| `/home/user/workspace/v2/clips.csv` | List and labels of those 9,881 clips | Remade by `get_natural_speech.py`; not published, because it names real people's videos |
| `/home/user/workspace/v2/final_audio` | Emo-Emilia and VocalAffectBench | Remade by `get_final_tests.py` |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Retrained, full precision | `/home/user/workspace/v2/v1.pt` | [voice_first_part.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/voice_first_part.pt), 114 MB |
| First version, the starting point | `/home/user/workspace/affect/final/affect.pt` | [affect.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/affect.pt), 114 MB |
| As used on the website, 8-bit | `/home/user/workspace/act/voice-sample/affect-models/whisper-v2/` | [whisper-v2](https://github.com/ArianaAnderson/act-toolbox/tree/main/voice-sample/affect-models/whisper-v2), 65 MB |

The repository was at `/home/user/workspace/act`, a copy of [ArianaAnderson/act-toolbox](https://github.com/ArianaAnderson/act-toolbox). The paths of all models are together in [`reproduce/PATHS.md`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/PATHS.md).

## Reporting guidelines

This paper follows the headings of the outline supplied by Dr. Anderson, and draws on [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) (Collins et al., 2024) and on advice for speech emotion work by [Antoniou et al. (2023)](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) and [Wu et al. (2024)](https://arxiv.org/abs/2402.13018). A full TRIPOD+AI checklist has not been completed. This is not a clinical prediction model. The [MSP-Podcast corpus](https://lab-msp.com/MSP/MSP-Podcast.html), a large set of natural speech, needs an agreement with its owners and was not available to us directly.

## Funding, authorship, and interests

ACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Authors: to be determined.** Contributions and competing interests: to be completed. Written with AI assistance (Perplexity). Draft, not peer reviewed.

## References

1. Antoniou N, Katsamanis A, Giannakopoulos T, Narayanan S. Designing and evaluating speech emotion recognition systems: a reality check case study with IEMOCAP. ICASSP 2023. <https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf>
2. Barrett LF, Adolphs R, Marsella S, Martinez AM, Pollak SD. Emotional expressions reconsidered. Psychological Science in the Public Interest. 2019;20(1):1-68. <https://doi.org/10.1177/1529100619832930>
3. Cao H, Cooper DG, Keutmann MK, Gur RC, Nenkova A, Verma R. CREMA-D: Crowd-sourced Emotional Multimodal Actors Dataset. IEEE Transactions on Affective Computing. 2014;5(4):377-390. <https://doi.org/10.1109/TAFFC.2014.2336244>
4. Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>
5. Eyben F, and others. The Geneva Minimalistic Acoustic Parameter Set (GeMAPS) for voice research and affective computing. IEEE Transactions on Affective Computing. 2016. <https://ieeexplore.ieee.org/document/7160715/>
6. Guo C, Pleiss G, Sun Y, Weinberger KQ. On calibration of modern neural networks. 2017. <https://arxiv.org/abs/1706.04599>
7. James J, Tian L, Watson CI. An open source emotional speech corpus for human robot interaction applications. Interspeech 2018. 2018:2768-2772. <https://doi.org/10.21437/Interspeech.2018-1349>
8. Juslin PN, Laukka P. Communication of emotions in vocal expression and music performance: different channels, same code? Psychological Bulletin. 2003;129(5):770-814. <https://doi.org/10.1037/0033-2909.129.5.770>
9. Livingstone SR, Russo FA. The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS). PLOS ONE. 2018;13(5):e0196391. <https://doi.org/10.1371/journal.pone.0196391>
10. Poria S, Hazarika D, Majumder N, Naik G, Cambria E, Mihalcea R. MELD: a multimodal multi-party dataset for emotion recognition in conversations. ACL 2019. 2019:527-536. <https://doi.org/10.18653/v1/P19-1050>
11. Radford A, Kim JW, Xu T, Brockman G, McLeavey C, Sutskever I. Robust speech recognition via large-scale weak supervision. 2022. <https://arxiv.org/abs/2212.04356>
12. Richter J, Wu YC, Krenn S, and others. EARS: an anechoic fullband speech dataset benchmarked for speech enhancement and dereverberation. 2024. <https://arxiv.org/abs/2406.06185>
13. Schuller B, Vlasenko B, Eyben F, and others. Cross-corpus acoustic emotion recognition: variances and strategies. IEEE Transactions on Affective Computing. 2010;1(2):119-131. <https://doi.org/10.1109/T-AFFC.2010.8>
14. Wu H, Chou HC, Chang KW, and others. EMO-SUPERB: an in-depth look at speech emotion recognition. 2024. <https://arxiv.org/abs/2402.13018>
15. Zadeh A, Liang PP, Poria S, Cambria E, Morency LP. Multimodal language analysis in the wild: CMU-MOSEI dataset and interpretable dynamic fusion graph. ACL 2018. 2018:2236-2246. <https://doi.org/10.18653/v1/P18-1208>
16. Zhao Z, Zhu X, Wang X, and others. Steering language model to stable speech emotion recognition via contextual perception and chain of thought. 2025. <https://arxiv.org/abs/2502.18186>
17. Zhou K, Sisman B, Liu R, Li H. Emotional voice conversion: theory, databases and ESD. Speech Communication. 2022;137:1-18. <https://arxiv.org/abs/2105.14762>
