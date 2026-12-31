# Recognizing emotion from the voice in a web browser: training two small models on public speech and testing them on other recordings

**Draft for Dr. Anderson's review. Not peer reviewed.** Laboratory of Computational Neuropsychology, UCLA. Contact: ariana.anderson.ucla@gmail.com. December 31, 2026. Written with AI assistance (Perplexity). Authors: to be determined.

## Abstract

**Background.** The Auditory Core Test (ACT) records a short sample of speech in a web browser. We built two small models that describe how the voice sounds without the recording leaving the device.

**Methods.** The emotion model estimates shares of anger, disgust, fear, happiness, neutral, and sadness. It joins a fine-tuned part of Whisper with classifiers on an unchanged part of WavLM. Both are transformers with convolution layers in front, not CNNs. It was trained in PyTorch and scikit-learn on 8,441 public clips (CREMA-D and MELD). The arousal model is a logistic regression on seven voice measures, trained on 4,881 CREMA-D clips. We tested the emotion model on 6,358 clips from five public data sets, against the public model ACT used before. We then ran a test, planned in advance, on 1,693 clips of natural speech from YouTube videos (CMU-MOSEI). Intervals allow for clips from one speaker being alike.

**Results.** On ESD, the only one of the five sets not scored during development, balanced accuracy was 72% (95% interval 66 to 77; guessing 25%), 5.5 points above the old model (0.3 to 10.9). The smaller phone version reached 66%, no better than the old model. Accuracy was 71% to 78% on three other acted sets, but 35% on television dialogue (guessing 17%). On natural speech it was 26% (22 to 30; guessing 17%). There, cutting speech into 8-second pieces, as the website does, was no worse than 2.5-second pieces (3.2 points better, 0.3 to 6.3). Retraining with 7,030 clips of natural and improvised speech raised accuracy on new natural speech from 23% to 33%, but lowered it on acted speech by 3.9 points, more than a limit set in advance. By that rule the retrained models should not have been adopted. The lab overrode it after seeing the results, and the website now uses them. Confidence ranked answers usefully, but its size did not carry over between sets. The arousal model still ranked clips on three new sets (AUC 0.69 to 0.91), but called nearly all of them high, including 84% to 100% of neutral clips.

**Conclusions.** The emotion model is useful for acted speech and weak on natural speech, even after retraining. The arousal score depends on the recording and should be compared only within a person, in the same setting. Neither has been tested in people with PTSD, and neither should guide decisions about a person.

## 1. Introduction

Emotional distress can change how a person sounds. In one study of veterans, a classifier separated 52 people with PTSD from 77 without it with an area under the curve (AUC) of 0.95, and the speech of those with PTSD was [slower, more monotonous, and less activated](https://pmc.ncbi.nlm.nih.gov/articles/PMC6602854/) (Marmar et al., 2019). In another, of 141 people, choosing which speech to analyze by its emotional content [raised the AUC from 0.68 to 0.80](https://pmc.ncbi.nlm.nih.gov/articles/PMC11342926/) (Quatieri et al., 2024). A systematic review of [automated speech assessment in psychiatry](https://onlinelibrary.wiley.com/doi/10.1002/lio2.354) covers the wider field (Low et al., 2020).

The Auditory Core Test (ACT) is a set of hearing and speech tests that runs in a web browser. One of them, the Voice Sample, records about a minute of speech. We wanted a description of how the voice sounds that could be studied alongside symptoms. Two needs shaped the work:

1. **Privacy.** Recordings of patients should not leave the device, so the models must be small enough to run in a browser.
2. **Honest evidence.** Emotion models are often tested on new clips from the same collection they learned from. Accuracy usually [falls on other collections](http://ieeexplore.ieee.org/document/5557843/) (Schuller et al., 2010), a problem that [remains with recent large models](https://arxiv.org/abs/2406.07162) (Ma et al., 2024). Study recordings will always be another collection.

We report two models. The **emotion model** gives a share to each of six emotions: anger, disgust, fear, happiness, neutral, and sadness. The **arousal model** gives one number for how activated a voice sounds. We asked:

1. How accurate is each model on speakers and collections it did not learn from?
2. Is the emotion model better than the public model it replaced?
3. What is lost in the smaller version used on phones?
4. Can the model's confidence be trusted?
5. The website cuts speech into 8-second pieces, longer than most training clips. Does this hurt on natural speech?

## 2. Related work

**Speech models.** Large networks trained on many hours of speech can be reused for new tasks. We used two: [Whisper](https://www.semanticscholar.org/paper/a02fbaf22237a1aedacb1320b6007cd70c1fe6ec), trained to turn speech into text (Radford et al., 2022), and [WavLM](https://ieeexplore.ieee.org/document/9814838/), trained to fill in hidden stretches of sound (Chen et al., 2022). What each layer of such a network holds [differs, and one well-chosen layer often does as well as using them all](https://ieeexplore.ieee.org/document/10096149/) (Pasad et al., 2023).

**Natural emotion is harder than acted emotion.** A WavLM model trained on natural podcast speech, the baseline of a [2024 challenge](https://www.isca-archive.org/odyssey_2024/goncalves24_odyssey.html), reports a [macro F1 of 0.31](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) on its test set. On television dialogue, a published sound-only model reached a [weighted F1 of 0.42 over seven emotions, and 0.06 for fear](https://aclanthology.org/P19-1050.pdf) (Poria et al., 2019).

**People find it hard too.** People who only heard the CREMA-D clips [named the intended emotion 40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/) (Cao et al., 2014). For RAVDESS speech the figure was [about 63%](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0196391) (Livingstone and Russo, 2018), and for the JL Corpus [about 70%](https://www.isca-archive.org/interspeech_2018/james18_interspeech.html) on its primary emotions (James et al., 2018). These studies offered different choices, so they are context, not a direct comparison with our results.

**Fairness.** A large study found transformer models were fairly even across sexes, but [not across individual speakers](https://arxiv.org/abs/2203.07378) (Wagner et al., 2023).

**What a label means.** Voices do [carry information about emotion](https://doi.apa.org/doi/10.1037/0033-2909.129.5.770) (Juslin and Laukka, 2003), but the link between expression and feeling [varies between people and settings](https://journals.sagepub.com/doi/10.1177/1529100619832930) (Barrett et al., 2019, writing about faces). Our models estimate how a voice sounds to others, not what a person feels.

## 3. Data

All data were public recordings. No ACT participant was recorded or analyzed.

**Table 1. Data sets**

| Data set | Speech | Used for | Clips used | Speakers | Middle clip length |
|---|---|---|---|---|---|
| [CREMA-D](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/) | 91 US actors, 12 set sentences | Training, both models | 5,891 emotion; 4,881 arousal | 72 | 2.5 s |
| | | Testing | 1,551 emotion; 1,285 arousal | 19 others | 2.5 s |
| [MELD](https://aclanthology.org/P19-1050.pdf) | Scenes from the TV show Friends | Training, emotion model | 2,550 | 153 named characters | 2.8 s |
| | | Testing | 1,076 | Not listed | 2.7 s |
| [ESD](https://arxiv.org/pdf/2105.14762) | English speakers, set sentences, studio | Testing only | 1,715 | 10 | 2.7 s |
| [JL Corpus](https://www.isca-archive.org/interspeech_2018/james18_interspeech.html) | New Zealand actors, set sentences | Testing only | 960 | 4 | 2.1 s |
| [RAVDESS](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0196391) | North American actors, 2 set sentences | Testing only | 1,056 | 24 | 3.7 s |
| [CMU-MOSEI](https://aclanthology.org/P18-1208.pdf) | People speaking freely in YouTube videos | Testing only, piece length | 765 long; 928 short | Not listed; 817 videos | 10.9 s; 3.6 s |

**Labels.** In CREMA-D, ESD, JL Corpus, and RAVDESS, the label is the emotion the speaker was asked to show. In MELD it is what [three raters chose, with fair to moderate agreement (kappa 0.43)](https://aclanthology.org/P19-1050.pdf). ESD and JL Corpus supplied four of the six emotions: anger, happiness, neutral, and sadness. Other emotions, such as surprise and calm, were left out.

In CMU-MOSEI, [three crowd workers rated how strongly each of six emotions was present, from 0 to 3](https://aclanthology.org/P18-1208.pdf) (Zadeh et al., 2018). They watched the video, so faces and words also shaped the labels. We used the highest-rated emotion, or neutral if all were zero. We left out ties and clips where surprise was highest. We used a [public copy](https://huggingface.co/datasets/cairocode/cmu_mosei_wav) that holds 5,245 of the roughly 23,500 clips, and took at most 250 clips per emotion in each length group, at random.

**Table 2. Clips used to train the emotion model**

| | Anger | Disgust | Fear | Happiness | Neutral | Sadness | Total |
|---|---|---|---|---|---|---|---|
| CREMA-D | 1,006 | 1,006 | 1,006 | 1,006 | 861 | 1,006 | 5,891 |
| MELD | 450 | 256 | 244 | 450 | 700 | 450 | 2,550 |

This is about 6.6 hours of speech: 4.2 from CREMA-D and 2.4 from MELD. CREMA-D gives clear examples from many voices, and MELD gives natural pacing and background sound.

**Keeping speakers apart.** The 19 CREMA-D test actors were never used in training. Two overlaps remain. CREMA-D training and test clips share the same 12 sentences, and MELD training and test clips share the same television actors. Results on those two sets may therefore be high.

### 3.1 How long the clips were

Each clip is one spoken sentence or one turn of dialogue, used whole. We did not cut recordings into equal snippets.

**Why the lengths differ.** The sentences have different numbers of words, people speak at different speeds, and some clips have more silence at the ends. An acted sad sentence, for example, may be slower than a happy one. In MELD, a turn can be one word or several sentences, and each was cut from the show at the start and end of the turn. We kept these lengths because cutting or stretching a sentence could change how its emotion sounds.

**How clips of different lengths can be compared.** Each clip is first described many times a second. Those descriptions are then averaged over the clip. A 2-second clip and a 6-second clip both end as the same number of features.

**Table 3. Clip length in seconds, before any cutting**

| Clips | Shortest | 5th percentile | Median | Average | 95th percentile | Longest | Under 2 s | Clips over 8 s | Total hours |
|---|---|---|---|---|---|---|---|---|---|
| CREMA-D, training | 1.3 | 1.8 | **2.5** | 2.5 | 3.5 | 5.0 | 12% | 0 | 4.2 |
| MELD, training | 1.0 | 1.2 | **2.8** | 3.4 | 8.0 | 12.0 | 28% | 125 | 2.4 |
| CREMA-D, test | 1.4 | 1.8 | **2.5** | 2.6 | 3.5 | 4.9 | 11% | 0 | 1.1 |
| MELD, test | 0.1 | 0.7 | **2.7** | 3.5 | 8.1 | 235.1 | 33% | 55 | 1.1 |
| ESD, test | 1.2 | 1.9 | **2.7** | 2.8 | 4.0 | 5.5 | 9% | 0 | 1.3 |
| JL Corpus, test | 1.5 | 1.7 | **2.1** | 2.1 | 2.6 | 3.8 | 36% | 0 | 0.6 |
| RAVDESS, test | 3.1 | 3.2 | **3.7** | 3.7 | 4.4 | 5.3 | 0% | 0 | 1.1 |

- **Typical length.** The median was 2.5 seconds in CREMA-D and 2.8 seconds in MELD training. CREMA-D clips were all 5 seconds or less. MELD varied more.
- **Long clips.** Only MELD had clips over 8 seconds. Part 1 of the emotion model learned from the first 8 seconds of each, which affected 125 training clips. Part 2 used up to 15 seconds, so it heard every training clip in full.
- **Testing.** Every emotion test used at most the first 8 seconds, which cut 55 MELD clips. One MELD test file runs 235 seconds, far longer than one line of dialogue, and is probably a fault in the source. It was kept, and only its first 8 seconds were used.
- **Emotion and length.** Lengths differed a little by emotion. In CREMA-D training, the median ran from 2.3 seconds for happiness to 2.7 for disgust.

The arousal model learned from the same CREMA-D training clips, without disgust and without 4 clips that had too little voice to measure.

### 3.2 Preparing the sound

The same steps were used for every clip in the emotion work:

1. **One channel.** Stereo files were averaged to one channel.
2. **One rate.** Sound was converted to 16,000 samples a second. CREMA-D, MELD, and ESD files already had this rate. JL Corpus files had 44,100 and RAVDESS files 48,000, and were converted with a polyphase filter.
3. **Cut** at 8 seconds, or 15 for training Part 2.

Silence was not trimmed, noise was not removed, and loudness was not evened out. A 2.5-second clip is therefore 40,000 numbers, each giving the air pressure at one instant. Loudness differences between recordings remain, which may help or mislead the models.

ESD is large, so we used a random sample of about 12% of its English clips.

## 4. Methods

**Two versions.** Sections 4.1 to 5.7 describe the first version of the emotion model, which the website used on December 30 and early December 31, 2026. The website now uses a retrained version with the same design. Its training, tests, and the decision to use it are in Section 5.8.

**Table 4. The models at a glance**

| | Emotion model, Part 1 | Emotion model, Part 2 | Arousal model |
|---|---|---|---|
| Type of model | Transformer with 2 convolution layers in front, fine-tuned. Not a CNN | Fixed transformer with 7 convolution layers in front, then logistic regression. Not a CNN | Logistic regression. Not a neural network |
| Starts from | Whisper small.en, layers 1 to 8 | WavLM Large tuned on podcasts, layers 1 to 10 | Nothing pretrained |
| Features (inputs) | 5 sets of 768 numbers from inside Whisper | 2 sets of 1,024 numbers from inside WavLM | 7 named voice measures |
| Outcome (what it learns to predict) | The clip's emotion label, one of six | The same | High arousal (anger, fear, happiness) or low (neutral, sadness) |
| Predicts with | 5 linear classifiers, averaged | 2 logistic regressions, averaged | 1 logistic regression |
| Trained by us | Layers 5 to 8 and the classifiers | The classifiers only | All of it |
| Trained on | CREMA-D and MELD, 8,441 clips | The same | CREMA-D, 4,881 clips |
| Gives | Six shares that add to 1 | Six shares that add to 1 | One score, 0 to 100 |
| Used on | Computers and phones | Computers only | Computers and phones |

On computers, the emotion result is the average of Parts 1 and 2. On phones it is Part 1 alone. The arousal score is always from its own single model.

**The unit of analysis is one clip:** one row of features and one label. **The outcome is the label that came with the public recording.** In CREMA-D it is the emotion the actor was asked to show, and in MELD the emotion that raters chose. It is not a PTSD diagnosis, a symptom score, or what the person felt.

### 4.1 Emotion model

The model has two parts. Each turns the sound into numbers in its own way and gives its own six shares. **The two sets of shares are then averaged.** Neither part uses hand-picked measures such as pitch. Each starts from a network that had already learned from many hours of speech, and we use the numbers inside that network as the description of the voice.

#### Part 1: Whisper, fine-tuned

Whisper does not take the sound wave directly. It takes a **spectrogram**, a picture of how much energy the sound has at each pitch and each moment (Figure 1). Whisper was built on [80 bands, 25-millisecond windows, and 10-millisecond steps](https://arxiv.org/abs/2212.04356) (Radford et al., 2022), and we kept those settings.

![Sound waves and spectrograms of one actor saying the same sentence in anger and in sadness. The angry version is louder, with bright, widely spaced bands. The sad version is quiet and dark.](figures/affect-features.png)

**Figure 1.** One CREMA-D test actor saying "It's eleven o'clock" in anger and in sadness. Top: the sound wave. Bottom: the 80-band spectrogram given to Whisper. Chosen as an illustration, not as evidence of accuracy.

**Table 5. Part 1, from sound to features, for a 2.5-second clip**

| Step | What is done | Size of the result |
|---|---|---|
| 1. Sound | One channel, 16,000 samples a second | 40,000 numbers |
| 2. Slices | Overlapping 25 ms slices (400 samples), one every 10 ms (160 samples), each faded at its edges with a Hann window | 250 slices |
| 3. Frequencies | A 400-point Fourier transform gives the energy at each frequency | 250 x 201 |
| 4. Mel bands | Frequencies are grouped into 80 bands, narrow at low pitch and wide at high pitch, much as hearing works | 250 x 80 |
| 5. Scaling | Logarithm (base 10). Values more than 8 below the clip's highest are raised to that limit. Then add 4 and divide by 4 | 250 x 80 |
| 6. Two convolutions | Each looks at 3 neighboring steps. The second moves 2 steps at a time. Whisper's position values are added | 125 x 768 |
| 7. Layers 1 to 4 | Whisper's own layers, unchanged. Each moment is compared with every other moment in the clip | 125 x 768 |
| 8. Layers 5 to 8 | The same kind of layer, trained further on emotion | 125 x 768 after each |
| 9. Average over time | Taken separately after layers 4, 5, 6, 7, and 8 | **5 sets of 768 features** |
| 10. Classifiers | One for each set, giving six scores | 5 x 6 |
| 11. Average | The five sets of log shares are averaged | **6 scores** |

After step 6, one row of 768 numbers stands for about 20 milliseconds of sound. A longer clip has more rows, but step 9 always gives 768 numbers, so clips of any length can be compared. The average loses the order of events at that point, though layers 1 to 8 have already used it. Whisper normally pads sound to 30 seconds with silence. We removed this padding, so the average covers only the clip.

The 768 numbers have no individual names. They are patterns Whisper found useful for understanding speech, and we cannot say that one is pitch and another is loudness.

Each classifier is linear. Every feature has its training average subtracted and is divided by its training standard deviation. Each emotion's score is then a weighted sum of the 768 features plus a constant, and a softmax turns the six scores into shares that add to 1.

**What was trained.** Layers 5 to 8 hold 28.3 million adjustable numbers, and the five classifiers hold 23,070. The classifiers started from a logistic regression fitted to unchanged Whisper. Layers 1 to 4 and the convolutions were not changed.

#### Part 2: WavLM, unchanged

WavLM takes the sound wave itself, with no spectrogram. We used the first 10 of 24 layers of a [WavLM Large model](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) that others had already tuned to emotion in podcast speech (MSP-Podcast).

**Table 6. Part 2, from sound to features, for a 2.5-second clip**

| Step | What is done | Size of the result |
|---|---|---|
| 1. Sound | One channel, 16,000 samples a second | 40,000 numbers |
| 2. Fixed scaling | Subtract -0.0000828 and divide by 0.0849, the values supplied with the podcast model. The same for every clip, so louder clips stay louder | 40,000 numbers |
| 3. Seven convolutions | Learned filters replace the spectrogram. Together, each output covers 25 ms of sound and moves 20 ms at a time | 124 x 512 |
| 4. Widening | A linear step gives each moment more numbers | 124 x 1,024 |
| 5. Layers 1 to 10 | WavLM's own layers, unchanged | 124 x 1,024 after each |
| 6. Average over time | Taken separately after layers 7 and 10 | **2 sets of 1,024 features** |
| 7. Classifiers | One logistic regression for each set, after scaling each feature by its training average and standard deviation | 2 x 6 |
| 8. Average | The two sets of log shares are averaged | **6 scores** |

Only the two classifiers were trained, which is 12,300 adjustable numbers.

#### Training

**Table 7. Training settings**

| Setting | Part 1 | Part 2 |
|---|---|---|
| Sound | 16,000 samples a second, first 8 seconds | Same, first 15 seconds |
| Method | AdamW, weight decay 0.05 | Logistic regression, C = 0.0003 |
| Learning rate | 0.00002 for layers, 0.0001 for classifiers | |
| Schedule | 100-step warm-up, then a steady decrease | |
| Amount | 3 passes, 16 clips a step, 1,584 steps | Up to 250 rounds of fitting |
| Loss | Weighted cross-entropy, label smoothing 0.1 | Weighted cross-entropy |
| Against overfitting | Dropout 0.2; up to 15% of each clip blanked | L2 penalty |
| Equipment | 2 processor cores, no graphics card | Same |

Each emotion within each data set had equal total weight, so common emotions and the larger data set did not dominate. In Part 1, no clip counted more than 4 times the average.

Other details of Part 1:

- **Loss.** Each of the five classifiers was scored separately, and the five losses were averaged. With label smoothing of 0.1, the target for the right emotion is about 0.92 and for each other emotion about 0.02, which discourages overconfidence.
- **Blanking.** In each pass, one random stretch of up to 15% of each clip was set to zero after layer 4, so no single moment could decide the answer.
- **Batches.** Clips of similar length were grouped, and padding was ignored in the layers and in the averages.
- **Steps.** The learning rate rose over 100 steps, then fell in a straight line to 2% of its peak. Gradients were limited to a length of 1.
- **Stopping.** Training always ran for 3 passes. The last version was used, and the random seed was 0.
- **No added noise.** Clips were not mixed with noise or changed in speed or pitch.

#### Combining the two parts

The shares from the two parts are combined by geometric mean and scaled to add to 1:

- For each emotion: joint value = square root of (share from Part 1 x share from Part 2)
- Final share = joint value / sum of the six joint values

An emotion therefore needs support from both. For example, shares of 0.8 and 0.2 give a joint value of 0.4, not the 0.5 of an ordinary average.

#### Scoring a new recording

Nothing is trained when a new person is recorded. The models are fixed, and the new sound goes through the same steps as the training clips.

1. The browser records with echo cancellation, noise suppression, and automatic volume turned off, then converts the sound to one channel at 16,000 samples a second.
2. The recording is cut into 8-second pieces **that do not overlap**. Sixty seconds gives seven full pieces and one of 4 seconds.
3. Pieces under 2 seconds are skipped. So are silent ones, in which no 0.3-second stretch has a root mean square level above 0.003 (full scale is 1).
4. Each piece is turned into features and given six shares by Part 1 and, on computers, Part 2. The two are combined.
5. The shares are averaged over the pieces, each counting equally. This is the result shown and stored.

There are two sizes of window, and only the small ones overlap.

**Table 8. Windows used for a new recording**

| Window | Length | Starts every | Overlap |
|---|---|---|---|
| Emotion: pieces of the recording | 8 s | 8 s | **None** |
| Inside a piece, Part 1 (spectrogram slices) | 25 ms | 10 ms | 15 ms |
| Inside a piece, Part 2 (learned filters) | 25 ms | 20 ms | 5 ms |
| Arousal: pieces of the recording | 2.5 s | 2.5 s | **None** |
| Inside a piece, arousal (frames) | 40 ms | 10 ms | 30 ms |

The small windows overlap so that a sound falling on the edge of one is caught by the next. The large pieces do not, so every moment counts once. The cost is that a word can be split between two pieces.

The 8-second pieces are about three times as long as a typical training clip. We tested this length on joined clips of up to a minute (Section 5.5) and on natural speech (Section 5.7). In the other tests, each public clip was scored as one piece, using its first 8 seconds.

#### Files for the browser

Everything from the sound wave to the six scores is inside the model files (ONNX format), including the spectrogram. The models were stored with 8-bit numbers, giving downloads of 65 MB for Part 1 and 141 MB for Part 2. Computers use both parts. Phones and tablets use Part 1 only, to save memory. On 50 clips, the packaged and original models chose the same emotion 98% of the time. **Every test result here comes from the packaged files.**

#### Software and training code

The training loop for Part 1 was written by hand in PyTorch. The `Trainer` class in `transformers` was not used. TensorFlow and Keras were not used.

**Table 8a. Main software, with Python 3.14.8**

| Library | Version | What it did |
|---|---|---|
| torch | 2.16.0+cpu | Part 1: network (`nn.Module`), loss, optimizer (`AdamW`), schedule (`LambdaLR`), and gradient limit. Both parts: export with `torch.onnx.export` |
| transformers | 5.27.1 | `WhisperModel`, `WhisperFeatureExtractor`, and `WavLMModel` |
| scikit-learn | 1.10.0 | Part 2 and the starting classifiers of Part 1 (`LogisticRegression`); arousal model (`StandardScaler`, `LogisticRegressionCV`, `GroupKFold`, `GroupShuffleSplit`); scoring |
| numpy, scipy, pandas | 2.5.5, 1.18.1, 3.1.2 | Arrays and random draws; changing the sampling rate; tables |
| soundfile | 0.14.0 | Reading sound files |
| onnx, onnxruntime | 1.24.0, 1.32.0 | Making the 8-bit files (`quantize_dynamic`) and running them in the tests |
| Node.js (not Python) | 20.20.2 | Running the website's code that makes the seven arousal measures |

**Training code:** [`train_affect.py`](../voice-sample/affect-training/train_affect.py) for Part 1, [`train_second.py`](../voice-sample/affect-training/train_second.py) for Part 2, and [`train_arousal.py`](../voice-sample/arousal-model/train_arousal.py) for arousal. All versions are in [`requirements.txt`](../reproduce/requirements.txt).

### 4.2 Arousal model

**This is one model, not an average of two.** It is separate from the emotion model and uses neither Whisper nor WavLM. It is a logistic regression on seven named measures of the voice. Pitch, loudness, and brightness have been used to rate vocal arousal [without training data](http://ieeexplore.ieee.org/document/6823638/) (Bone et al., 2014).

**From sound to measures**

1. **Frames.** Sound at 16,000 samples a second is cut into overlapping 40 ms frames (640 samples), one every 10 ms. A 2.5-second clip has 247 frames.
2. **Loudness** of each frame is its average energy, in decibels below the loudest possible.
3. **Finding speech.** The background is the 10th percentile of frame loudness, and the top is the 95th. A frame counts as speech if it is louder than the background plus 10 dB, with the cutoff kept between 25 and 10 dB below the top. If the top is under -55 dB, the clip is treated as silent.
4. **Finding pitch.** Pitch comes from [the autocorrelation of each speech frame](https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf) (Boersma, 1993), which finds how often the wave repeats, between 75 and 400 Hz. The result is corrected for the shape of the window and refined between samples. A frame is voiced if it matches its own repeat with a strength above 0.5.
5. **Removing errors.** Frames an octave or more from the clip's median pitch are dropped. At least 20 voiced frames are needed.
6. **Brightness** uses a 1,024-point Fourier transform of each voiced frame.
7. **Summary.** The frames are reduced to **seven numbers for each clip** (Table 9).

**Table 9. The seven measures and their part in the score**

| Measure | How it is worked out | Training average | Training SD | Weight |
|---|---|---|---|---|
| Typical pitch | Median pitch of the voiced frames, in semitones above 100 Hz | 9.85 | 6.01 | 0.38 |
| Pitch variation | Standard deviation of pitch over voiced frames, in semitones | 3.29 | 1.21 | 0.19 |
| Pitch change | Average change in pitch between neighboring voiced frames, in percent | 5.54 | 4.77 | -0.09 |
| Loudness variation | Standard deviation of loudness over speech frames, in decibels | 4.46 | 1.38 | 0.78 |
| Loudness change | Average change in loudness between neighboring voiced frames, in decibels | 1.01 | 0.27 | 0.35 |
| Harmonics-to-noise ratio | 10 x log10(r / (1 - r)), where r is how closely the frame repeats, averaged over voiced frames. Low in breathy or hoarse voices | 6.60 | 2.03 | 0.15 |
| Brightness | Energy at 1 to 5 kHz compared with 50 Hz to 1 kHz, in decibels, averaged over voiced frames | -15.27 | 4.57 | 0.30 |

**From measures to score.** Each measure has its training average subtracted and is divided by its training SD. The results are multiplied by the weights and added to 0.32, giving z. The score is 100 / (1 + e^(-z)), from 0 to 100. A positive weight means that more of that measure raises the score. Overlap between the measures means the weights should not be read one at a time.

Average loudness was left out because it depends on the microphone and distance. Pauses were left out because the clips are so short.

**Training.** The model was trained on CREMA-D alone to separate high arousal (anger, fear, happiness) from low (neutral, sadness). Disgust was left out because it fits neither group. The two groups had equal total weight. One of 10 strengths of L2 penalty was chosen, by AUC, in five-fold cross-validation that kept each actor in one fold. The 19 test actors were set aside first.

**On the website.** The recording is cut into 2.5-second pieces, to match the training clips. A shorter last piece is dropped, and so are pieces with too little voice. The score is the average over the pieces: up to 24 in one minute. In training and testing, each clip was scored whole. The website and the training use the same measuring code.

### 4.3 How the design was chosen

These comparisons used development models, which are not the final ones. They show direction only.

**Which layer.** Middle layers carried emotion best. With classifiers trained on unchanged Whisper, average accuracy over a CREMA-D development fold, MELD, and RAVDESS was 0.48 at layer 4 and 0.55 to 0.56 at layers 7 to 9.

**Fine-tuning.** Training layers 5 to 8 raised the same average from 0.54 to 0.57. Almost all of the gain came by the second pass.

**Two parts.** Table 10 is why Part 2 was added: it helped on RAVDESS and the JL Corpus without a clear loss elsewhere. Adding WavLM layer 13 gave no consistent gain, so it was left out to keep the download small.

**Table 10. Development models, balanced accuracy**

| Model | CREMA-D, new speakers | RAVDESS | JL Corpus | MELD |
|---|---|---|---|---|
| Whisper, fine-tuned | 0.77 | 0.65 | 0.70 | 0.35 |
| WavLM layers 7 and 10 | 0.72 | 0.66 | 0.73 | 0.33 |
| **Both** | **0.77** | **0.70** | **0.77** | **0.34** |
| Both, with WavLM layer 13 | 0.77 | 0.71 | 0.76 | 0.35 |

**What this means for the tests.** RAVDESS was used directly to choose settings. Scores on the CREMA-D test speakers, JL Corpus, and MELD test clips were also seen during development. All four may be somewhat high. **ESD is the fairest test.** Its sound was prepared early, but we found no record of it being scored before the design was fixed. This was not registered in advance.

### 4.4 Tests

The measure is **balanced accuracy**: the share of clips named correctly for each emotion, averaged over emotions. Guessing gives 25% with four emotions and 17% with six. For sets with four emotions, the model chose among those four.

We compared four systems on the same clips: both parts (computers), Part 1 alone (phones), Part 2 alone, and the [public model](https://huggingface.co/onnx-community/Speech-Emotion-Classification-ONNX) ACT used first. The public model's [author reports 83.8% accuracy](https://huggingface.co/prithivMLmods/Speech-Emotion-Classification) on its own data. That data overlaps with CREMA-D and RAVDESS, so its results on those two are flattering.

**Uncertainty.** Clips from one speaker are alike, so 95% intervals came from resampling whole speakers 2,000 times. MELD test clips do not name the speaker, so clips were resampled and its intervals are probably too narrow. With 4 speakers in the JL Corpus and 10 in ESD, intervals for those sets are rough. We made no correction for the number of comparisons.

**Confidence.** The model's confidence is its highest share. We measured [expected calibration error](https://arxiv.org/abs/1706.04599) (Guo et al., 2017), the average gap between confidence and accuracy, in 10 equal bins. We also checked whether surer answers were more often right.

**Arousal.** The measure is AUC, where 0.5 is chance and 1.0 is perfect. We also counted how often each emotion was called high (a score of at least 50). Three sets the model had never heard were tested, in addition to the 19 CREMA-D speakers.

**Piece length on natural speech.** We took the 765 CMU-MOSEI clips of at least 8 seconds and cut the same clips three ways: into 8-, 4-, and 2.5-second pieces, without overlap. Pieces that were silent or under 2 seconds were skipped, and the rest were averaged. The main result was balanced accuracy with 8-second pieces minus 2.5-second pieces, on the computer version. We [published the plan and the rule for reading it](https://github.com/ArianaAnderson/act-toolbox/commit/3912035) before scoring any clip: 8 seconds is worse if the whole 95% interval is below 0, no worse if the whole interval is above -5 points, and otherwise the test is inconclusive. Intervals came from resampling whole videos 2,000 times. We also scored 928 clips of 2 to 5 seconds, each as one piece.

Reporting was guided by [TRIPOD+AI](https://www.bmj.com/lookup/doi/10.1136/bmj-2023-078378) (Collins et al., 2024), though this is not a clinical prediction model and a full checklist has not been completed.

## 5. Results

### 5.1 Accuracy

![Bar chart of balanced accuracy for four systems on five test sets. The new computer version is highest on every set. All systems are far lower on MELD.](figures/affect-accuracy.png)

**Figure 2.** Balanced accuracy on each test set. Lines on the bars are 95% intervals. Dashed lines show guessing.

**Table 11. Balanced accuracy (95% interval)**

| Test set | Guessing | New, computers | New, phones | WavLM alone | Old model |
|---|---|---|---|---|---|
| **ESD** | 25% | **72% (66 to 77)** | 66% (61 to 71) | 69% (65 to 73) | 66% (61 to 72) |
| JL Corpus | 25% | 78% (75 to 81) | 73% (70 to 78) | 75% (69 to 80) | 63% (52 to 74) |
| CREMA-D, new speakers | 17% | 78% (74 to 82) | 77% (74 to 81) | 73% (69 to 77) | 62% (59 to 65)* |
| RAVDESS | 17% | 71% (66 to 75) | 67% (63 to 71) | 66% (60 to 72) | 56% (52 to 61)* |
| MELD, TV dialogue | 17% | 35% (32 to 38) | 34% (31 to 38) | 32% (29 to 36) | 23% (20 to 26) |

\* Flattering, because the old model learned from many of these clips.

All systems beat guessing on every set. Accuracy on television dialogue was about half that on acted speech.

### 5.2 New model against old

**Table 12. Differences on the same clips, in percentage points (95% interval)**

| Test set | New, computers, minus old | Speakers better | New, phones, minus old | Computers minus phones |
|---|---|---|---|---|
| **ESD** | **5.5 (0.3 to 10.9)** | 7 of 10 | -0.4 (-6.4 to 5.0) | 5.9 (3.5 to 7.9) |
| JL Corpus | 14.7 (2.8 to 24.0) | 3 of 4 | 10.3 (-1.1 to 21.3) | 4.4 (2.7 to 6.5) |
| CREMA-D | 16.2 (11.2 to 21.3) | 18 of 19 | 15.4 (11.0 to 20.2) | 0.7 (-0.7 to 2.2) |
| RAVDESS | 14.1 (9.5 to 18.4) | 20 of 24 | 10.2 (5.9 to 14.6) | 3.9 (1.7 to 5.8) |
| MELD | 12.1 (8.2 to 16.0) | Not listed | 11.4 (7.4 to 15.4) | 0.7 (-1.7 to 3.2) |

The computer version was better than the old model on all five sets. On ESD, the fairest test, the gain was small, and its interval nearly reached zero. **The phone version was no better than the old model on ESD.** Compared with the phone version, the computer version gained 4 to 6 points on ESD, the JL Corpus, and RAVDESS, and showed no clear gain on the two sets that supplied the training speech.

### 5.3 Which emotions were confused

![Three grids showing what the model called each emotion in ESD, CREMA-D, and MELD. In ESD, 30% of happy clips were called angry.](figures/affect-confusion.png)

**Figure 3.** What the computer version called each emotion, as a percentage of clips with that label.

**Table 13. Share of each emotion found, computer version (old model in brackets)**

| Emotion | ESD | JL Corpus | CREMA-D | RAVDESS | MELD |
|---|---|---|---|---|---|
| Anger | 97% (49%) | 93% (48%) | 88% (49%) | 84% (26%) | 44% (7%) |
| Disgust | | | 79% (88%) | 73% (76%) | 28% (37%) |
| Fear | | | 60% (43%) | 89% (52%) | 22% (26%) |
| Happiness | 49% (63%) | 82% (63%) | 78% (60%) | 36% (26%) | 39% (21%) |
| Neutral | 80% (73%) | 69% (53%) | 94% (58%) | 73% (67%) | 39% (2%) |
| Sadness | 62% (81%) | 67% (88%) | 69% (74%) | 67% (93%) | 37% (44%) |

- **Anger was found well but overcalled.** On ESD, 30% of happy clips were called angry, and only 63% of clips called angry were labeled angry.
- **Happiness did not carry over evenly:** 78% was found in CREMA-D, but 49% in ESD and 36% in RAVDESS.
- **Fear varied most:** 89% in RAVDESS, 60% in CREMA-D, where a quarter was called sad, and 22% in television dialogue.
- **The new model found less sadness than the old one in all five sets.** The old model called many clips sad, so part of this is a trade against false alarms.

### 5.4 Can its confidence be trusted?

![Two line charts. Left: accuracy is higher than confidence for the four acted sets and close to it for MELD. Right: accuracy falls as less certain clips are included.](figures/affect-confidence.png)

**Figure 4.** Left: how often the computer version was right at each level of confidence. Points on the dashed line would mean perfect calibration. Groups with fewer than 20 clips are not shown. Right: accuracy when only its surest answers are kept.

**Table 14. Confidence and accuracy, computer version**

| Test set | Average confidence | Clips correct | Calibration error | Correct, surer half | Correct, less sure half |
|---|---|---|---|---|---|
| ESD | 53% | 71% | 0.18 | 86% | 57% |
| JL Corpus | 56% | 78% | 0.21 | 86% | 69% |
| CREMA-D | 55% | 78% | 0.23 | 90% | 66% |
| RAVDESS | 51% | 70% | 0.20 | 88% | 53% |
| MELD | 39% | 38% | 0.03 | 50% | 26% |

Surer answers were more often right in every set. The size of the number did not carry over: on acted speech the model was right more often than its confidence implied, while on television dialogue the two matched. **A share of 60% is therefore not a 60% chance of being right.**

The old model failed the other way. On television dialogue its average confidence was 83%, and it was right on 19% of clips.

### 5.5 Speakers, sex, and length of speech

**Speakers differed a great deal.** Balanced accuracy ranged from 54% to 86% across ESD speakers, 62% to 94% in CREMA-D, and 42% to 92% in RAVDESS, though each speaker has few clips.

**Women's speech was named correctly somewhat more often,** by 4 points in ESD (95% interval -6 to 15), 4 in CREMA-D (-4 to 10), and 7 in RAVDESS (-1 to 16). None of these is clear on its own. The gap was 5 points in the JL Corpus, but with two women and two men this says little about women and men in general.

**Clip length, within these short clips, had no consistent effect** (Table 15).

**Table 15. Balanced accuracy by clip length, computer version (median length in brackets)**

| Test set | Shortest third | Middle third | Longest third |
|---|---|---|---|
| ESD | 70% (2.2 s) | 69% (2.7 s) | 74% (3.4 s) |
| JL Corpus | 79% (1.8 s) | 76% (2.1 s) | 79% (2.4 s) |
| CREMA-D | 78% (2.1 s) | 78% (2.5 s) | 76% (3.0 s) |
| RAVDESS | 61% (3.4 s) | 73% (3.7 s) | 69% (4.0 s) |
| MELD | 35% (1.4 s) | 35% (2.7 s) | 32% (5.4 s) |

Joining each speaker's clips for one emotion, up to a minute, did help: 82% on ESD, 88% on the JL Corpus, 96% on CREMA-D, and 77% on RAVDESS. This is an easier task than real speech, because the emotion never changes.

### 5.6 Arousal model

**Table 16. Arousal model on new speakers and new recordings**

| Test set | Clips | AUC (95% interval) | AUC within a person | Average score: anger | Average score: sadness | Neutral clips called high |
|---|---|---|---|---|---|---|
| CREMA-D, new speakers | 1,285 | 0.81 (0.78 to 0.84) | 0.84 | 81 | 30 | 29% |
| ESD | 1,715 | 0.77 (0.72 to 0.82) | 0.82 | 95 | 86 | 100% |
| JL Corpus | 960 | 0.91 (0.83 to 0.97) | 0.92 | 90 | 64 | 84% |
| RAVDESS | 861 | 0.69 (0.67 to 0.72) | 0.74 | 94 | 88 | 97% |

**The ranking carried over, but the level did not.** Within one set, high-arousal clips usually scored above low ones. But outside CREMA-D nearly every clip scored high, including 84% to 98% of sad ones. In CREMA-D itself, only 41% of fear was called high.

Most of the shift came from one measure: how much loudness varies. It has the largest weight in the model and was much larger in the other sets. A likely reason is background noise, which fills the quiet parts of speech in noisier recordings and hides how much loudness really falls. We did not test this directly.

### 5.7 Piece length on natural speech

**Table 17. Balanced accuracy on natural speech, CMU-MOSEI (95% interval; guessing 17%)**

| Speech | Clips | Computers | Phones |
|---|---|---|---|
| Long clips, 8-second pieces | 765 | **26% (22 to 30)** | 24% (20 to 29) |
| Same clips, 4-second pieces | 765 | 23% (20 to 27) | 22% (19 to 26) |
| Same clips, 2.5-second pieces | 765 | 23% (20 to 26) | 22% (19 to 26) |
| Short clips, 2 to 5 seconds, whole | 928 | 25% (22 to 28) | 23% (20 to 26) |

**Eight-second pieces were no worse.** On computers they were 3.2 points better than 2.5-second pieces (95% interval 0.3 to 6.3), which meets the rule set in advance. On phones the difference was 1.9 points (-0.9 to 4.8), which also meets it.

**The gain itself is small and uncertain.** Most of it came from disgust, with only 24 clips, and sadness. The plain share of clips named correctly hardly moved (26.5% against 26.0%), and neither did the average AUC (0.61 for both). Shorter pieces mainly made the model answer neutral more often: 68% of clips, against 51%.

**Accuracy on natural speech was low, whatever the length.** Always answering neutral would have been right on 25% of the long clips, about as often as the model.

**Table 18. Long clips, 8-second pieces, computer version**

| Label | Clips | Named correctly | AUC against all others |
|---|---|---|---|
| Anger | 100 | 45% | 0.65 |
| Disgust | 24 | 21% | 0.56 |
| Fear | 41 | 10% | 0.55 |
| Happiness | 250 | 7% | 0.59 |
| Neutral | 188 | 56% | Not calculated |
| Sadness | 162 | 16% | 0.69 |

Over half of happy and sad clips were called neutral, and 20% of happy clips were called angry.

**Weak labels explain only part of this.** In a check added after we saw the results, we kept neutral clips and those whose top emotion was rated at least 1, "weakly present", on average. On these 437 clips, balanced accuracy was 33% with 8-second pieces and 28% with 2.5-second pieces.

### 5.8 Retraining with natural speech

We then tried to fix this weakness. "First version" below means the models described so far. The [plan](../voice-sample/affect-training/IMPROVEMENT_PLAN.md), the final tests, and the rule for changing the website were published before training.

**New training data.** We added 5,800 clips from CMU-MOSEI's own training split and 1,230 pieces of improvised speech from 92 of the 107 speakers in [EARS](https://github.com/facebookresearch/ears_dataset) (Richter et al., 2024). All 817 videos used in Section 5.7 were left out. CREMA-D and MELD stayed in.

**Training.** Part 1 started from the first version. Clips were drawn at random by data set (CREMA-D 25%, MELD 25%, CMU-MOSEI 35%, EARS 15%), then evenly by emotion, for 3,000 steps of 16 clips. Up to 5 seconds of each clip was used, at a random loudness. For CMU-MOSEI, half of the answer was the top emotion, and half was shared among all emotions in proportion to the ratings. Other settings were as in Section 4.1. In Part 2, only the classifiers were fitted again, this time in PyTorch (`optim.LBFGS`, up to 250 rounds), because half-shared answers cannot be given to scikit-learn's `LogisticRegression`. The code is in [`retrain_affect.py`](../voice-sample/affect-training/retrain_affect.py) and [`choose_second.py`](../voice-sample/affect-training/choose_second.py), and each step is listed in the [Whisper](papers/WHISPER_VOICE_EMOTION.md) and [WavLM](papers/WAVLM_VOICE_EMOTION.md) papers. Choices were made on five development sets: other CMU-MOSEI videos, 15 other EARS speakers, RAVDESS, the JL Corpus, and MELD test clips.

**Final tests.** Three sets had never been scored: CMU-MOSEI's own test split without the 817 videos (1,043 clips from 325 videos); English clips from [Emo-Emilia](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia), real-world recordings whose labels were suggested by machine and [checked by at least two experts](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia) (Zhao et al., 2025); and [VocalAffectBench](https://huggingface.co/datasets/besimple-ai/vocal-affect-bench), longer performed clips. Clips labeled surprise were left out. Each was scored once.

**Table 19. First and retrained models, computer version, balanced accuracy (95% interval)**

| Test | Guessing | First version | Retrained | Change in points (95% interval) |
|---|---|---|---|---|
| CMU-MOSEI, natural, 1,043 clips | 17% | 23% (20 to 26) | 33% (29 to 37) | +10.6 (6.6 to 14.3) |
| Emo-Emilia, real-world, 600 clips | 17% | 47% (43 to 51) | 52% (48 to 55) | +4.8 (1.1 to 8.6) |
| VocalAffectBench, performed, 240 clips | 17% | 53% (47 to 58) | 63% (57 to 69) | +10.4 (5.1 to 16.1) |
| ESD, acted | 25% | 72% (66 to 77) | 64% (58 to 70) | -7.5 (-12.0 to -3.3) |
| JL Corpus, acted | 25% | 78% (75 to 81) | 72% (64 to 84) | -5.3 (-11.1 to 3.5) |
| CREMA-D held-out speakers, acted | 17% | 78% (75 to 82) | 77% (74 to 81) | -0.9 (-2.4 to 0.6) |
| RAVDESS, acted | 17% | 71% (66 to 75) | 69% (64 to 74) | -1.7 (-5.1 to 1.8) |

**Table 20. First and retrained models, phone version**

| Test | Guessing | First version | Retrained | Change in points (95% interval) |
|---|---|---|---|---|
| CMU-MOSEI, natural, 1,043 clips | 17% | 21% (18 to 24) | 31% (27 to 35) | +9.9 (6.2 to 13.6) |
| Emo-Emilia, real-world, 600 clips | 17% | 52% (48 to 55) | 50% (46 to 53) | -2.3 (-5.9 to 1.4) |
| VocalAffectBench, performed, 240 clips | 17% | 48% (43 to 54) | 61% (56 to 66) | +12.5 (6.4 to 18.3) |
| ESD, acted | 25% | 66% (61 to 71) | 62% (57 to 67) | -3.7 (-7.3 to -0.5) |
| JL Corpus, acted | 25% | 73% (70 to 78) | 67% (56 to 81) | -6.3 (-14.6 to 3.0) |
| CREMA-D held-out speakers, acted | 17% | 77% (74 to 81) | 76% (73 to 80) | -1.1 (-3.1 to 1.0) |
| RAVDESS, acted | 17% | 67% (63 to 71) | 70% (65 to 74) | +3.1 (-0.1 to 6.1) |

Intervals resample whole videos, recordings, or speakers. VocalAffectBench does not name speakers, so each clip was treated as separate.

**Neither version met every rule.**

| Rule | Computers | Phones |
|---|---|---|
| 1. Average gain on CMU-MOSEI and Emo-Emilia is above 0 | **Met:** +7.7 points (4.9 to 10.3) | **Met:** +3.8 points (1.2 to 6.4) |
| 2. Neither of those falls by more than 2 points | **Met** | **Not met:** Emo-Emilia fell 2.3 |
| 3. The four acted sets fall by 3 points or less on average | **Not met:** they fell 3.9 | **Met:** they fell 2.0 |

**Table 21. Share of each emotion found, first version to retrained, computer version**

| Emotion | CMU-MOSEI | Emo-Emilia | VocalAffectBench | ESD |
|---|---|---|---|---|
| Anger | 18% to 11% | 93% to 84% | 85% to 78% | 97% to 99% |
| Disgust | 23% to 29% | 21% to 9% | 35% to 25% | - |
| Fear | 2% to 34% | 22% to 20% | 33% to 38% | - |
| Happiness | 7% to 49% | 46% to 88% | 35% to 93% | 49% to 39% |
| Neutral | 58% to 37% | 48% to 48% | 50% to 55% | 80% to 77% |
| Sadness | 27% to 39% | 52% to 62% | 78% to 90% | 62% to 43% |

Natural speech improved because far fewer happy and fearful clips were called neutral. Anger was found less often there, and acted sadness was missed more often. CMU-MOSEI was in both training and testing. It does not name its speakers, so some people may appear in both, and its gain may be somewhat high. Emo-Emilia, which was not used in training, gained less (4.8 points on computers).

**The rule was overridden.** Under the published rule, the website should have kept the first version. After seeing these results, the lab chose to use the retrained models anyway, on computers and phones, from December 31, 2026. The lab prefers models that do better on natural speech, and the retrained models did (CMU-MOSEI). This was a judgment made after the results were known, not a finding that they passed. It has costs:

- On acted speech they are less accurate than the first version. On ESD they reached 64% on computers and 62% on phones, no better than the public model ACT used first (66%, Table 11).
- On phones, the gain on natural speech was seen in CMU-MOSEI but not in Emo-Emilia.
- They recognized only 37% of neutral clips in CMU-MOSEI, down from 58%, so they more often name an emotion that raters did not.
- The checks in Sections 5.3 to 5.5 and 5.7 (confidence, speakers and sex, length of speech, and 8-second pieces) were made on the first version. Speakers, sex, confidence, and length have since been checked on the retrained models, in the [Whisper](papers/WHISPER_VOICE_EMOTION.md) and [WavLM](papers/WAVLM_VOICE_EMOTION.md) papers.

## 6. Discussion

**The emotion model works on acted speech from strangers.** The first version named about 7 in 10 clips correctly on four acted sets, three of which it did not learn from, and was better than the model it replaced. The fairest test suggests a modest gain rather than the larger ones seen on sets we had looked at during development.

**It is weak on natural speech.** By balanced accuracy the first version was right about 1 time in 3 on television dialogue and 1 time in 4 on YouTube speech, where guessing gives 1 in 6. Asking someone to describe their day is closest to the YouTube speech, so that is the better guide to what the Voice Sample will deliver. The retrained version was right about 1 time in 3 there. It says "neutral" less often, but it also names emotions in speech that raters called neutral.

**The 8-second limit is not the problem.** Shorter pieces did not help. The likelier causes are training on acted and scripted speech, and natural emotion being milder and harder to label from sound alone. Section 5.8 supports the first: training on natural speech raised accuracy on it by about 10 points. It also shows a trade. The same small model lost some skill on acted speech, and at 33% it is still wrong about two times in three.

**We did not follow our own rule.** The limit on losses was set in advance to guard against choosing by hope. Using the retrained models despite it favors the kind of speech ACT collects, at a known cost on acted speech. Readers should give the decision less weight than a passed test. A new test on untouched data is needed to settle it.

**Computer and phone results should not be mixed.** In the first version, phones lost about 4 to 6 points on new recordings. A change between a visit on a phone and one on a computer could come from the device. ACT stores which version was used.

**Percentages need care.** A high share means the model is surer, but not by a known amount. The best use is to compare a person with themselves, under the same conditions.

**The arousal score carries the room with it.** Testing only on new speakers from the same collection, as we first did, hid this problem. The level means nothing outside CREMA-D, and only comparisons within a person, in the same room and on the same device, are defensible. A better model would use measures that noise affects less, or adjust for background noise, and would learn from several collections. Quatieri et al. (2024) [put loudness on each person's own scale first](https://pmc.ncbi.nlm.nih.gov/articles/PMC11342926/), which may help here too.

**Meaning for PTSD research.** These results show how the models handle labeled public recordings. They say nothing yet about PTSD. Reduced expression in PTSD could look like neutral or sad speech to a model like this, and that would not show what a person feels.

### 6.1 Limits

- The website uses retrained models that did not pass the rule published for them (Section 5.8).
- No one with PTSD, or any other patient, was tested.
- No test was set up to cover phone microphones or home recordings, or used a language other than English. The equipment behind the YouTube videos is unknown.
- Training clips were short, usually 2 to 4 seconds. The natural-speech test of 8-second pieces used clips with a middle length of 11 seconds, usually one or two pieces, not one-minute recordings.
- The natural-speech test used part of CMU-MOSEI, had few disgust and fear clips, and had labels shaped by faces and words as well as voice.
- Labels are what a speaker was asked to show or what raters heard, not what anyone felt.
- In the first tests, four of the six emotion test sets were seen during development.
- MELD does not name its test speakers, and it shares actors with training.
- The JL Corpus has 4 speakers and ESD has 10.
- Race, ethnicity, age, and accent were not examined.
- The model must choose one of six emotions. It cannot say that none fits, or show mixed feelings such as grief with anger.
- WavLM had already learned from podcast speech we did not have and could not check for overlap.
- The development comparisons used slightly different models from the final ones.

### 6.2 Next steps

1. Compare the models with trained human raters on ACT recordings, collected with consent and ethics approval.
2. Test repeatability: the same person, twice, on the same device and on different ones.
3. Rebuild the arousal model on several collections, with noise added in training.
4. Retrain with a larger natural set, such as MSP-Podcast, and test once on a set kept untouched. Those used in Section 5.8 can no longer serve. Candidates are listed in [`DATASETS.md`](../voice-sample/affect-training/DATASETS.md).
5. Only then, ask whether either measure adds anything to symptom scales in PTSD.

## 7. Ethics and responsible use

Only public recordings were used. In ACT, recordings are analyzed on the participant's device and are not uploaded. Both measures are labeled exploratory and are for research only. They must not be used to diagnose, screen, judge truthfulness, or make decisions about a person's care, benefits, or work.

Several sources limit commercial use, and MELD comes from a copyrighted television show. The [license table](../voice-sample/affect-training/README.md#licenses) lists the terms. These should be reviewed before wider release.

## 8. Emotion in the words

ACT also estimates emotion from the transcript of the Voice Sample, with a separate language model. **It is RoBERTa base, a transformer, not a CNN,** with 12 layers. Layers 7 to 12 and the last step were trained in PyTorch for 1,500 steps of 32 texts (AdamW, learning rate 0.00002, cross-entropy with label smoothing 0.1). Every step is in the [words paper](papers/EMOTION_IN_WORDS.md). It began as a [public model](https://huggingface.co/SamLowe/roberta-base-go_emotions) of Reddit comments. On December 31, 2026 we trained it further on descriptions of personal events, transcripts of natural speech, Reddit comments, and television lines, under the [same published plan](../voice-sample/affect-training/IMPROVEMENT_PLAN.md) as Section 5.8. It met every rule and replaced the public model.

**Table 22. Emotion in the words, balanced accuracy (95% interval)**

| Text | Number | Guessing | Old model | New model | Change in points (95% interval) |
|---|---|---|---|---|---|
| crowd-enVENT: people describing an event in their life | 1,042 | 14% | 43% (40 to 47) | 71% (67 to 74) | +27.3 (23.8 to 30.7) |
| CMU-MOSEI: transcripts of people talking in videos | 1,602 | 14% | 23% (20 to 26) | 26% (23 to 29) | +3.0 (-0.1 to 5.9) |
| BRIGHTER: English social media posts | 1,382 | 17% | 41% (38 to 44) | 51% (48 to 54) | +10.4 (7.5 to 13.4) |
| ISEAR: people describing a time they felt an emotion | 5,182 | 20% | 34% (33 to 35) | 69% (68 to 71) | +35.2 (33.8 to 36.5) |
| MELD: single lines from a TV show | 2,610 | 14% | 27% (26 to 29) | 42% (39 to 45) | +14.8 (12.0 to 17.7) |

**Transcripts of natural speech remain the weak spot.** On CMU-MOSEI the gain was small and could be zero. The new model also names an emotion more readily: it recognized 27% of neutral passages there, where the old one recognized 75%. **An emotion shown for ordinary talk may not be real.** Training details and limits are [reported separately](../voice-sample/word-emotion/README.md).

## 9. Data and code

Everything needed to check this paper is in the [ACT repository](https://github.com/ArianaAnderson/act-toolbox), except the recordings, which must be downloaded from their owners.

- Training clips by name: [`training_clips.csv`](../voice-sample/affect-training/training_clips.csv)
- Every model's answer for the 6,358 clips in the five main test sets: [`test_predictions.csv`](../voice-sample/affect-training/test_predictions.csv)
- Training, testing, and analysis code: [`affect-training/`](../voice-sample/affect-training/README.md) and [`arousal-model/`](../voice-sample/arousal-model/README.md)
- Clip lengths: [`clip_lengths.json`](../voice-sample/affect-training/clip_lengths.json), made by [`clip_lengths.py`](../voice-sample/affect-training/clip_lengths.py)
- Natural-speech test: [`natural_speech.json`](../voice-sample/affect-training/natural_speech.json), made by [`check_natural_speech.py`](../voice-sample/affect-training/check_natural_speech.py). Totals only, because the clips come from real people's videos
- Retraining test: [`final_voice.json`](../voice-sample/affect-training/final_voice.json), made by [`final_voice.py`](../voice-sample/affect-training/final_voice.py). Totals only
- Words model: [`word-emotion/`](../voice-sample/word-emotion/README.md) and its results, [`final_words.json`](../voice-sample/word-emotion/final_words.json)
- Results: [`paper_results.json`](../voice-sample/affect-training/paper_results.json), [`results.json`](../voice-sample/affect-training/results.json), and [`other_speech.json`](../voice-sample/arousal-model/other_speech.json)

**Funding.** ACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Competing interests.** To be completed by the authors.

## References

1. Barrett LF, Adolphs R, Marsella S, Martinez AM, Pollak SD. Emotional expressions reconsidered. Psychological Science in the Public Interest. 2019;20(1):1-68. <https://doi.org/10.1177/1529100619832930>
2. Boersma P. Accurate short-term analysis of the fundamental frequency and the harmonics-to-noise ratio of a sampled sound. Proceedings of the Institute of Phonetic Sciences. 1993;17:97-110. <https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf>
3. Bone D, Lee CC, Narayanan S. Robust unsupervised arousal rating. IEEE Transactions on Affective Computing. 2014;5(2):201-213. <https://doi.org/10.1109/TAFFC.2014.2326393>
4. Cao H, Cooper DG, Keutmann MK, Gur RC, Nenkova A, Verma R. CREMA-D: Crowd-sourced Emotional Multimodal Actors Dataset. IEEE Transactions on Affective Computing. 2014;5(4):377-390. <https://doi.org/10.1109/TAFFC.2014.2336244>
5. Chen S, Wang C, Chen Z, and others. WavLM: Large-scale self-supervised pre-training for full stack speech processing. IEEE Journal of Selected Topics in Signal Processing. 2022;16(6):1505-1518. <https://doi.org/10.1109/JSTSP.2022.3188113>
6. Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>
7. Goncalves L, Salman AN, Naini AR, and others. Odyssey 2024 speech emotion recognition challenge: dataset, baseline framework, and results. Odyssey 2024. 2024:247-254. <https://doi.org/10.21437/odyssey.2024-35>
8. Guo C, Pleiss G, Sun Y, Weinberger KQ. On calibration of modern neural networks. 2017. <https://arxiv.org/abs/1706.04599>
9. James J, Tian L, Watson CI. An open source emotional speech corpus for human robot interaction applications. Interspeech 2018. 2018:2768-2772. <https://doi.org/10.21437/Interspeech.2018-1349>
10. Juslin PN, Laukka P. Communication of emotions in vocal expression and music performance: different channels, same code? Psychological Bulletin. 2003;129(5):770-814. <https://doi.org/10.1037/0033-2909.129.5.770>
11. Livingstone SR, Russo FA. The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS). PLOS ONE. 2018;13(5):e0196391. <https://doi.org/10.1371/journal.pone.0196391>
12. Low DM, Bentley KH, Ghosh SS. Automated assessment of psychiatric disorders using speech: a systematic review. Laryngoscope Investigative Otolaryngology. 2020;5(1):96-116. <https://doi.org/10.1002/lio2.354>
13. Ma Z, Chen M, Zhang H, and others. EmoBox: multilingual multi-corpus speech emotion recognition toolkit and benchmark. Interspeech 2024. 2024:1580-1584. <https://doi.org/10.21437/Interspeech.2024-788>
14. Marmar CR, Brown AD, Qian M, and others. Speech-based markers for posttraumatic stress disorder in US veterans. Depression and Anxiety. 2019;36(7):607-616. <https://doi.org/10.1002/da.22890>
15. Pasad A, Shi B, Livescu K. Comparative layer-wise analysis of self-supervised speech models. ICASSP 2023. 2023:1-5. <https://doi.org/10.1109/ICASSP49357.2023.10096149>
16. Poria S, Hazarika D, Majumder N, Naik G, Cambria E, Mihalcea R. MELD: a multimodal multi-party dataset for emotion recognition in conversations. ACL 2019. 2019:527-536. <https://doi.org/10.18653/v1/P19-1050>
17. Quatieri TF, Wang J, Williamson JR, and others. An emotion-driven vocal biomarker-based PTSD screening tool. IEEE Open Journal of Engineering in Medicine and Biology. 2024;5:621-626. <https://doi.org/10.1109/OJEMB.2023.3284798>
18. Radford A, Kim JW, Xu T, Brockman G, McLeavey C, Sutskever I. Robust speech recognition via large-scale weak supervision. 2022. <https://arxiv.org/abs/2212.04356>
19. Richter J, Wu YC, Krenn S, and others. EARS: an anechoic fullband speech dataset benchmarked for speech enhancement and dereverberation. 2024. <https://arxiv.org/abs/2406.06185>
20. Schuller B, Vlasenko B, Eyben F, and others. Cross-corpus acoustic emotion recognition: variances and strategies. IEEE Transactions on Affective Computing. 2010;1(2):119-131. <https://doi.org/10.1109/T-AFFC.2010.8>
21. Wagner J, Triantafyllopoulos A, Wierstorf H, and others. Dawn of the transformer era in speech emotion recognition: closing the valence gap. IEEE Transactions on Pattern Analysis and Machine Intelligence. 2023;45(9):10745-10759. <https://arxiv.org/abs/2203.07378>
22. Zadeh A, Liang PP, Poria S, Cambria E, Morency LP. Multimodal language analysis in the wild: CMU-MOSEI dataset and interpretable dynamic fusion graph. ACL 2018. 2018:2236-2246. <https://doi.org/10.18653/v1/P18-1208>
23. Zhao Z, Zhu X, Wang X, and others. Steering language model to stable speech emotion recognition via contextual perception and chain of thought. 2025. <https://arxiv.org/abs/2502.18186>
24. Zhou K, Sisman B, Liu R, Li H. Emotional voice conversion: theory, databases and ESD. Speech Communication. 2022;137:1-18. <https://arxiv.org/abs/2105.14762>
