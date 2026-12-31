"""Text of the emotion-in-words paper. See build_papers.py."""
from build_papers import *


def build():
    """The words paper."""
    p, s = WORDS["sets"], N["speed"]["words"]          # the planned test, all seven emotions allowed
    w, t = N["words"], N["data"]["texts"]
    bal = lambda k, v="new": pc(p[k][v]["balanced_accuracy"])
    name = {"envent": "crowd-enVENT", "empathetic": "EmpatheticDialogues", "mosei": "CMU-MOSEI", "goemotions": "GoEmotions", "meld": "MELD", "brighter": "BRIGHTER", "isear": "ISEAR"}
    emotions = ("happiness", "sadness", "anger", "fear", "disgust", "surprise", "neutral")
    order = [f"{k} train" for k in ("envent", "empathetic", "mosei", "goemotions", "meld")] + ["envent test", "mosei test", "brighter test", "isear check", "meld check"]
    who = {"envent": "writers", "empathetic": "writers", "mosei": "videos", "meld": "conversations"}
    part = lambda k: "Training" if k.endswith("train") else "Test"
    # The later test of adding YouTube text rated good or bad
    y = json.loads((ROOT / "voice-sample/word-emotion/youtube_final.json").read_text())
    change = lambda r, m: f"{r[m]['gain'] * 100:+.1f} ({span(r[m]['gain_95'])})"
    mean = lambda m: f"{y['rule'][m]['mean_gain'] * 100:+.1f} points ({span(y['rule'][m]['mean_gain_95'])})"
    rated = {"comments": "YouTube comments", "spoken": "CMU-MOSEI, spoken opinions", "reviews": "CMU-MOSI, spoken movie reviews"}
    rows = lambda part, names: [[names[k], f"{r['texts']:,}", pc(r["present"]["balanced_accuracy"]), change(r, "comments"), change(r, "spoken")] for k, r in part.items()]
    heads = ["Test text", "Number", "Present model", "Comments added: change in points (95% interval)", "Spoken added: change in points (95% interval)"]
    write("EMOTION_IN_WORDS.md", "Naming Emotion in What Was Said with a Retrained RoBERTa Model: Development and Testing", [
f"""## 2. Abstract

**Background.** What people say carries emotion apart from how they sound. ACT writes down each Voice Sample on the participant's device and needs a small language model to describe the words. Public models learned mostly from social media, which differs from people talking about their lives.

**Objective.** To share out seven emotions (anger, disgust, fear, happiness, sadness, surprise, neutral) for a passage of English text, and to improve on the public model used before.

**Methods.** A RoBERTa model (a transformer, not a CNN) already trained on Reddit comments was given a new seven-emotion output. Its top six of twelve layers were trained further in PyTorch on 70,831 public texts: descriptions of life events, transcripts of people talking in videos, Reddit comments, and television lines. Plan and rules were published first. Testing used 11,818 texts from five sets, two of them from sources never used in training. Each was scored once. Intervals resampled whole writers, videos, or conversations.

**Results.** Balanced accuracy rose from {bal('envent','old')} to {bal('envent')} on life events, {bal('brighter','old')} to {bal('brighter')} on social media, and {bal('isear','old')} to {bal('isear')} on a second set of life events. On transcripts of natural speech, the closest to ACT's use, it went from {bal('mosei','old')} to {bal('mosei')}, a gain that could be zero ({span(p['mosei']['gain_95'])} points; guessing is 14.3%). There, plain accuracy ({pc(w['new']['mosei']['accuracy'])}) was below always answering happiness ({pc(w['new']['mosei']['always_commonest']['accuracy'])}), and neutral passages were recognized {pc(p['mosei']['new']['found']['neutral'])} of the time, down from {pc(p['mosei']['old']['found']['neutral'])}. All three published rules were met.

**Conclusions.** The model names emotion well when people describe an emotional event, and poorly in ordinary talk, where it often reports emotion that raters did not. It suits exploratory research on groups. It has not been tested on ACT transcripts, in patients, or in one-minute speech samples.""",
"""## 3. Introduction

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

The rules for replacing the public model were published before training. No other hypothesis was registered.""",
"""## 4. Methods

### 4.1 Design

A public language model was trained further on public text and tested on separate text (Figure 1).

""" + figure("words_pipeline", 1, "Seven steps from five public text sources through word pieces and RoBERTa layers to seven shares and tests", "From text to seven shares.") + """

### 4.2 Data sources and people

""" + DATA_TEXT + """

#### What the starting model had learned from

RoBERTa learned general English from a large body of web text and books. [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions) was then tuned by its author on GoEmotions. That data set is therefore in both the starting model and our training.

### 4.3 Emotion labels

**What is predicted.** A share for each of seven emotions, adding to 1. Each source uses its own names, which we grouped:

""" + table("How each source's labels were grouped", ["Emotion", "crowd-enVENT", "EmpatheticDialogues", "GoEmotions"], [
    ["Anger", "anger", "angry, annoyed, furious", "anger, annoyance, disapproval"], ["Disgust", "disgust", "disgusted", "disgust"], ["Fear", "fear", "afraid, terrified, anxious, apprehensive", "fear, nervousness"],
    ["Happiness", "joy, pride, relief", "joyful, excited, grateful, content, proud", "joy, amusement, approval, excitement, gratitude, love, optimism, relief, pride, admiration, desire, caring"],
    ["Sadness", "sadness, guilt, shame", "sad, devastated, lonely, disappointed, ashamed, embarrassed, guilty", "sadness, disappointment, embarrassment, grief, remorse"], ["Surprise", "surprise", "surprised", "surprise, realization, confusion, curiosity"], ["Neutral", "no emotion", "none", "neutral"]]) + """

MELD already uses these seven names, with joy counted as happiness. In CMU-MOSEI the highest-rated emotion was the label, zero on everything was neutral, and ties were left out. **These groupings are our choice,** and they are broad: "surprise" includes confusion and curiosity, and "happiness" includes caring and desire.

Labels in crowd-enVENT and ISEAR come from the writer. The rest were given by readers or viewers. CMU-MOSEI and MELD raters also saw and heard the speaker, so some labels rest on signs that are not in the words.

### 4.4 Preparing the text

""" + table("Table 2. Text acquisition and preprocessing", ["Parameter", "Value"], [
    ["Input", "Plain English text, one text at a time"], ["Sampling rate, bit depth, channels", "Not applicable"], ["Splitting", "RoBERTa word pieces (byte-pair encoding), 50,265 in the vocabulary"], ["Longest in training", "128 word pieces; the rest is cut off"],
    ["Stop words, stemming, spelling correction", "Not used"], ["Repeated texts", "A training text that also appears in a test or development set was removed"], ["On the website", "The transcript comes from Whisper, and staff can correct it"]]) + """

### 4.5 Passages

| Unit | Length | Overlap |
|---|---|---|
| Training or test text, scored whole | 1 word up to 128 word pieces | - |
| Passage of a transcript on the website | Whole sentences joined, up to 80 words | None |

Longer passages count more in the average. A transcript under five words has no result. The 80-word length was chosen on development data.

### 4.6 Acoustic features

Not used. The model never hears the voice.

### 4.7 Learned features

""" + table("Table 3. From text to features", ["Step", "What is done", "Size of the result, for n word pieces"], [
    ["1. Word pieces", "Text is cut into known pieces, with a start and end mark", "n"], ["2. Lookup", "Each piece and its position become numbers", "n x 768"], ["3. Layers 1 to 6", "Every piece is compared with every other. Unchanged", "n x 768"],
    ["4. Layers 7 to 12", "The same kind of layer, trained further here", "n x 768"], ["5. First position", "The values at the start mark stand for the whole text", "**768 features**"], ["6. Last step", "One dense layer (tanh), then a linear step", "7"]]) + """

The 768 features have no names. **Starting model:** [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions), MIT license; the exact version is in [`settings.json`](""" + REPO + """reproduce/settings.json).

### 4.8 Feature selection

None. All features are used.

### 4.9 Model

@@MODEL_TYPE@@

""" + table("Table 4. Model and training settings", ["Setting", "Value"], [
    ["Type", "RoBERTa base, 12 layers, width 768, 12 attention heads"], ["Fixed", "Lookup tables and layers 1 to 6"], ["Trained", f"Layers 7 to 12 and the last step: {s['trained_numbers']:,} of {s['all_numbers']:,} numbers"], ["Starting last step", "The public model's 28 outputs, averaged by our groups"],
    ["Optimizer", "AdamW, weight decay 0.01"], ["Learning rate", "0.00002; warm-up over 10% of steps, then a straight fall"], ["Batch size and steps", "32 texts x 1,500 steps = 48,000 draws"], ["Loss", "Cross-entropy, label smoothing 0.1"], ["Gradient limit", "1.0"],
    ["Early stopping", "None"], ["Random seed and runs", "0; one run"], ["Time", "51 minutes on 2 processor cores"]]) + """

**Compared with** the public model used before, with its 28 outputs grouped the same way. Word lists, bag-of-words models, and larger language models were not tested.

### 4.10 Training and choice of settings

@@ROUTINE@@

Two training plans were compared on development data (Supplementary Table 3). The shorter was chosen. Text length on the website was also chosen there.

**A later test: text rated good or bad.** After the model was chosen and tested, we asked whether YouTube text rated good or bad would improve it. The [plan and rule](""" + REPO + """voice-sample/word-emotion/YOUTUBE_PLAN.md) were published before this training. Two more models were trained the same way for 1,875 steps, with 20% of texts drawn from one added source:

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

@@LIBRARIES@@

### 4.16 Ethics

""" + ETHICS,
"## 5. Results\n\n### 5.1 Sample\n\n" + table("Table 1. Sample characteristics", ["Source", "Used for", "Texts", "Groups kept together", "Mean words", "Median", "Longest"], [
    [name[k.split()[0]], part(k), f"{t[k]['texts']:,}", f"{t[k]['groups']:,} {who[k.split()[0]]}" if k.split()[0] in who else "Not named", f"{t[k]['words_mean']:.1f}", f"{t[k]['words_median']:.0f}", t[k]["words_max"]] for k in order]
    + [["**Total**", "Training", f"**{sum(t[k]['texts'] for k in order if k.endswith('train')):,}**", "", "", "", ""], ["**Total**", "Test", f"**{sum(t[k]['texts'] for k in order if not k.endswith('train')):,}**", "", "", "", ""]]) + "\n\n" + figure("words_lengths", 2, "Bars of average words in each source, from about 8 in MELD to about 23 in ISEAR", "Average length of the texts.") + """

### 5.2 Labels

""" + table("Texts for each emotion", ["Source", "Used for", *(e.capitalize() for e in emotions)], [[name[k.split()[0]], part(k), *(f"{t[k]['emotions'].get(e, 0):,}" if e in t[k]["emotions"] else "-" for e in emotions)] for k in order]) + "\n\n" + figure("words_labels", 3, "Stacked bars of training texts by emotion. GoEmotions is the largest and is mostly happiness and neutral", "Training texts by emotion, before sampling.") + """

### 5.3 Acoustic characteristics

Not applicable.

### 5.4 Main results

""" + table("Table 5a. The planned test, scored once", ["Test set", "Texts", "Guessing", "Public model", "Retrained (95% interval)", "Change in points (95% interval)"], [
    [TEXTS[k], f"{p[k]['texts']:,}", pc(p[k]["chance"]), bal(k, "old"), f"**{bal(k)}** ({span(p[k]['new']['interval_95'])})", f"{p[k]['gain'] * 100:+.1f} ({span(p[k]['gain_95'])})"] for k in TEXTS]) + """

| Rule published before training | Result |
|---|---|
| 1. Average gain on the three deciding sets is above 0 | **Met:** +13.6 points (11.7 to 15.4) |
| 2. None of the three falls by more than 2 points | **Met** |
| 3. ISEAR and MELD do not fall by more than 2 points | **Met** |

""" + figure("words_performance", 4, "Bars of balanced accuracy for the public and retrained models on five sets. The gain is large except on CMU-MOSEI", "Balanced accuracy with 95% intervals. Dotted lines mark guessing.") + "\n\n" + table("Table 5b. Other measures for the retrained model, choosing among the emotions each set has", ["Test set", "Balanced accuracy", "Accuracy", "Accuracy if always the commonest", "Macro F1", "Weighted F1", "AUROC", "AUPRC", "Brier score / equal shares", "Calibration error"], [
    [TEXTS[k], pc(x["balanced_accuracy"]), pc(x["accuracy"]), pc(x["always_commonest"]["accuracy"]), d3(x["macro_f1"]), d3(x["weighted_f1"]), d3(x["auroc_one_vs_rest"]), d3(x["auprc_one_vs_rest"]), f"{x['brier']:.3f} / {x['brier_equal_shares']:.3f}", d3(x["calibration_error"])] for k in TEXTS for x in [w["new"][k]]]) + f"""

**On CMU-MOSEI and MELD, plain accuracy was no better than, or below, always giving the commonest answer.** Balanced accuracy was above guessing on every set.

### 5.5 Each emotion

""" + by_emotion(w["new"], {e: e.capitalize() for e in emotions}, {"mosei": "CMU-MOSEI", "envent": "crowd-enVENT"}) + "\n\n" + figure("words_confusion", 5, "Two confusion matrices. Life events fall mostly on the diagonal; speech transcripts are spread out", "What each labeled emotion was called, in percent of its row.") + "\n\n" + figure("words_by_emotion", 6, "Dots showing the share of each emotion found before and after retraining on speech transcripts. Neutral falls and happiness and disgust rise", "Share of each emotion found in speech transcripts, before and after retraining.") + f"""

On transcripts, the retrained model found neutral far less often ({pc(p['mosei']['old']['found']['neutral'])} to {pc(p['mosei']['new']['found']['neutral'])}). **An emotion reported for ordinary talk may not be real.**

### 5.6 Continuous emotion

Not applicable. The model names categories.

### 5.7 Interpretation

Not studied beyond the confusions above.

### 5.8 Sensitivity

""" + table("Balanced accuracy by text length (middle length of each third)", ["Test set", "Shortest third", "Middle third", "Longest third"], [[TEXTS[k], *(f"{pc(q['balanced_accuracy'])} ({q['median_words']:.0f} words)" for q in x)] for k, x in w["by_length"].items()]) + """

Longer descriptions of events were easier. Length made no steady difference in transcripts. Leaving out one training source was not tested.

### 5.9 Generalization and groups

BRIGHTER and ISEAR came from sources not used in training, and both improved clearly. **Groups by age, sex, race, or region could not be compared,** because we have no such details. Mistakes in automatic transcripts, other languages, and clinical groups were not tested.

### 5.10 Speed

""" + f"""| Measure | Value |
|---|---|
| Size of the 8-bit version | {s['megabytes']} MB |
| Time to load, on the training computer | {s['load_seconds']} s |
| Time for a passage of 110 word pieces | {s['seconds_for_one_piece_median']} s |
| Memory in use; time in a browser | Not measured |

### 5.11 Adding text rated good or bad

**Neither added source improved the naming of emotions, so the model was not changed.** The average change on the three deciding sets was {mean('comments')} with comments, the one chosen on development data, and {mean('spoken')} with spoken opinions. Comments also just missed the second rule, falling 2.03 points on BRIGHTER. Both models told good from bad better than the present one. For spoken opinions from the same source as training, the gain was {y['good_or_bad']['spoken']['spoken']['gain'] * 100:.1f} points (Supplementary Tables 5 and 6). A [companion paper](""" + REPO + f"""docs/papers/YOUTUBE_RATINGS.md) gives the full methods and results.""",
f"""## 6. Discussion

### 6.1 Main findings

Further training raised balanced accuracy by 10 to 35 points on four of five sets. The exception was transcripts of natural speech ({bal('mosei')}), where the gain could be zero. That is the set most like a Voice Sample.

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

A small retrained language model names emotion well in descriptions of emotional events and poorly in transcripts of ordinary speech. In a Voice Sample its answer is a rough description of the words, not a measure of mood.""",
"## Supplementary tables\n\n" + PACKAGES + "\n\n**Supplementary Table 2. Full feature list.** 768 unnamed values from the first position of the last layer.\n\n" + table("Supplementary Table 3. Settings tried", ["Plan", "Steps", "Shares: crowd-enVENT / EmpatheticDialogues / CMU-MOSEI / GoEmotions / MELD", "Average development score"], [
    ["**w1, chosen**", "1,500", "25 / 20 / 25 / 15 / 15", "0.576"], ["w2", "2,500", "25 / 15 / 35 / 10 / 15", "0.575"]]) + "\n\n**Supplementary Table 4. Sensitivity.** See Section 5.8. Development scores of w1 by source: EmpatheticDialogues 0.766, crowd-enVENT 0.729, GoEmotions 0.639, MELD 0.414, CMU-MOSEI 0.330.\n\n" + table("Supplementary Table 5. Naming emotions after adding text rated good or bad (balanced accuracy)", heads, rows(y["emotions"], TEXTS)) + "\n\n" + table("Supplementary Table 6. Telling good from bad, leaving out texts rated neither (guessing is 50%)", heads, rows(y["good_or_bad"], rated)),
closing("words", "barrett brighter collins demszky envent poria rashkin zadeh antoniou wu".split())])
