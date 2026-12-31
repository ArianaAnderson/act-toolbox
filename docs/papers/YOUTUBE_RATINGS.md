# Does Training on YouTube Text Rated Good or Bad Improve a Model That Names Emotions? Development and Testing

ACT Toolbox, Laboratory of Computational Neuropsychology, UCLA. Draft of December 31, 2026. **Not peer reviewed.**

One of five papers. Four describe the models ACT uses: [Whisper voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WHISPER_VOICE_EMOTION.md), [WavLM voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WAVLM_VOICE_EMOTION.md), [voice arousal](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md), and [emotion in the words](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md). The fifth tests [training on YouTube ratings](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md), which was not adopted.

**This is a companion to the [words paper](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md), not an independent study.** It uses the same starting model, emotion training text, and five emotion test sets, and that paper summarizes these results in Section 5.11. The two should not be submitted as if they were separate evidence.

## 2. Abstract

**Background.** Text labeled with an emotion is scarce. Text rated good or bad is plentiful, much of it from YouTube. ACT uses a small language model to name seven emotions in what a person says.

**Objective.** To test whether adding YouTube text rated good, bad, or neither helps that model name emotions.

**Methods.** The plan and the rule for replacing the present model were published first. Two new RoBERTa models (transformers, not CNNs) were trained in PyTorch like the present one, with one-fifth of the training draws taken from an added source: comments under YouTube videos, rated mostly by an AI, or transcripts of spoken YouTube opinions, rated by people. A rating counted toward a group of emotions: good for happiness; bad for anger, disgust, fear, and sadness; neither for neutral and surprise. All three models were scored once on 11,818 texts in five emotion sets and 6,430 rated texts. Intervals resampled whole writers, videos, or conversations where these were known.

**Results.** Neither source improved emotion naming. Average balanced accuracy on the three deciding sets changed by -0.9 points with comments (-1.9 to 0.1) and -0.6 with spoken opinions (-1.5 to 0.4). Both models told good from bad better than the present one. The largest gain was 13.1 points, for the spoken model on text from its own source. Most spoken passages (8,100 of 9,329) had already been used to teach emotions. Of those rated neither, only 38% had an emotion label of neutral or surprise.

**Conclusions.** In this design, good or bad ratings taught good or bad, not which emotion. The website model was not changed. Each model was trained once, and the five emotion sets had been used once before, so small effects in either direction remain possible.

## 3. Introduction

### 3.1 Scientific background

Whether a feeling is pleasant is only part of what makes it that feeling. In the [circumplex model](https://doi.org/10.1037/h0077714) (Russell, 1980), feelings are arranged in a circle by how pleasant and how activated they are. Anger, fear, disgust, and sadness are all unpleasant. A rating of "bad" cannot tell them apart.

### 3.2 Existing approaches

- **Learning both tasks together.** One study trained a network on sentiment and emotion at once and reported [gains in both](https://arxiv.org/html/1911.12569): 3.2 points in F-score for sentiment and 5 for emotion.
- **Learning a related task first.** A study of RoBERTa with [110 pairs of tasks](https://aclanthology.org/2020.acl-main.467/) found that tasks needing inference and reasoning tended to help most, and that it is still poorly understood when such training helps (Pruksachatkun et al., 2020).

So a gain was plausible but not certain.

### 3.3 Gaps

The present ACT model is weakest on transcripts of natural speech, where it is right about one time in four by balanced accuracy. It had learned from YouTube transcripts labeled by emotion, but never from YouTube comments or from ratings of good or bad.

### 3.4 Aims

1. Does adding text rated good or bad improve the naming of emotions?
2. Does it matter whether that text is typed comments or spoken opinions?
3. Does it improve telling good from bad, including on a source not used in training?

The rule for replacing the present model was published before training. No other hypothesis was registered.

## 4. Methods

### 4.1 Design

Two new models were trained and compared with the present one on the same texts (Figure 1). The [plan](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/YOUTUBE_PLAN.md) fixed the data, models, settings, comparison, and rule before training.

![Seven steps from emotion-labeled text and added YouTube ratings through one RoBERTa model to seven shares and tests](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/youtube_pipeline.png)

**Figure 1.** How ratings were added to training.

### 4.2 Data sources and people

No text was written for this study. All of it is public and in English.

#### Text with an emotion label

The same 70,831 training texts and 11,818 test texts as for the present model: crowd-enVENT, EmpatheticDialogues, CMU-MOSEI, GoEmotions, and MELD for training; crowd-enVENT, CMU-MOSEI, BRIGHTER, ISEAR, and MELD for testing. They are described in Section 4.2 of the [words paper](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md).

#### Text with a rating

| Source | What it is | Who rated it | Use |
|---|---|---|---|
| [YouTube comments](https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment), CC BY-SA 4.0 | Comments typed under videos on programming, news, sports, politics, and other topics; over one million in all | AI models such as Gemini, with some checks by people. How many were checked, and agreement: not reported | Training, choice, test |
| [CMU-MOSEI](https://aclanthology.org/P18-1208.pdf), version 1.2.4, CC BY-NC 4.0 | What people said in YouTube videos, transcribed | 3 online workers, who saw and heard the video, from -3 to 3 | Training, choice, test |
| [CMU-MOSI](https://arxiv.org/pdf/1606.06259v1), version 1.1.1, CC BY-NC 4.0 | Spoken movie reviews and opinions from 93 YouTube videos, transcribed | 5 online workers, same scale, agreement (Krippendorff's alpha) 0.77 | **Test only** |

**People.** Age, sex, race, and region were not carried into our files. No one is known to have a diagnosis, and none took part in an ACT study. Commenter names were not kept.

**Included comments:** 4 to 90 words, plain English letters and punctuation. **Left out:** comments the authors had made up to balance the data ("augmented"), and those with emojis, links, or code. Transcripts have no emojis, so comments that rely on them would teach little of use.

**Included spoken passages:** an average rating of 0.5 or more (good), -0.5 or less (bad), or exactly 0 (neither). Weak ratings between these were left out.

### 4.3 From a rating to emotions

**What is predicted.** A share for each of seven emotions, adding to 1, as in the present model. A rating names no emotion, so the shares were first added up in groups:

| Rating | Emotions whose shares are added |
|---|---|
| Good | Happiness |
| Bad | Anger, disgust, fear, sadness |
| Neither | Neutral, surprise |

The model was then corrected on the group, and was free to divide the share within it. **This grouping is our choice.** Surprise is not always neutral in tone, and "neither" can also mean mixed feelings.

### 4.4 Preparing the text

**Table 2. Text acquisition and preprocessing**

| Parameter | Value |
|---|---|
| Input | Plain English text, one text at a time |
| Sampling rate, bit depth, channels | Not applicable |
| Splitting | RoBERTa word pieces (byte-pair encoding) |
| Longest in training | 128 word pieces; the rest is cut off |
| Comments | Curly quotes made straight; names after @ removed; extra spaces removed |
| Language check | `py3langid`; comments not judged English were dropped |
| Repeated texts | The same comment was kept once. A rated text over 15 letters or digits long that also appears in any test set was removed from training |
| Stop words, stemming, spelling correction | Not used |

### 4.5 Passages

In training, each text was read whole, up to 128 word pieces. In the final test, texts were read as on the website: whole sentences joined into passages of up to 80 words, with longer passages counting more.

### 4.6 Acoustic features

Not used. The models never hear the voice.

### 4.7 Learned features

As for the present model: 768 unnamed values from the first position of RoBERTa's last layer, then one dense layer and a linear step to seven shares. **Starting model:** [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions). Both new models started from it, not from the present ACT model.

### 4.8 Feature selection

None.

### 4.9 Models

**Model type: a transformer, not a CNN.** All three models are RoBERTa base, an encoder-only transformer from the BERT family, with a small classifier on top (one dense layer, then a linear step to seven emotions). A transformer compares every part of its input with every other part (self-attention). They have no convolution layers and are not recurrent (no LSTM or GRU). They read text and do not write any. Each was fine-tuned: it began with a public model's weights, not from random values.

**Table 3. The three models**

| Model | Added text | Share of draws from it | Steps | Draws from emotion text | Draws from added text | Different added texts drawn |
|---|---|---|---|---|---|---|
| Present (`w1`) | None | - | 1,500 | 48,000 | - | - |
| Comments added | 60,000 comments available | 20% | 1,875 | 48,024 | 11,976 | 10,873 |
| Spoken added | 9,329 passages available | 20% | 1,875 | 48,024 | 11,976 | 6,710 |

**So the comments model saw 10,873 different comments, not all 60,000.** The extra 375 steps kept the amount of emotion-labeled text the same for all three.

**Table 4. Training settings, the same for all three**

| Setting | Value |
|---|---|
| Type | RoBERTa base, 12 layers, width 768, 12 attention heads |
| Fixed | Lookup tables and layers 1 to 6 |
| Trained | Layers 7 to 12 and the last step: 43,123,207 of 124,651,015 numbers |
| Optimizer | AdamW, weight decay 0.01 |
| Learning rate | 0.00002; warm-up over 10% of steps, then a straight fall |
| Batch size | 32 texts |
| Loss | Cross-entropy, label smoothing 0.1; on seven emotions for labeled text and on three groups for rated text |
| Gradient limit | 1.0 |
| Early stopping | None |
| Random seed and runs | 0; one run for each model |
| Time for each new model | About 65 minutes on 2 processor cores |

### 4.10 Training and choice of settings

**Training routine, step by step.** The two new models were made by [`train_words_youtube.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/train_words_youtube.py), and the present one by [`train_words.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/train_words.py). The training loop was written by hand in PyTorch. The `Trainer` class in `transformers` was not used.

1. **Load.** `AutoTokenizer` and `AutoModelForSequenceClassification` load the starting model.
2. **New last step.** The 28 outputs are replaced by a `torch.nn.Linear` layer with seven. Each begins as the average of the old weights for the feelings in its group.
3. **Fix the lower half.** The lookup tables and layers 1 to 6 are held fixed (`requires_grad_(False)`). Layers 7 to 12 and the classifier are trained.
4. **Draw.** All 60,000 draws for each new model are made at the start, at random with replacement (NumPy `default_rng(0)`): 80% from emotion text and 20% from rated text.
5. **Batch.** Drawn texts are taken 256 at a time, sorted by length, and cut into batches of 32, in random order. Each batch is cut at 128 word pieces and padded to its longest text. Emotion text and rated text are mixed.
6. **Loss.** For emotion text: cross-entropy on the seven emotions. For rated text: the shares are first added up into good, bad, and neither (`logsumexp`), and cross-entropy is worked out on those three. Both use label smoothing of 0.1. The batch loss is the average over its 32 texts.
7. **Update.** Gradients are limited to a length of 1 (`clip_grad_norm_`). `torch.optim.AdamW` then changes the weights, with a learning rate of 0.00002 and weight decay of 0.01. `get_linear_schedule_with_warmup` raises the rate over the first 10% of steps, then lowers it in a straight line to 0. Dropout is 0.1, RoBERTa's own setting.
8. **Repeat** for 1,875 steps. The last version is kept.
9. **Package.** `torch.onnx.export` (opset 17) and ONNX Runtime's `quantize_dynamic` then make the 8-bit copy ([`export_words.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/export_words.py)). **All test results come from the 8-bit copy.**

No settings were tuned. The better of the two new models was chosen by average balanced accuracy on held-out ("development") emotion texts.

### 4.11 Uneven labels

Within each source, rare labels were drawn more often, with a balance setting of 0.75 (0 keeps the natural numbers; 1 makes them even). The five emotion sources kept their earlier proportions within the remaining 80% of draws.

### 4.12 Training, development, and test data

Rated text was split by video, so no video is in two parts. For CMU-MOSEI, the earlier split was kept, and the 817 videos used in our first tests were left out. Any CMU-MOSI video also in our CMU-MOSEI data would have been left out. Commenters and speakers are not identified across videos, so one person could be in two parts.

### 4.13 Measures and statistics

**Main measure:** balanced accuracy, the share of each label named correctly, averaged over labels.

**Rule for replacing the present model.** The chosen new model needed:

1. An average gain over crowd-enVENT, CMU-MOSEI, and BRIGHTER with a 95% interval above 0.
2. No fall of more than 2 points on any of the five emotion sets.

Good or bad scores could not pass a model, because the website names emotions.

**Intervals** are the middle 95% of bootstrap resamples of whole writers, videos, or conversations; BRIGHTER and ISEAR texts were resampled one by one, because their writers are not named. All models were scored on the same resamples, so changes are paired. No correction was made for the number of comparisons, and no sample-size calculation was made.

**Added after the test:** accuracy, macro F1, and the comparison of ratings with emotion labels in Section 5.7. They changed no decision.

### 4.14 Interpreting the models

We report which emotions were found more or less often. Word-level explanations were not made.

### 4.15 Software and computer

The model was trained in Python 3.14.8 on an Intel Xeon processor (2 cores, 7 GB of memory), with no graphics card.

**Main software used for this model**

| Library | Version | What it did here |
|---|---|---|
| torch | 2.16.0+cpu | Training loop, both losses, optimizer, and ONNX export |
| transformers | 5.27.1 | `AutoModelForSequenceClassification`, `AutoTokenizer`, and `get_linear_schedule_with_warmup` |
| tokenizers | 0.23.3 | Cutting text into word pieces |
| scikit-learn | 1.10.0 | Confusion matrices and balanced accuracy |
| numpy | 2.5.5 | Random draws, arrays, and bootstrap intervals |
| pandas | 3.1.2 | Reading and joining tables of clips or texts |
| audb | 1.15.0 | Downloading CMU-MOSEI and CMU-MOSI |
| py3langid | not recorded | Keeping only comments judged English |
| onnxruntime | 1.32.0 | 8-bit copy, and running it for every test |

Supplementary Table 1 lists all packages used across ACT's speech models. TensorFlow and Keras were not used.

### 4.16 Ethics

- **Approval.** Only public data were used, with no contact with the people in it. **Whether UCLA requires an Institutional Review Board determination is to be confirmed by the authors.** Consent was handled by those who made each data set; MELD, CMU-MOSEI, and CMU-MOSI come from broadcast or posted video, and people who comment on YouTube did not agree to this use in particular.
- **Terms.** Several sources allow noncommercial use only, and MELD comes from a copyrighted show. See the [license table](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/README.md#licenses).
- **Privacy.** On the website, analysis happens on the participant's own device. Voices can identify people even without a name, so recordings are not uploaded. We publish totals only for the CMU-MOSEI and CMU-MOSI videos and the comments.
- **Intended use.** Research description of a voice sample. **Not for** diagnosis, screening, lie detection, surveillance, hiring, or decisions about care or benefits.

## 5. Results

### 5.1 Sample

**Table 1. Rated text**

| Source | Used for | Texts | Videos | Good | Bad | Neither | Mean words | Median | Longest |
|---|---|---|---|---|---|---|---|---|---|
| YouTube comments | Training | 60,000 | 3,542 | 21,750 | 19,000 | 19,250 | 19.2 | 14 | 90 |
| CMU-MOSEI, spoken opinions | Training | 9,329 | 1,627 | 3,922 | 2,897 | 2,510 | 20.1 | 17 | 241 |
| YouTube comments | Development | 3,000 | 435 | 1,064 | 912 | 1,024 | 18.7 | 14 | 90 |
| CMU-MOSEI, spoken opinions | Development | 997 | 179 | 490 | 273 | 234 | 20.2 | 18 | 174 |
| YouTube comments | Test | 3,000 | 430 | 1,035 | 943 | 1,022 | 18.8 | 14 | 90 |
| CMU-MOSEI, spoken opinions | Test | 1,506 | 367 | 780 | 328 | 398 | 22.3 | 20 | 271 |
| CMU-MOSI, movie reviews | Test | 1,924 | 93 | 944 | 884 | 96 | 12.0 | 10 | 112 |

![Stacked bars of good, bad, and neither ratings. Comments are nearly even; spoken opinions lean to good; movie reviews have few rated neither](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/youtube_labels.png)

**Figure 2.** Share of each rating in the training and test text.

### 5.2 Choice on development text

**Balanced accuracy on development text**

| Model | crowd-enVENT | EmpatheticDialogues | GoEmotions | MELD | CMU-MOSEI | Average |
|---|---|---|---|---|---|---|
| Present | 0.729 | 0.766 | 0.639 | 0.414 | 0.330 | **0.576** |
| Comments added | 0.736 | 0.759 | 0.629 | 0.406 | 0.336 | **0.573** |
| Spoken added | 0.708 | 0.757 | 0.641 | 0.410 | 0.318 | **0.567** |

The comments model was chosen. Neither new model beat the present one on average.

### 5.3 Acoustic characteristics

Not applicable.

### 5.4 Main results: naming emotions

**Table 5. Balanced accuracy for naming emotions, scored once**

| Test text | Number | Guessing | Present model (95% interval) | Comments added: change in points (95% interval) | Spoken added: change in points (95% interval) |
|---|---|---|---|---|---|
| crowd-enVENT, life events | 1,042 | 14.3% | 70.6% (67.4 to 73.9) | -0.3 (-2.0 to 1.4) | -0.5 (-2.1 to 1.2) |
| CMU-MOSEI, speech transcripts | 1,602 | 14.3% | 25.8% (22.6 to 29.1) | -0.4 (-2.0 to 1.4) | -0.3 (-2.1 to 1.3) |
| BRIGHTER, social media | 1,382 | 16.7% | 51.1% (48.0 to 54.3) | -2.0 (-3.9 to -0.3) | -0.9 (-2.7 to 0.7) |
| ISEAR, life events | 5,182 | 20.0% | 69.4% (68.1 to 70.7) | -1.2 (-1.9 to -0.5) | -0.9 (-1.5 to -0.2) |
| MELD, TV lines | 2,610 | 14.3% | 41.9% (39.3 to 44.8) | -1.3 (-3.1 to 0.4) | +0.2 (-1.3 to 1.8) |

| Rule published before training | Comments (chosen) | Spoken |
|---|---|---|
| 1. Average gain on the three deciding sets, interval above 0 | **Not met:** -0.9 points (95% interval -1.9 to 0.1) | **Not met:** -0.6 points (95% interval -1.5 to 0.4) |
| 2. No fall over 2 points on any set | **Just missed:** 2.03 points on BRIGHTER | **Met** |

**The present model was kept.** The scoring script reported rule 2 as met for comments, because it checked the figure after rounding to 2.0. The decision is the same either way.

With comments, the fall was clear on BRIGHTER and ISEAR, where the interval excludes 0. With spoken opinions it was clear only on ISEAR.

### 5.5 Telling good from bad

**Table 6. Balanced accuracy for good or bad, leaving out texts rated neither**

| Test text | Number | Guessing | Present model (95% interval) | Comments added: change in points (95% interval) | Spoken added: change in points (95% interval) |
|---|---|---|---|---|---|
| YouTube comments | 1,978 | 50.0% | 79.0% (77.1 to 81.1) | +1.7 (0.6 to 2.9) | +1.3 (0.3 to 2.2) |
| CMU-MOSEI, spoken opinions | 1,108 | 50.0% | 72.8% (70.5 to 75.2) | +3.0 (1.5 to 4.5) | +13.1 (10.8 to 15.1) |
| CMU-MOSI, movie reviews | 1,828 | 50.0% | 77.9% (76.1 to 79.7) | +1.4 (0.4 to 2.4) | +2.6 (1.4 to 3.7) |

![Two panels of changes with intervals. For naming emotions the changes sit at or below zero. For good or bad they are all above zero, largest for the spoken model on spoken opinions](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/youtube_gains.png)

**Figure 3.** Change from the present model, with 95% intervals. Left: naming emotions. Right: good or bad.

Both new models improved on all three sets, including movie reviews, which neither had seen. The largest gain came where training and test text had the same source. Results for good, bad, or neither are in Supplementary Table 3.

### 5.6 Each emotion

**Table 7. Share of each emotion found in CMU-MOSEI speech transcripts**

| Emotion | Present | Comments added | Spoken added |
|---|---|---|---|
| Anger | 13.4% | 11.8% | 6.7% |
| Disgust | 31.8% | 34.8% | 37.9% |
| Fear | 11.4% | 11.4% | 4.5% |
| Happiness | 60.7% | 58.6% | 66.0% |
| Sadness | 15.1% | 11.9% | 10.5% |
| Surprise | 21.2% | 21.2% | 18.2% |
| Neutral | 27.2% | 28.2% | 34.5% |

![Dots for three models on each emotion in speech transcripts. The spoken model finds more happiness, neutral, and disgust, and less anger, fear, and sadness](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/youtube_by_emotion.png)

**Figure 4.** Share of each emotion found in speech transcripts.

The spoken model found more neutral passages (27.2% to 34.5%) and more happiness (60.7% to 66.0%), but less anger (13.4% to 6.7%). These offset each other, so balanced accuracy hardly moved. There were only 44 passages labeled fear and 33 labeled surprise, so those rows are uncertain.

### 5.7 Do the ratings agree with the emotion labels?

Of 9,329 spoken training passages, **8,100 (87%) were already in the emotion training text.** For these we compared the rating's group with the emotion label (Figure 5).

**Agreement of ratings with emotion labels for the same passages**

| Rating | Passages | Emotion label falls in the matching group |
|---|---|---|
| Good | 3,640 | 82.4% |
| Bad | 2,270 | 83.9% |
| Neither | 2,190 | 38.4% |
| **All** | **8,100** | **70.9%** |

![Grid of ratings against emotion labels. Good is mostly happiness, bad is spread over anger, disgust, and sadness, and neither is spread over neutral, happiness, sadness, and anger](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/youtube_agreement.png)

**Figure 5.** Emotion labels given to passages with each rating, in percent of its row.

Good and bad matched well. **Neither did not:** most of those passages carried an emotion label. So the added ratings sometimes pulled against the labels for the same words.

### 5.8 Sensitivity

Other shares of rated text, other groupings, and more steps were not tried.

### 5.9 Generalization and groups

Movie reviews were a new source for all three models, and both new ones gained there. BRIGHTER and ISEAR were new sources for emotions, and neither new model gained. **Groups by age, sex, race, or region could not be compared,** because we have no such details.

### 5.10 Speed

Unchanged. The new models have the same size and design as the present one (125.9 MB in 8-bit form).

## 6. Discussion

### 6.1 Main findings

Adding text rated good or bad did not help the model name emotions. It did help it tell good from bad. The result was the same in direction for typed comments and spoken opinions.

### 6.2 Possible reasons

None of these was tested directly.

- **A rating leaves out what matters.** "Bad" covers four of the seven emotions. The model can satisfy it without telling anger from sadness.
- **Little of the spoken text was new.** Most of it had already taught the model, with a more exact label.
- **"Neither" was a poor match for neutral.** Fewer than half of those passages had been labeled neutral or surprise.
- **The present model already knew much of it.** It told good from bad 79.0% of the time in comments and 77.9% in movie reviews without any such training.
- **Comment ratings came mostly from an AI,** and may carry its mistakes.

### 6.3 Comparison with earlier work

Earlier work that reported [gains for emotion from learning sentiment too](https://arxiv.org/html/1911.12569) used one set of texts with both kinds of label and a different kind of network. Ours mixed separate sources and began with a model already trained on emotion. The results do not contradict each other.

### 6.4 What a good-or-bad score would and would not mean

The spoken model may be useful if a study needs a rating of how positive a transcript is. That would be a new measure, needing its own test. Part of its 13.1-point gain may reflect learning how CMU-MOSEI raters used the scale; the gain on movie reviews from another project was 2.6 points.

### 6.5 Practical outcome

ACT keeps its present words model. No score on the website changed.

### 6.6 Strengths

- Plan, settings, and rule published before training.
- All models scored on the same texts, with paired intervals.
- Two kinds of rated text, and one rated test source never used in training.
- A result that did not favor the new models is reported in full.

### 6.7 Limits

1. Each model was trained once. Differences of about a point could come from the random seed.
2. The five emotion sets had been used once before, for the present model, so they were no longer untouched.
3. The present model had been chosen from two on the development text, which may favor it slightly there.
4. One share of rated text (20%) and one grouping were tried.
5. The comments model drew only 10,873 of 60,000 comments.
6. Most spoken passages were not new to the model.
7. Comment ratings are mostly from an AI, so agreement with them is not proof of being right.
8. Not tested on ACT transcripts, in patients, or on automatic transcripts with mistakes.
9. English only, and no results by age, sex, race, or dialect.

### 6.8 Next steps

1. If this is tried again, leave out "neither", and use only rated text the model has not seen.
2. Repeat with several random seeds.
3. For ACT's own goal, collect speech labeled by emotion, not more ratings of good or bad.

### 6.9 Conclusion

In this test, YouTube text rated good or bad improved ratings of good or bad and did not improve the naming of emotions. The present model stays.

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
| audb | 1.15.0 | CMU-MOSEI and CMU-MOSI |
| onnx, onnxruntime | 1.24.0, 1.32.0 | Packaging and running the small versions |
| safetensors, huggingface_hub, requests | 0.8.0, 2.8.0, 2.34.2 | Saving and downloading |
| matplotlib | 3.11.2 | Figures |

Not used: librosa, openSMILE, Praat, webrtcvad, noisereduce, audiomentations, imbalanced-learn, XGBoost, torchaudio, Optuna, SHAP, statsmodels, seaborn.

**Computer:** a temporary cloud computer with Ubuntu 26.04.1, an Intel Xeon processor at 2.90 GHz (2 cores), and 7 GB of memory. **No graphics card, so no CUDA.** Random seed 0 unless stated.

**Supplementary Table 2. Other measures for naming emotions, worked out after the test**

| Test text | Accuracy if always the commonest | Present: accuracy / macro F1 | Comments added: accuracy / macro F1 | Spoken added: accuracy / macro F1 |
|---|---|---|---|---|
| crowd-enVENT, life events | 35.6% | 74.5% / 0.702 | 73.6% / 0.695 | 73.1% / 0.692 |
| CMU-MOSEI, speech transcripts | 57.1% | 43.3% / 0.234 | 41.8% / 0.226 | 46.1% / 0.229 |
| BRIGHTER, social media | 32.0% | 54.8% / 0.518 | 52.2% / 0.498 | 54.1% / 0.510 |
| ISEAR, life events | 20.3% | 69.4% / 0.727 | 68.2% / 0.717 | 68.5% / 0.718 |
| MELD, TV lines | 48.1% | 48.0% / 0.366 | 50.2% / 0.366 | 49.7% / 0.371 |

**Supplementary Table 3. Balanced accuracy for good, bad, or neither**

| Test text | Number | Guessing | Present model (95% interval) | Comments added: change in points (95% interval) | Spoken added: change in points (95% interval) |
|---|---|---|---|---|---|
| YouTube comments | 3,000 | 33.3% | 60.4% (58.4 to 62.4) | +3.0 (1.9 to 4.1) | +0.3 (-0.6 to 1.2) |
| CMU-MOSEI, spoken opinions | 1,506 | 33.3% | 52.6% (50.1 to 55.3) | +2.9 (1.1 to 4.8) | +14.1 (11.8 to 16.4) |
| CMU-MOSI, movie reviews | 1,924 | 33.3% | 59.6% (56.1 to 63.3) | +1.8 (-0.8 to 4.2) | +3.8 (0.9 to 6.7) |

## Retraining the models

The two new models were not adopted and are not published as files. The code and settings to train them again are public:

```bash
git clone https://github.com/ArianaAnderson/act-toolbox
cd act-toolbox/reproduce
pip install -r requirements.txt py3langid
sh retrain.sh ../../act-work data words youtube
```

The last stage collects the rated text, trains both models, and scores them against a retrained copy of the present one. **We have not run these commands from start to finish on an empty computer, and the training has not been repeated.** A retrained model may differ slightly, because rounding differs between computers. The comments file has no fixed version, so it could change.

Use beyond reading needs the lab's permission: see [the terms](https://github.com/ArianaAnderson/act-toolbox/blob/main/LICENSE.md).

## Where everything is

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect the text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 word_data.py /home/user/workspace/v2` | `v2/texts.csv` |
| Train | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w1 --frozen 6` | `v2/w1/, v2/q1.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/w1 /home/user/workspace/v2/words-w1` | `act/voice-sample/word-models/words-v2/ (copied there)` |
| Collect youtube text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 get_youtube.py /home/user/workspace/v2` | `v2/youtube.csv` |
| Add comments | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-comments comments` | `v2/yt-comments/` |
| Add spoken opinions | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-spoken spoken` | `v2/yt-spoken/` |
| Package both | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/yt-comments /home/user/workspace/v2/words-yt-comments (and the same for yt-spoken)` | `v2/words-yt-comments/, v2/words-yt-spoken/` |
| Score | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_youtube.py /home/user/workspace/v2` | `act/voice-sample/word-emotion/youtube_final.json` |
| Count the texts | `/home/user/workspace/act` | `python3 docs/papers/youtube_numbers.py /home/user/workspace/v2` | `act/docs/papers/youtube_numbers.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/v2/texts.csv` | All 91,656 texts with labels and parts | Remade by `word_data.py` |
| `/home/user/workspace/v2/youtube.csv` | Rated comments, spoken opinions, and movie reviews | Remade by `get_youtube.py` |
| `/home/user/audb/cmu-mosi` | CMU-MOSI ratings and transcripts, version 1.1.1 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosi.html) |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Present model, for comparison | `/home/user/workspace/v2/w1/model.safetensors` | [words.safetensors](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/words.safetensors), 499 MB |
| Comments added, full precision | `/home/user/workspace/v2/yt-comments/` | None. Not used by ACT; can be retrained |
| Spoken added, full precision | `/home/user/workspace/v2/yt-spoken/` | None. Not used by ACT; can be retrained |

The repository was at `/home/user/workspace/act`, a copy of [ArianaAnderson/act-toolbox](https://github.com/ArianaAnderson/act-toolbox). The paths of all models are together in [`reproduce/PATHS.md`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/PATHS.md).

## Reporting guidelines

This paper follows the headings of the outline supplied by Dr. Anderson, and draws on [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) (Collins et al., 2024) and on advice for speech emotion work by [Antoniou et al. (2023)](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) and [Wu et al. (2024)](https://arxiv.org/abs/2402.13018). A full TRIPOD+AI checklist has not been completed. This is not a clinical prediction model. The [MSP-Podcast corpus](https://lab-msp.com/MSP/MSP-Podcast.html), a large set of natural speech, needs an agreement with its owners and was not available to us directly.

## Funding, authorship, and interests

ACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Authors: to be determined.** Contributions and competing interests: to be completed. Written with AI assistance (Perplexity). Draft, not peer reviewed.

## References

1. BRIGHTER: human-annotated textual emotion recognition datasets. 2025. <https://openreview.net/pdf?id=iB5FbXmqUw>
2. Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>
3. Emotion helps sentiment: a multi-task model for sentiment and emotion analysis. 2019. <https://arxiv.org/abs/1911.12569>
4. GoEmotions: a dataset of fine-grained emotions. 2020. <https://arxiv.org/abs/2005.00547>
5. Poonawala A. YouTube comment sentiment dataset. Hugging Face. 2025. <https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment>
6. Poria S, Hazarika D, Majumder N, Naik G, Cambria E, Mihalcea R. MELD: a multimodal multi-party dataset for emotion recognition in conversations. ACL 2019. 2019:527-536. <https://doi.org/10.18653/v1/P19-1050>
7. Pruksachatkun Y, Phang J, Liu H, and others. Intermediate-task transfer learning with pretrained language models: when and why does it work? ACL 2020. 2020:5231-5247. <https://aclanthology.org/2020.acl-main.467/>
8. Russell JA. A circumplex model of affect. Journal of Personality and Social Psychology. 1980;39(6):1161-1178. <https://doi.org/10.1037/h0077714>
9. Towards empathetic open-domain conversation models: a new benchmark and dataset (EmpatheticDialogues). 2019. <https://arxiv.org/abs/1811.00207>
10. Zadeh A, Liang PP, Poria S, Cambria E, Morency LP. Multimodal language analysis in the wild: CMU-MOSEI dataset and interpretable dynamic fusion graph. ACL 2018. 2018:2236-2246. <https://doi.org/10.18653/v1/P18-1208>
11. Zadeh A, Zellers R, Pincus E, Morency LP. MOSI: multimodal corpus of sentiment intensity and subjectivity analysis in online opinion videos. 2016. <https://arxiv.org/abs/1606.06259>
12. crowd-enVENT: event descriptions and appraisals. Computational Linguistics. 2023. <https://aclanthology.org/2023.cl-1.1/>
