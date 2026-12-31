"""Text of the paper on training with YouTube good or bad ratings. See build_papers.py.

Numbers come from ../../voice-sample/word-emotion/youtube_final.json (the test, scored
once) and youtube_numbers.json (counts, made by youtube_numbers.py).
"""
from build_papers import *


def build():
    """The YouTube ratings paper."""
    y = json.loads((ROOT / "voice-sample/word-emotion/youtube_final.json").read_text())
    n = json.loads((HERE / "youtube_numbers.json").read_text())
    emotions, two, three, rule, other = y["emotions"], y["good_or_bad"], y["good_bad_or_neither"], y["rule"], n["other_measures"]
    used, repeat, size = n["drawn"], n["spoken_repeats"], N["speed"]["words"]
    rated = {"comments": "YouTube comments", "spoken": "CMU-MOSEI, spoken opinions", "reviews": "CMU-MOSI, movie reviews"}
    models = {"present": "Present", "comments": "Comments added", "spoken": "Spoken added"}
    seven = ("anger", "disgust", "fear", "happiness", "sadness", "surprise", "neutral")
    signed = lambda v: f"{v * 100:+.1f}"
    change = lambda r, m: f"{signed(r[m]['gain'])} ({span(r[m]['gain_95'])})"
    mean = lambda m: f"{signed(rule[m]['mean_gain'])} points (95% interval {span(rule[m]['mean_gain_95'])})"
    score = lambda r: pc(r["present"]["balanced_accuracy"])
    found = lambda m, e: pc(emotions["mosei"][m]["found"][e])
    rows = lambda part, names: [[names[k], f"{r['texts']:,}", pc(r["chance"]), f"{score(r)} ({span(r['present']['interval_95'])})", change(r, "comments"), change(r, "spoken")] for k, r in part.items()]
    heads = ["Test text", "Number", "Guessing", "Present model (95% interval)", "Comments added: change in points (95% interval)", "Spoken added: change in points (95% interval)"]
    t = n["texts"]
    labels = {"comments": "YouTube comments", "spoken": "CMU-MOSEI, spoken opinions", "reviews": "CMU-MOSI, movie reviews"}
    parts = {"train": "Training", "dev": "Development", "test": "Test"}
    order = ["comments train", "spoken train", "comments dev", "spoken dev", "comments test", "spoken test", "reviews test"]
    dev = {"present": {"dev": {"empathetic": .766, "envent": .729, "goemotions": .639, "meld": .414, "mosei": .330}, "dev_average": .576}, **y["dev"]}
    sources = {"envent": "crowd-enVENT", "empathetic": "EmpatheticDialogues", "goemotions": "GoEmotions", "meld": "MELD", "mosei": "CMU-MOSEI"}
    write("YOUTUBE_RATINGS.md", "Does Training on YouTube Text Rated Good or Bad Improve a Model That Names Emotions? Development and Testing", [
f"""**This is a companion to the [words paper](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md), not an independent study.** It uses the same starting model, emotion training text, and five emotion test sets, and that paper summarizes these results in Section 5.11. The two should not be submitted as if they were separate evidence.""",
f"""## 2. Abstract

**Background.** Text labeled with an emotion is scarce. Text rated good or bad is plentiful, much of it from YouTube. ACT uses a small language model to name seven emotions in what a person says.

**Objective.** To test whether adding YouTube text rated good, bad, or neither helps that model name emotions.

**Methods.** The plan and the rule for replacing the present model were published first. Two new RoBERTa models (transformers, not CNNs) were trained in PyTorch like the present one, with one-fifth of the training draws taken from an added source: comments under YouTube videos, rated mostly by an AI, or transcripts of spoken YouTube opinions, rated by people. A rating counted toward a group of emotions: good for happiness; bad for anger, disgust, fear, and sadness; neither for neutral and surprise. All three models were scored once on 11,818 texts in five emotion sets and 6,430 rated texts. Intervals resampled whole writers, videos, or conversations where these were known.

**Results.** Neither source improved emotion naming. Average balanced accuracy on the three deciding sets changed by {signed(rule['comments']['mean_gain'])} points with comments ({span(rule['comments']['mean_gain_95'])}) and {signed(rule['spoken']['mean_gain'])} with spoken opinions ({span(rule['spoken']['mean_gain_95'])}). Both models told good from bad better than the present one. The largest gain was {two['spoken']['spoken']['gain'] * 100:.1f} points, for the spoken model on text from its own source. Most spoken passages ({repeat['also_in_emotion_training']:,} of {repeat['passages']:,}) had already been used to teach emotions. Of those rated neither, only {repeat['groups_agree_by_rating']['neither']:.0%} had an emotion label of neutral or surprise.

**Conclusions.** In this design, good or bad ratings taught good or bad, not which emotion. The website model was not changed. Each model was trained once, and the five emotion sets had been used once before, so small effects in either direction remain possible.""",
"""## 3. Introduction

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

The rule for replacing the present model was published before training. No other hypothesis was registered.""",
f"""## 4. Methods

### 4.1 Design

Two new models were trained and compared with the present one on the same texts (Figure 1). The [plan]({REPO}voice-sample/word-emotion/YOUTUBE_PLAN.md) fixed the data, models, settings, comparison, and rule before training.

""" + figure("youtube_pipeline", 1, "Seven steps from emotion-labeled text and added YouTube ratings through one RoBERTa model to seven shares and tests", "How ratings were added to training.") + """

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

""" + table("Table 2. Text acquisition and preprocessing", ["Parameter", "Value"], [
    ["Input", "Plain English text, one text at a time"], ["Sampling rate, bit depth, channels", "Not applicable"], ["Splitting", "RoBERTa word pieces (byte-pair encoding)"],
    ["Longest in training", "128 word pieces; the rest is cut off"], ["Comments", "Curly quotes made straight; names after @ removed; extra spaces removed"], ["Language check", "`py3langid`; comments not judged English were dropped"],
    ["Repeated texts", "The same comment was kept once. A rated text over 15 letters or digits long that also appears in any test set was removed from training"], ["Stop words, stemming, spelling correction", "Not used"]]) + """

### 4.5 Passages

In training, each text was read whole, up to 128 word pieces. In the final test, texts were read as on the website: whole sentences joined into passages of up to 80 words, with longer passages counting more.

### 4.6 Acoustic features

Not used. The models never hear the voice.

### 4.7 Learned features

As for the present model: 768 unnamed values from the first position of RoBERTa's last layer, then one dense layer and a linear step to seven shares. **Starting model:** [SamLowe/roberta-base-go_emotions](https://huggingface.co/SamLowe/roberta-base-go_emotions). Both new models started from it, not from the present ACT model.

### 4.8 Feature selection

None.

### 4.9 Models

@@MODEL_TYPE@@

""" + table("Table 3. The three models", ["Model", "Added text", "Share of draws from it", "Steps", "Draws from emotion text", "Draws from added text", "Different added texts drawn"], [
    ["Present (`w1`)", "None", "-", "1,500", "48,000", "-", "-"],
    ["Comments added", f"{t['comments train']['texts']:,} comments available", "20%", "1,875", f"{60000 - used['comments']['draws']:,}", f"{used['comments']['draws']:,}", f"{used['comments']['different_texts']:,}"],
    ["Spoken added", f"{t['spoken train']['texts']:,} passages available", "20%", "1,875", f"{60000 - used['spoken']['draws']:,}", f"{used['spoken']['draws']:,}", f"{used['spoken']['different_texts']:,}"]]) + f"""

**So the comments model saw {used['comments']['different_texts']:,} different comments, not all {t['comments train']['texts']:,}.** The extra 375 steps kept the amount of emotion-labeled text the same for all three.

""" + table("Table 4. Training settings, the same for all three", ["Setting", "Value"], [
    ["Type", "RoBERTa base, 12 layers, width 768, 12 attention heads"], ["Fixed", "Lookup tables and layers 1 to 6"], ["Trained", f"Layers 7 to 12 and the last step: {size['trained_numbers']:,} of {size['all_numbers']:,} numbers"],
    ["Optimizer", "AdamW, weight decay 0.01"], ["Learning rate", "0.00002; warm-up over 10% of steps, then a straight fall"], ["Batch size", "32 texts"],
    ["Loss", "Cross-entropy, label smoothing 0.1; on seven emotions for labeled text and on three groups for rated text"], ["Gradient limit", "1.0"], ["Early stopping", "None"], ["Random seed and runs", "0; one run for each model"],
    ["Time for each new model", "About 65 minutes on 2 processor cores"]]) + """

### 4.10 Training and choice of settings

@@ROUTINE@@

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

@@LIBRARIES@@

### 4.16 Ethics

""" + ETHICS.replace("MELD and CMU-MOSEI come from broadcast or posted video", "MELD, CMU-MOSEI, and CMU-MOSI come from broadcast or posted video, and people who comment on YouTube did not agree to this use in particular") .replace("the CMU-MOSEI videos", "the CMU-MOSEI and CMU-MOSI videos and the comments"),
"## 5. Results\n\n### 5.1 Sample\n\n" + table("Table 1. Rated text", ["Source", "Used for", "Texts", "Videos", "Good", "Bad", "Neither", "Mean words", "Median", "Longest"], [
    [labels[k.split()[0]], parts[k.split()[1]], f"{t[k]['texts']:,}", f"{t[k]['videos']:,}", *(f"{t[k]['ratings'].get(r, 0):,}" for r in ("good", "bad", "neither")), t[k]["words_mean"], f"{t[k]['words_median']:.0f}", t[k]["words_max"]] for k in order]) + "\n\n" + figure("youtube_labels", 2, "Stacked bars of good, bad, and neither ratings. Comments are nearly even; spoken opinions lean to good; movie reviews have few rated neither", "Share of each rating in the training and test text.") + f"""

### 5.2 Choice on development text

""" + table("Balanced accuracy on development text", ["Model", *sources.values(), "Average"], [[models[m], *(d3(dev[m]["dev"][s]) for s in sources), f"**{dev[m]['dev_average']:.3f}**"] for m in models]) + f"""

The comments model was chosen. Neither new model beat the present one on average.

### 5.3 Acoustic characteristics

Not applicable.

### 5.4 Main results: naming emotions

""" + table("Table 5. Balanced accuracy for naming emotions, scored once", heads, rows(emotions, TEXTS)) + f"""

| Rule published before training | Comments (chosen) | Spoken |
|---|---|---|
| 1. Average gain on the three deciding sets, interval above 0 | **Not met:** {mean('comments')} | **Not met:** {mean('spoken')} |
| 2. No fall over 2 points on any set | **Just missed:** 2.03 points on BRIGHTER | **Met** |

**The present model was kept.** The scoring script reported rule 2 as met for comments, because it checked the figure after rounding to 2.0. The decision is the same either way.

With comments, the fall was clear on BRIGHTER and ISEAR, where the interval excludes 0. With spoken opinions it was clear only on ISEAR.

### 5.5 Telling good from bad

""" + table("Table 6. Balanced accuracy for good or bad, leaving out texts rated neither", heads, rows(two, rated)) + "\n\n" + figure("youtube_gains", 3, "Two panels of changes with intervals. For naming emotions the changes sit at or below zero. For good or bad they are all above zero, largest for the spoken model on spoken opinions", "Change from the present model, with 95% intervals. Left: naming emotions. Right: good or bad.") + f"""

Both new models improved on all three sets, including movie reviews, which neither had seen. The largest gain came where training and test text had the same source. Results for good, bad, or neither are in Supplementary Table 3.

### 5.6 Each emotion

""" + table("Table 7. Share of each emotion found in CMU-MOSEI speech transcripts", ["Emotion", *models.values()], [[e.capitalize(), *(found(m, e) for m in models)] for e in seven]) + "\n\n" + figure("youtube_by_emotion", 4, "Dots for three models on each emotion in speech transcripts. The spoken model finds more happiness, neutral, and disgust, and less anger, fear, and sadness", "Share of each emotion found in speech transcripts.") + f"""

The spoken model found more neutral passages ({found('present', 'neutral')} to {found('spoken', 'neutral')}) and more happiness ({found('present', 'happiness')} to {found('spoken', 'happiness')}), but less anger ({found('present', 'anger')} to {found('spoken', 'anger')}). These offset each other, so balanced accuracy hardly moved. There were only 44 passages labeled fear and 33 labeled surprise, so those rows are uncertain.

### 5.7 Do the ratings agree with the emotion labels?

Of {repeat['passages']:,} spoken training passages, **{repeat['also_in_emotion_training']:,} ({repeat['also_in_emotion_training'] / repeat['passages']:.0%}) were already in the emotion training text.** For these we compared the rating's group with the emotion label (Figure 5).

""" + table("Agreement of ratings with emotion labels for the same passages", ["Rating", "Passages", "Emotion label falls in the matching group"], [
    [r.capitalize(), f"{sum(repeat['emotions_by_rating'][r].values()):,}", f"{repeat['groups_agree_by_rating'][r]:.1%}"] for r in ("good", "bad", "neither")] + [["**All**", f"**{repeat['also_in_emotion_training']:,}**", f"**{repeat['groups_agree']:.1%}**"]]) + "\n\n" + figure("youtube_agreement", 5, "Grid of ratings against emotion labels. Good is mostly happiness, bad is spread over anger, disgust, and sadness, and neither is spread over neutral, happiness, sadness, and anger", "Emotion labels given to passages with each rating, in percent of its row.") + f"""

Good and bad matched well. **Neither did not:** most of those passages carried an emotion label. So the added ratings sometimes pulled against the labels for the same words.

### 5.8 Sensitivity

Other shares of rated text, other groupings, and more steps were not tried.

### 5.9 Generalization and groups

Movie reviews were a new source for all three models, and both new ones gained there. BRIGHTER and ISEAR were new sources for emotions, and neither new model gained. **Groups by age, sex, race, or region could not be compared,** because we have no such details.

### 5.10 Speed

Unchanged. The new models have the same size and design as the present one ({size['megabytes']} MB in 8-bit form).""",
f"""## 6. Discussion

### 6.1 Main findings

Adding text rated good or bad did not help the model name emotions. It did help it tell good from bad. The result was the same in direction for typed comments and spoken opinions.

### 6.2 Possible reasons

None of these was tested directly.

- **A rating leaves out what matters.** "Bad" covers four of the seven emotions. The model can satisfy it without telling anger from sadness.
- **Little of the spoken text was new.** Most of it had already taught the model, with a more exact label.
- **"Neither" was a poor match for neutral.** Fewer than half of those passages had been labeled neutral or surprise.
- **The present model already knew much of it.** It told good from bad {score(two['comments'])} of the time in comments and {score(two['reviews'])} in movie reviews without any such training.
- **Comment ratings came mostly from an AI,** and may carry its mistakes.

### 6.3 Comparison with earlier work

Earlier work that reported [gains for emotion from learning sentiment too](https://arxiv.org/html/1911.12569) used one set of texts with both kinds of label and a different kind of network. Ours mixed separate sources and began with a model already trained on emotion. The results do not contradict each other.

### 6.4 What a good-or-bad score would and would not mean

The spoken model may be useful if a study needs a rating of how positive a transcript is. That would be a new measure, needing its own test. Part of its {two['spoken']['spoken']['gain'] * 100:.1f}-point gain may reflect learning how CMU-MOSEI raters used the scale; the gain on movie reviews from another project was {two['reviews']['spoken']['gain'] * 100:.1f} points.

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
5. The comments model drew only {used['comments']['different_texts']:,} of {t['comments train']['texts']:,} comments.
6. Most spoken passages were not new to the model.
7. Comment ratings are mostly from an AI, so agreement with them is not proof of being right.
8. Not tested on ACT transcripts, in patients, or on automatic transcripts with mistakes.
9. English only, and no results by age, sex, race, or dialect.

### 6.8 Next steps

1. If this is tried again, leave out "neither", and use only rated text the model has not seen.
2. Repeat with several random seeds.
3. For ACT's own goal, collect speech labeled by emotion, not more ratings of good or bad.

### 6.9 Conclusion

In this test, YouTube text rated good or bad improved ratings of good or bad and did not improve the naming of emotions. The present model stays.""",
"## Supplementary tables\n\n" + PACKAGES.replace("| audb | 1.15.0 | CMU-MOSEI |", "| audb | 1.15.0 | CMU-MOSEI and CMU-MOSI |") + "\n\n" + table("Supplementary Table 2. Other measures for naming emotions, worked out after the test", ["Test text", "Accuracy if always the commonest", *(f"{v}: accuracy / macro F1" for v in models.values())], [
    [TEXTS[k], pc(r["present"]["always_commonest"]), *(f"{pc(r[m]['accuracy'])} / {r[m]['macro_f1']:.3f}" for m in models)] for k, r in other["emotions"].items()]) + "\n\n" + table("Supplementary Table 3. Balanced accuracy for good, bad, or neither", heads, rows(three, rated)),
closing("youtube", "collins demszky envent brighter kumar poria pruksachatkun rashkin russell zadeh mosi poonawala".split())])
