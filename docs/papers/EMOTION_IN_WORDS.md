# Naming Emotion in What Was Said with a Retrained RoBERTa Model: Development and Testing

ACT Toolbox, Laboratory of Computational Neuropsychology, UCLA. Draft of December 31, 2026. **Not peer reviewed.**

One of five papers. Four describe the models ACT uses: [Whisper voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WHISPER_VOICE_EMOTION.md), [WavLM voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WAVLM_VOICE_EMOTION.md), [voice arousal](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md), and [emotion in the words](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md). The fifth tests [training on YouTube ratings](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md), which was not adopted.

## 2. Abstract

**Background.** What people say carries emotion apart from how they sound. ACT writes down each Voice Sample on the participant's device and needs a small language model to describe the words. Public models learned mostly from social media, which differs from people talking about their lives.

**Objective.** To share out seven emotions (anger, disgust, fear, happiness, sadness, surprise, neutral) for a passage of English text, and to improve on the public model used before.

**Methods.** A RoBERTa model (a transformer, not a CNN) already trained on Reddit comments was given a new seven-emotion output. Its top six of twelve layers were trained further in PyTorch on 70,831 public texts: descriptions of life events, transcripts of people talking in videos, Reddit comments, and television lines. Plan and rules were published first. Testing used 11,818 texts from five sets, two of them from sources never used in training. Each was scored once. Intervals resampled whole writers, videos, or conversations.

**Results.** Balanced accuracy rose from 43.4% to 70.6% on life events, 40.6% to 51.1% on social media, and 34.2% to 69.4% on a second set of life events. On transcripts of natural speech, the closest to ACT's use, it went from 22.8% to 25.8%, a gain that could be zero (-0.1 to 5.9 points; guessing is 14.3%). There, plain accuracy (43.3%) was below always answering happiness (57.1%), and neutral passages were recognized 27.2% of the time, down from 74.8%. All three published rules were met.

**Conclusions.** The model names emotion well when people describe an emotional event, and poorly in ordinary talk, where it often reports emotion that raters did not. It suits exploratory research on groups. It has not been tested on ACT transcripts, in patients, or in one-minute speech samples.

## 3. Introduction

### 3.1 Scientific background

People show emotion through words as well as voice, and the two can disagree: someone can describe a loss in a flat tone. A text model sees only the words. It cannot tell a joke from a complaint unless the wording shows it.

As with voice, three things differ: what the writer **felt**, what the text **expresses**, and what a reader **perceives**. The link between expression and feeling [varies between people and settings](https://doi.org/10.1177/1529100619832930) (Barrett et al., 2019, writing about faces).

### 3.2 Existing approaches

Emotion can be found by counting words from a list or by training a language model. [GoEmotions](https://arxiv.org/html/2005.00547v1) gave 58,009 Reddit comments labels for 27 emotions, and is widely used to train such models. [crowd-enVENT](https://aclanthology.org/2023.cl-1.1/) asked people to describe an event that caused an emotion, so the label comes from the writer. [BRIGHTER](https://openreview.net/pdf?id=iB5FbXmqUw) covers many languages.

### 3.3 Gaps

Most training text is written, short, and public. A Voice Sample is spoken, about a minute long, and turned into text by a computer that makes mistakes. Little labeled text of that kind exists.

### 3.4 Aims

1. Does further training on personal events and speech improve on the public model?
2. Does any gain carry over to sources not used in training?
3. How well does it do on transcripts of natural speech?
4. Which emotions does it confuse?

The rules for replacing the public model were published before training. No other hypothesis was registered.

## 4. Methods

### 4.1 Design

A public language model was trained further on public text and tested on separate text (Figure 1).

![Seven steps from five public text sources through word pieces and RoBERTa layers to seven shares and tests](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_pipeline.png)

**Figure 1.** From text to seven shares.

### 4.2 Data sources and people

No text was written for this study. All of it is public and in English.

#### Data used for training

| Source | What it is | Who wrote or labeled it | Texts used in training |
|---|---|---|---|
| [crowd-enVENT](https://aclanthology.org/2023.cl-1.1/) | 6,600 descriptions of an event that caused a given emotion | The writers themselves, online workers. **The closest to what was felt** | 3,756 from 1,508 writers |
| [EmpatheticDialogues](https://arxiv.org/html/1811.00207v5) | Descriptions of a situation that opened 24,850 conversations, 32 emotions | 810 US online workers, given the emotion to write about | 12,047 |
| [CMU-MOSEI](https://aclanthology.org/P18-1208.pdf), version 1.2.4 | What people said in YouTube videos, transcribed | 3 online workers with Mechanical Turk Master status, who saw and heard the video | 9,979 from 1,651 videos |
| [GoEmotions](https://arxiv.org/html/2005.00547v1), version `add49224` | 58,009 Reddit comments, 27 emotions and neutral | 82 readers; agreement (kappa) 0.24 to 0.39 | 36,147 with a single label |
| [MELD](https://aclanthology.org/P19-1050.pdf) | Lines from the TV show Friends | 3 viewers, majority vote, kappa 0.43 | 8,902 |

#### Data used only for tests

- **crowd-enVENT:** 1,042 texts from 416 writers in no other part.
- **CMU-MOSEI:** 1,602 transcripts from 368 videos in its own test part.
- **BRIGHTER** ([paper](https://openreview.net/pdf?id=iB5FbXmqUw), version `419566ac`): 1,382 English texts, mostly from Reddit, labeled by readers. It has no disgust label in English.
- **ISEAR** ([page](https://www.unige.ch/cisa/research/materials-and-online-research), [our copy](https://huggingface.co/datasets/gsri-18/ISEAR-dataset-complete), version `0434a780`): close to 3,000 students in 37 countries described a time they felt an emotion. We used 5,182 texts.
- **MELD:** 2,610 lines from its own test part.

**Sampling rate:** not applicable. The model reads text, never sound. For CMU-MOSEI and MELD the text is a transcript of speech.

**People.** Age, sex, race, and region of the writers were not carried into our files, so we cannot report results by group. No writer is known to have a diagnosis, and none took part in an ACT study.

**Included:** English texts whose label matches one of seven emotions. **Left out:** unlisted or tied labels, comments with several labels, texts found in both a test and the training data, and the 817 videos used in our earlier tests. In crowd-enVENT, texts about shame and guilt were used to train sadness but not to test it.

#### What the starting model had learned from

RoBERTa learned general English from a large body of web text and books. [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions) was then tuned by its author on GoEmotions. That data set is therefore in both the starting model and our training.

### 4.3 Emotion labels

**What is predicted.** A share for each of seven emotions, adding to 1. Each source uses its own names, which we grouped:

**How each source's labels were grouped**

| Emotion | crowd-enVENT | EmpatheticDialogues | GoEmotions |
|---|---|---|---|
| Anger | anger | angry, annoyed, furious | anger, annoyance, disapproval |
| Disgust | disgust | disgusted | disgust |
| Fear | fear | afraid, terrified, anxious, apprehensive | fear, nervousness |
| Happiness | joy, pride, relief | joyful, excited, grateful, content, proud | joy, amusement, approval, excitement, gratitude, love, optimism, relief, pride, admiration, desire, caring |
| Sadness | sadness, guilt, shame | sad, devastated, lonely, disappointed, ashamed, embarrassed, guilty | sadness, disappointment, embarrassment, grief, remorse |
| Surprise | surprise | surprised | surprise, realization, confusion, curiosity |
| Neutral | no emotion | none | neutral |

MELD already uses these seven names, with joy counted as happiness. In CMU-MOSEI the highest-rated emotion was the label, zero on everything was neutral, and ties were left out. **These groupings are our choice,** and they are broad: "surprise" includes confusion and curiosity, and "happiness" includes caring and desire.

Labels in crowd-enVENT and ISEAR come from the writer. The rest were given by readers or viewers. CMU-MOSEI and MELD raters also saw and heard the speaker, so some labels rest on signs that are not in the words.

### 4.4 Preparing the text

**Table 2. Text acquisition and preprocessing**

| Parameter | Value |
|---|---|
| Input | Plain English text, one text at a time |
| Sampling rate, bit depth, channels | Not applicable |
| Splitting | RoBERTa word pieces (byte-pair encoding), 50,265 in the vocabulary |
| Longest in training | 128 word pieces; the rest is cut off |
| Stop words, stemming, spelling correction | Not used |
| Repeated texts | A training text that also appears in a test or development set was removed |
| On the website | The transcript comes from Whisper, and staff can correct it |

### 4.5 Passages

| Unit | Length | Overlap |
|---|---|---|
| Training or test text, scored whole | 1 word up to 128 word pieces | - |
| Passage of a transcript on the website | Whole sentences joined, up to 80 words | None |

Longer passages count more in the average. A transcript under five words has no result. The 80-word length was chosen on development data.

### 4.6 Acoustic features

Not used. The model never hears the voice.

### 4.7 Learned features

**Table 3. From text to features**

| Step | What is done | Size of the result, for n word pieces |
|---|---|---|
| 1. Word pieces | Text is cut into known pieces, with a start and end mark | n |
| 2. Lookup | Each piece and its position become numbers | n x 768 |
| 3. Layers 1 to 6 | Every piece is compared with every other. Unchanged | n x 768 |
| 4. Layers 7 to 12 | The same kind of layer, trained further here | n x 768 |
| 5. First position | The values at the start mark stand for the whole text | **768 features** |
| 6. Last step | One dense layer (tanh), then a linear step | 7 |

The 768 features have no names. **Starting model:** [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions), MIT license; the exact version is in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json).

### 4.8 Feature selection

None. All features are used.

### 4.9 Model

**Model type: a transformer, not a CNN.** The model is RoBERTa base, an encoder-only transformer from the BERT family, with a small classifier on top (one dense layer, then a linear step to seven emotions). A transformer compares every part of its input with every other part (self-attention). It has no convolution layers and is not recurrent (no LSTM or GRU). It reads text and does not write any. The model was fine-tuned: it began with a public model's weights, not from random values.

**Table 4. Model and training settings**

| Setting | Value |
|---|---|
| Type | RoBERTa base, 12 layers, width 768, 12 attention heads |
| Fixed | Lookup tables and layers 1 to 6 |
| Trained | Layers 7 to 12 and the last step: 43,123,207 of 124,651,015 numbers |
| Starting last step | The public model's 28 outputs, averaged by our groups |
| Optimizer | AdamW, weight decay 0.01 |
| Learning rate | 0.00002; warm-up over 10% of steps, then a straight fall |
| Batch size and steps | 32 texts x 1,500 steps = 48,000 draws |
| Loss | Cross-entropy, label smoothing 0.1 |
| Gradient limit | 1.0 |
| Early stopping | None |
| Random seed and runs | 0; one run |
| Time | 51 minutes on 2 processor cores |

**Compared with** the public model used before, with its 28 outputs grouped the same way. Word lists, bag-of-words models, and larger language models were not tested.

### 4.10 Training and choice of settings

**Training routine, step by step.** Made by [`train_words.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/train_words.py). The training loop was written by hand in PyTorch. The `Trainer` class in `transformers` was not used.

1. **Load.** `AutoTokenizer` and `AutoModelForSequenceClassification` load the starting model.
2. **New last step.** The 28 outputs are replaced by a `torch.nn.Linear` layer with seven. Each begins as the average of the old weights for the feelings in its group.
3. **Fix the lower half.** The lookup tables and layers 1 to 6 are held fixed (`requires_grad_(False)`). Layers 7 to 12 and the classifier are trained.
4. **Draw.** All 48,000 draws are made at the start, at random with replacement (NumPy `default_rng(0)`), using the chances in Section 4.11.
5. **Batch.** Drawn texts are taken 256 at a time, sorted by length, and cut into batches of 32, in random order. Each batch is cut at 128 word pieces and padded to its longest text.
6. **Loss.** Cross-entropy on the seven emotions, with label smoothing of 0.1.
7. **Update.** Gradients are limited to a length of 1 (`clip_grad_norm_`). `torch.optim.AdamW` then changes the weights, with a learning rate of 0.00002 and weight decay of 0.01. `get_linear_schedule_with_warmup` raises the rate over the first 10% of steps, then lowers it in a straight line to 0. Dropout is 0.1, RoBERTa's own setting.
8. **Repeat** for 1,500 steps. Development texts are scored every 500 steps, for information only. The last version is kept.
9. **Package.** `torch.onnx.export` (opset 17) and ONNX Runtime's `quantize_dynamic` then make the 8-bit copy ([`export_words.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/export_words.py)). **All test results come from the 8-bit copy.**

Two training plans were compared on development data (Supplementary Table 3). The shorter was chosen. Text length on the website was also chosen there.

**A later test: text rated good or bad.** After the model was chosen and tested, we asked whether YouTube text rated good or bad would improve it. The [plan and rule](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/word-emotion/YOUTUBE_PLAN.md) were published before this training. Two more models were trained the same way for 1,875 steps, with 20% of texts drawn from one added source:

- **Comments:** drawn from 60,000 [comments under YouTube videos](https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment), rated mostly by an AI (Gemini).
- **Spoken:** drawn from 9,329 [CMU-MOSEI](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) transcripts, rated by three people. Most (8,100) were already in the emotion training text.

Good was matched to happiness; bad to anger, disgust, fear, and sadness together; neither to neutral and surprise together. To replace the present model, the one that did better on development data needed an average gain on the three deciding sets with a 95% interval above 0, and no fall over 2 points on any of the five sets. Good or bad was also tested on [CMU-MOSI](https://audeering.github.io/audbcards/audb-public/cmu-mosi.html) movie reviews, never used in training.

### 4.11 Uneven emotions

Texts were drawn by source (crowd-enVENT 25%, CMU-MOSEI 25%, EmpatheticDialogues 20%, GoEmotions 15%, MELD 15%). Within a source, rare emotions were drawn more often, with a balance setting of 0.75 (0 keeps the natural numbers; 1 makes them even). No text was altered or invented.

### 4.12 Training, development, and test data

| Set | How it was split | Role |
|---|---|---|
| crowd-enVENT | By writer | Training, development, **decides** |
| CMU-MOSEI | By video; the 817 videos in our earlier tests left out | Training, development, **decides** |
| BRIGHTER | Its own English test part | **Decides.** Never in training |
| ISEAR | All usable texts | Check. Never in training |
| MELD | Its own parts | Training, development, check |
| EmpatheticDialogues, GoEmotions | Their own parts | Training, development |

GoEmotions names no writers, so one person could be in two parts. BRIGHTER's English text is mostly from Reddit, as is GoEmotions. CMU-MOSEI does not name speakers.

### 4.13 Measures and statistics

**Main measure:** balanced accuracy, the share of each emotion named correctly, averaged over the emotions a set has. In the planned test the model could choose any of the seven, even those a set lacks.

**Also reported** in Section 5.4: accuracy, F1, AUROC, AUPRC, Brier score, and calibration error, choosing only among the emotions each set has. **These were added after the planned test** and did not change the model. Balanced accuracy is therefore a little higher there for BRIGHTER and ISEAR.

Intervals are the middle 95% of bootstrap resamples of whole writers, videos, or conversations. In BRIGHTER and ISEAR, texts were resampled one by one, because we have no writer names. No correction was made for the number of comparisons, and no sample-size calculation was made.

### 4.14 Interpreting the model

We report what is confused with what. Word-level explanations (SHAP, integrated gradients, attention maps) were not made.

### 4.15 Software and computer

The model was trained in Python 3.14.8 on an Intel Xeon processor (2 cores, 7 GB of memory), with no graphics card.

**Main software used for this model**

| Library | Version | What it did here |
|---|---|---|
| torch | 2.16.0+cpu | Training loop, loss, optimizer, and ONNX export |
| transformers | 5.27.1 | `AutoModelForSequenceClassification`, `AutoTokenizer`, and `get_linear_schedule_with_warmup` |
| tokenizers | 0.23.3 | Cutting text into word pieces |
| scikit-learn | 1.10.0 | Confusion matrices and balanced accuracy |
| numpy | 2.5.5 | Random draws, arrays, and bootstrap intervals |
| pandas | 3.1.2 | Reading and joining tables of clips or texts |
| audb | 1.15.0 | Downloading CMU-MOSEI |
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

| Source | Used for | Texts | Groups kept together | Mean words | Median | Longest |
|---|---|---|---|---|---|---|
| crowd-enVENT | Training | 3,756 | 1,508 writers | 19.9 | 13 | 422 |
| EmpatheticDialogues | Training | 12,047 | 516 writers | 17.7 | 15 | 84 |
| CMU-MOSEI | Training | 9,979 | 1,651 videos | 20.0 | 17 | 309 |
| GoEmotions | Training | 36,147 | Not named | 12.7 | 12 | 32 |
| MELD | Training | 8,902 | 1,032 conversations | 8.7 | 7 | 69 |
| crowd-enVENT | Test | 1,042 | 416 writers | 21.1 | 12 | 197 |
| CMU-MOSEI | Test | 1,602 | 368 videos | 22.3 | 20 | 271 |
| BRIGHTER | Test | 1,382 | Not named | 15.2 | 12 | 75 |
| ISEAR | Test | 5,182 | Not named | 22.6 | 19 | 178 |
| MELD | Test | 2,610 | 280 conversations | 8.2 | 7 | 45 |
| **Total** | Training | **70,831** |  |  |  |  |
| **Total** | Test | **11,818** |  |  |  |  |

![Bars of average words in each source, from about 8 in MELD to about 23 in ISEAR](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_lengths.png)

**Figure 2.** Average length of the texts.

### 5.2 Labels

**Texts for each emotion**

| Source | Used for | Happiness | Sadness | Anger | Fear | Disgust | Surprise | Neutral |
|---|---|---|---|---|---|---|---|---|
| crowd-enVENT | Training | 1,122 | 748 | 393 | 371 | 381 | 357 | 384 |
| EmpatheticDialogues | Training | 2,943 | 3,740 | 1,761 | 2,124 | 560 | 919 | - |
| CMU-MOSEI | Training | 4,571 | 1,446 | 1,262 | 214 | 750 | 166 | 1,570 |
| GoEmotions | Training | 12,821 | 2,114 | 3,871 | 514 | 496 | 3,543 | 12,788 |
| MELD | Training | 1,554 | 654 | 1,035 | 256 | 263 | 981 | 4,159 |
| crowd-enVENT | Test | 371 | 116 | 97 | 112 | 115 | 117 | 114 |
| CMU-MOSEI | Test | 915 | 219 | 119 | 44 | 66 | 33 | 206 |
| BRIGHTER | Test | 442 | 129 | 68 | 343 | - | 107 | 293 |
| ISEAR | Test | 1,051 | 996 | 1,053 | 1,043 | 1,039 | - | - |
| MELD | Test | 402 | 208 | 345 | 50 | 68 | 281 | 1,256 |

![Stacked bars of training texts by emotion. GoEmotions is the largest and is mostly happiness and neutral](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_labels.png)

**Figure 3.** Training texts by emotion, before sampling.

### 5.3 Acoustic characteristics

Not applicable.

### 5.4 Main results

**Table 5a. The planned test, scored once**

| Test set | Texts | Guessing | Public model | Retrained (95% interval) | Change in points (95% interval) |
|---|---|---|---|---|---|
| crowd-enVENT, life events | 1,042 | 14.3% | 43.4% | **70.6%** (67.4 to 73.9) | +27.3 (23.8 to 30.7) |
| CMU-MOSEI, speech transcripts | 1,602 | 14.3% | 22.8% | **25.8%** (22.7 to 28.8) | +3.0 (-0.1 to 5.9) |
| BRIGHTER, social media | 1,382 | 16.7% | 40.6% | **51.1%** (47.9 to 54.3) | +10.4 (7.5 to 13.4) |
| ISEAR, life events | 5,182 | 20.0% | 34.2% | **69.4%** (68.1 to 70.6) | +35.2 (33.8 to 36.5) |
| MELD, TV lines | 2,610 | 14.3% | 27.1% | **41.9%** (39.1 to 45.1) | +14.8 (12.0 to 17.7) |

| Rule published before training | Result |
|---|---|
| 1. Average gain on the three deciding sets is above 0 | **Met:** +13.6 points (11.7 to 15.4) |
| 2. None of the three falls by more than 2 points | **Met** |
| 3. ISEAR and MELD do not fall by more than 2 points | **Met** |

![Bars of balanced accuracy for the public and retrained models on five sets. The gain is large except on CMU-MOSEI](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_performance.png)

**Figure 4.** Balanced accuracy with 95% intervals. Dotted lines mark guessing.

**Table 5b. Other measures for the retrained model, choosing among the emotions each set has**

| Test set | Balanced accuracy | Accuracy | Accuracy if always the commonest | Macro F1 | Weighted F1 | AUROC | AUPRC | Brier score / equal shares | Calibration error |
|---|---|---|---|---|---|---|---|---|---|
| crowd-enVENT, life events | 70.6% | 74.5% | 35.6% | 0.702 | 0.743 | 0.942 | 0.783 | 0.360 / 0.857 | 0.046 |
| CMU-MOSEI, speech transcripts | 25.8% | 43.3% | 57.1% | 0.234 | 0.451 | 0.682 | 0.239 | 0.713 / 0.857 | 0.037 |
| BRIGHTER, social media | 54.8% | 57.0% | 32.0% | 0.525 | 0.577 | 0.839 | 0.576 | 0.580 / 0.833 | 0.046 |
| ISEAR, life events | 74.5% | 74.5% | 20.3% | 0.742 | 0.742 | 0.938 | 0.837 | 0.351 / 0.800 | 0.031 |
| MELD, TV lines | 41.9% | 48.0% | 48.1% | 0.366 | 0.492 | 0.775 | 0.375 | 0.676 / 0.857 | 0.048 |

**On CMU-MOSEI and MELD, plain accuracy was no better than, or below, always giving the commonest answer.** Balanced accuracy was above guessing on every set.

### 5.5 Each emotion

**Table 6. Performance for each emotion**

| Test set | Emotion | Number | Precision | Recall | Specificity | F1 | AUROC |
|---|---|---|---|---|---|---|---|
| CMU-MOSEI | Anger | 119 | 19.3% | 13.4% | 95.5% | 0.158 | 0.711 |
| CMU-MOSEI | Disgust | 66 | 17.1% | 31.8% | 93.4% | 0.222 | 0.808 |
| CMU-MOSEI | Fear | 44 | 4.5% | 11.4% | 93.2% | 0.065 | 0.665 |
| CMU-MOSEI | Happiness | 915 | 69.3% | 60.7% | 64.2% | 0.647 | 0.688 |
| CMU-MOSEI | Sadness | 219 | 30.8% | 15.1% | 94.6% | 0.202 | 0.607 |
| CMU-MOSEI | Surprise | 33 | 8.6% | 21.2% | 95.3% | 0.123 | 0.674 |
| CMU-MOSEI | Neutral | 206 | 18.9% | 27.2% | 82.8% | 0.223 | 0.620 |
| crowd-enVENT | Anger | 97 | 61.4% | 63.9% | 95.9% | 0.626 | 0.942 |
| crowd-enVENT | Disgust | 115 | 77.4% | 71.3% | 97.4% | 0.742 | 0.966 |
| crowd-enVENT | Fear | 112 | 68.8% | 76.8% | 95.8% | 0.726 | 0.950 |
| crowd-enVENT | Happiness | 371 | 87.6% | 85.7% | 93.3% | 0.866 | 0.964 |
| crowd-enVENT | Sadness | 116 | 58.0% | 81.0% | 92.7% | 0.676 | 0.947 |
| crowd-enVENT | Surprise | 117 | 73.6% | 69.2% | 96.9% | 0.714 | 0.935 |
| crowd-enVENT | Neutral | 114 | 70.7% | 46.5% | 97.6% | 0.561 | 0.888 |

![Two confusion matrices. Life events fall mostly on the diagonal; speech transcripts are spread out](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_confusion.png)

**Figure 5.** What each labeled emotion was called, in percent of its row.

![Dots showing the share of each emotion found before and after retraining on speech transcripts. Neutral falls and happiness and disgust rise](https://arianaanderson.github.io/act-toolbox/docs/papers/figures/words_by_emotion.png)

**Figure 6.** Share of each emotion found in speech transcripts, before and after retraining.

On transcripts, the retrained model found neutral far less often (74.8% to 27.2%). **An emotion reported for ordinary talk may not be real.**

### 5.6 Continuous emotion

Not applicable. The model names categories.

### 5.7 Interpretation

Not studied beyond the confusions above.

### 5.8 Sensitivity

**Balanced accuracy by text length (middle length of each third)**

| Test set | Shortest third | Middle third | Longest third |
|---|---|---|---|
| CMU-MOSEI, speech transcripts | 25.8% (12 words) | 22.6% (20 words) | 27.3% (32 words) |
| crowd-enVENT, life events | 61.7% (6 words) | 67.6% (12 words) | 83.8% (36 words) |

Longer descriptions of events were easier. Length made no steady difference in transcripts. Leaving out one training source was not tested.

### 5.9 Generalization and groups

BRIGHTER and ISEAR came from sources not used in training, and both improved clearly. **Groups by age, sex, race, or region could not be compared,** because we have no such details. Mistakes in automatic transcripts, other languages, and clinical groups were not tested.

### 5.10 Speed

| Measure | Value |
|---|---|
| Size of the 8-bit version | 125.9 MB |
| Time to load, on the training computer | 0.422 s |
| Time for a passage of 110 word pieces | 0.04 s |
| Memory in use; time in a browser | Not measured |

### 5.11 Adding text rated good or bad

**Neither added source improved the naming of emotions, so the model was not changed.** The average change on the three deciding sets was -0.9 points (-1.9 to 0.1) with comments, the one chosen on development data, and -0.6 points (-1.5 to 0.4) with spoken opinions. Comments also just missed the second rule, falling 2.03 points on BRIGHTER. Both models told good from bad better than the present one. For spoken opinions from the same source as training, the gain was 13.1 points (Supplementary Tables 5 and 6). A [companion paper](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md) gives the full methods and results.

## 6. Discussion

### 6.1 Main findings

Further training raised balanced accuracy by 10 to 35 points on four of five sets. The exception was transcripts of natural speech (25.8%), where the gain could be zero. That is the set most like a Voice Sample.

### 6.2 Why transcripts are hard

- Raters watched the video, so a face or tone may have set the label.
- Much ordinary talk has no clear emotion in its words.
- In crowd-enVENT and ISEAR, people were asked to describe an emotional event, so the words name or imply it.

Ratings of good or bad did not help. They made the model better at good or bad, but not at telling one emotion from another. One likely reason is that a bad rating fits anger, disgust, fear, and sadness equally. We did not test this.

### 6.3 Comparison with earlier work

The fair comparison is with the public model on the same texts, given above. Published results on these sets use other emotion groups or allow several answers, so we do not compare with them.

### 6.4 What the model may really be learning

- **Topic.** A text about an exam may be called fear, whatever the writer felt.
- **Emotion words.** Texts that name a feeling are easier. We did not remove such words to test this.
- **Source style.** Each source has its own style and its own mix of emotions.

### 6.5 Possible uses

Exploratory description of what people talk about, in groups, beside the voice results. It must not be used to diagnose, screen, or judge suicide risk.

### 6.6 Strengths

- Rules published first, the main test scored once, and all its rules met.
- Two test sources never used in training.
- Two sets have labels from the writers themselves.
- Runs on the participant's device.

### 6.7 Limits

1. On natural speech it is wrong about three times in four by balanced accuracy.
2. It reports emotion too readily in ordinary talk.
3. Most training text was written, not spoken.
4. It has not been tested on Whisper's transcripts or on one-minute samples.
5. Labels mix the writer's own feeling with readers' impressions.
6. Our emotion groups are broad.
7. No results by age, sex, race, or dialect. Bias against some groups is possible and unmeasured.
8. English only. Sarcasm and understatement are often missed.
9. One training run for each model.
10. The test of good or bad ratings used the five test sets a second time, and the comment ratings came mostly from an AI.

### 6.8 Next steps

1. Label ACT transcripts, with consent and approval, by trained raters who see only the text.
2. Add more transcripts of neutral, everyday speech to training.
3. Test the effect of transcription mistakes.
4. Test words and voice together against ratings of the whole recording.

### 6.9 Conclusion

A small retrained language model names emotion well in descriptions of emotional events and poorly in transcripts of ordinary speech. In a Voice Sample its answer is a rough description of the words, not a measure of mood.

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

**Supplementary Table 2. Full feature list.** 768 unnamed values from the first position of the last layer.

**Supplementary Table 3. Settings tried**

| Plan | Steps | Shares: crowd-enVENT / EmpatheticDialogues / CMU-MOSEI / GoEmotions / MELD | Average development score |
|---|---|---|---|
| **w1, chosen** | 1,500 | 25 / 20 / 25 / 15 / 15 | 0.576 |
| w2 | 2,500 | 25 / 15 / 35 / 10 / 15 | 0.575 |

**Supplementary Table 4. Sensitivity.** See Section 5.8. Development scores of w1 by source: EmpatheticDialogues 0.766, crowd-enVENT 0.729, GoEmotions 0.639, MELD 0.414, CMU-MOSEI 0.330.

**Supplementary Table 5. Naming emotions after adding text rated good or bad (balanced accuracy)**

| Test text | Number | Present model | Comments added: change in points (95% interval) | Spoken added: change in points (95% interval) |
|---|---|---|---|---|
| crowd-enVENT, life events | 1,042 | 70.6% | -0.3 (-2.0 to 1.4) | -0.5 (-2.1 to 1.2) |
| CMU-MOSEI, speech transcripts | 1,602 | 25.8% | -0.4 (-2.0 to 1.4) | -0.3 (-2.1 to 1.3) |
| BRIGHTER, social media | 1,382 | 51.1% | -2.0 (-3.9 to -0.3) | -0.9 (-2.7 to 0.7) |
| ISEAR, life events | 5,182 | 69.4% | -1.2 (-1.9 to -0.5) | -0.9 (-1.5 to -0.2) |
| MELD, TV lines | 2,610 | 41.9% | -1.3 (-3.1 to 0.4) | +0.2 (-1.3 to 1.8) |

**Supplementary Table 6. Telling good from bad, leaving out texts rated neither (guessing is 50%)**

| Test text | Number | Present model | Comments added: change in points (95% interval) | Spoken added: change in points (95% interval) |
|---|---|---|---|---|
| YouTube comments | 1,978 | 79.0% | +1.7 (0.6 to 2.9) | +1.3 (0.3 to 2.2) |
| CMU-MOSEI, spoken opinions | 1,108 | 72.8% | +3.0 (1.5 to 4.5) | +13.1 (10.8 to 15.1) |
| CMU-MOSI, spoken movie reviews | 1,828 | 77.9% | +1.4 (0.4 to 2.4) | +2.6 (1.4 to 3.7) |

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
sh retrain.sh ../../act-work data words check
```

The [`reproduce/`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/README.md) folder is separate from the website and explains every stage. Results are written to a new folder, so the published models are not changed.

**What we checked.** The first 200 of 1,500 steps were repeated, and the training loss was the same as the original at both points checked (2.369 and 1.475). The full training has not been repeated. Retraining on another processor or another version of PyTorch may give a slightly different model, because the order of rounding changes. The commands above that download the data have not been run from start to finish on an empty computer.

Access needs the lab's permission for use beyond reading: see [the terms](https://github.com/ArianaAnderson/act-toolbox/blob/main/LICENSE.md).

## Where everything is

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect the text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 word_data.py /home/user/workspace/v2` | `v2/texts.csv` |
| Train | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w1 --frozen 6` | `v2/w1/, v2/q1.log` |
| Train the alternative (not used) | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w2 --frozen 6 --steps 2500 --shares envent=.25,empathetic=.15,mosei=.35,goemotions=.1,meld=.15` | `v2/w2/, v2/w2.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/w1 /home/user/workspace/v2/words-w1` | `act/voice-sample/word-models/words-v2/ (copied there)` |
| Score the final tests | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_words.py /home/user/workspace/v2 test /home/user/workspace/v2/words-w1 80` | `act/voice-sample/word-emotion/final_words.json` |
| Later test: collect YouTube text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 get_youtube.py /home/user/workspace/v2` | `v2/youtube.csv` |
| Later test: add comments | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-comments comments` | `v2/yt-comments/` |
| Later test: add spoken opinions | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-spoken spoken` | `v2/yt-spoken/` |
| Later test: package both | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/yt-comments /home/user/workspace/v2/words-yt-comments (and the same for yt-spoken)` | `v2/words-yt-comments/, v2/words-yt-spoken/` |
| Later test: score | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_youtube.py /home/user/workspace/v2` | `act/voice-sample/word-emotion/youtube_final.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/v2/texts.csv` | All 91,656 texts with labels and parts | Remade by `word_data.py` |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Retrained, full precision | `/home/user/workspace/v2/w1/model.safetensors` | [words.safetensors](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/words.safetensors), 499 MB |
| As used on the website, 8-bit | `/home/user/workspace/act/voice-sample/word-models/words-v2/` | [words-v2](https://github.com/ArianaAnderson/act-toolbox/tree/main/voice-sample/word-models/words-v2), 126 MB |

The repository was at `/home/user/workspace/act`, a copy of [ArianaAnderson/act-toolbox](https://github.com/ArianaAnderson/act-toolbox). The paths of all models are together in [`reproduce/PATHS.md`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/PATHS.md).

## Reporting guidelines

This paper follows the headings of the outline supplied by Dr. Anderson, and draws on [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) (Collins et al., 2024) and on advice for speech emotion work by [Antoniou et al. (2023)](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) and [Wu et al. (2024)](https://arxiv.org/abs/2402.13018). A full TRIPOD+AI checklist has not been completed. This is not a clinical prediction model. The [MSP-Podcast corpus](https://lab-msp.com/MSP/MSP-Podcast.html), a large set of natural speech, needs an agreement with its owners and was not available to us directly.

## Funding, authorship, and interests

ACT is supported by the Brain & Behavior Research Foundation, Grant #34030. **Authors: to be determined.** Contributions and competing interests: to be completed. Written with AI assistance (Perplexity). Draft, not peer reviewed.

## References

1. Antoniou N, Katsamanis A, Giannakopoulos T, Narayanan S. Designing and evaluating speech emotion recognition systems: a reality check case study with IEMOCAP. ICASSP 2023. <https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf>
2. BRIGHTER: human-annotated textual emotion recognition datasets. 2025. <https://openreview.net/pdf?id=iB5FbXmqUw>
3. Barrett LF, Adolphs R, Marsella S, Martinez AM, Pollak SD. Emotional expressions reconsidered. Psychological Science in the Public Interest. 2019;20(1):1-68. <https://doi.org/10.1177/1529100619832930>
4. Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>
5. GoEmotions: a dataset of fine-grained emotions. 2020. <https://arxiv.org/abs/2005.00547>
6. Poria S, Hazarika D, Majumder N, Naik G, Cambria E, Mihalcea R. MELD: a multimodal multi-party dataset for emotion recognition in conversations. ACL 2019. 2019:527-536. <https://doi.org/10.18653/v1/P19-1050>
7. Towards empathetic open-domain conversation models: a new benchmark and dataset (EmpatheticDialogues). 2019. <https://arxiv.org/abs/1811.00207>
8. Wu H, Chou HC, Chang KW, and others. EMO-SUPERB: an in-depth look at speech emotion recognition. 2024. <https://arxiv.org/abs/2402.13018>
9. Zadeh A, Liang PP, Poria S, Cambria E, Morency LP. Multimodal language analysis in the wild: CMU-MOSEI dataset and interpretable dynamic fusion graph. ACL 2018. 2018:2236-2246. <https://doi.org/10.18653/v1/P18-1208>
10. crowd-enVENT: event descriptions and appraisals. Computational Linguistics. 2023. <https://aclanthology.org/2023.cl-1.1/>
