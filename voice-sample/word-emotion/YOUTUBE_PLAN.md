# Plan: does YouTube text rated good or bad improve the words model?

Written December 31, 2026, **before training or scoring**. Results go under a separate heading, good or bad. The plan above that heading will not be changed.

## Question

The present words model learned from transcripts of YouTube videos (CMU-MOSEI), labeled by emotion. It has never learned from YouTube **comments**, or from text rated **good or bad**. Does adding either one help it name emotions?

## Data

Collected by [`get_youtube.py`](get_youtube.py). No video is in more than one split, and commenter names are not kept.

| Name | What it is | Who rated it | Use |
|---|---|---|---|
| comments | [Comments under YouTube videos](https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment), CC BY-SA 4.0. Up to 60,000 for training. Made-up ("augmented") comments, comments with emojis, and other languages are left out | Mostly an AI (Gemini), with some checks by a person | Train, choose, test |
| spoken | [CMU-MOSEI](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) transcripts, CC BY-NC 4.0 | 3 people, from -3 to 3, after seeing and hearing the video | Train, choose, test |
| reviews | [CMU-MOSI](https://audeering.github.io/audbcards/audb-public/cmu-mosi.html), spoken YouTube movie reviews, CC BY-NC 4.0 | 5 people, same scale | Test only |

Average ratings of 0.5 or more are "good", -0.5 or less "bad", and exactly 0 "neither". Those between are left out.

## How good and bad teach emotion

A rating does not say which emotion was meant, so the model is scored on groups:

- **good:** happiness
- **bad:** anger + disgust + fear + sadness
- **neither:** neutral + surprise

The model is free to choose among the emotions inside a group. Texts with an emotion label are used as before.

## Models

Everything else is as for the present model: same start, top 6 layers, rate, seed, and mix of the five emotion sources.

| Model | Added text | Share of training | Steps |
|---|---|---|---|
| `present` | None | - | 1,500 |
| `comments` | comments | 20% | 1,875 |
| `spoken` | spoken | 20% | 1,875 |

The extra 375 steps mean each model still sees about the same amount of emotion-labeled text. No other settings will be tried.

## Comparison

- **Choosing:** the new model with the higher average balanced accuracy on the held-out ("dev") part of the five emotion sources.
- **Final:** both new models and the present one, on the same texts, once: the five earlier emotion sets, and good or bad on comments, spoken, and reviews. Intervals resample whole videos, writers, or conversations.
- **Rule to replace the present model.** The chosen model must have (1) an average gain over crowd-enVENT, CMU-MOSEI, and BRIGHTER with a 95% interval above 0, and (2) no fall over 2 points on any of the five emotion sets. Naming emotions is what the website does, so good or bad scores alone cannot pass a model.

## Known limits

- The five emotion sets were already scored once for the present model. This is a second use of them, so they are no longer untouched.
- Each model is trained once. The intervals do not cover chance differences between training runs.
- Comment ratings came mostly from an AI, so agreement with them is not proof of being right.

## Results

Added December 31, 2026, after one scoring. Full figures: [`youtube_final.json`](youtube_final.json).

**The present model stays.** Neither new model named emotions better.

- **Chosen on development texts:** `comments`, 0.573, against 0.567 for `spoken`. The present model scored 0.576.
- **Rule 1, average gain on the three deciding sets, in points (95% interval):** not met. `comments` -0.9 (-1.9 to 0.1); `spoken` -0.6 (-1.5 to 0.4).
- **Rule 2, no fall over 2 points:** met by `spoken`, and just missed by `comments`, which fell 2.03 points on BRIGHTER. The results file says `comments` met it (`no_set_falls_over_2`), because the script checked the figure after rounding to 2.0. The decision is the same either way.

Naming the emotion, balanced accuracy, with changes in points:

| Test text | Number | Present model | Comments added: change (95% interval) | Spoken added: change (95% interval) |
|---|---|---|---|---|
| crowd-enVENT, life events | 1,042 | 70.6% | -0.3 (-2.0 to 1.4) | -0.5 (-2.1 to 1.2) |
| CMU-MOSEI, speech transcripts | 1,602 | 25.8% | -0.4 (-2.0 to 1.4) | -0.3 (-2.1 to 1.3) |
| BRIGHTER, social media | 1,382 | 51.1% | -2.0 (-3.9 to -0.3) | -0.9 (-2.7 to 0.7) |
| ISEAR, life events | 5,182 | 69.4% | -1.2 (-1.9 to -0.5) | -0.9 (-1.5 to -0.2) |
| MELD, TV lines | 2,610 | 41.9% | -1.3 (-3.1 to 0.4) | +0.2 (-1.3 to 1.8) |

Good or bad only, leaving out texts rated neither (guessing is 50%):

| Test text | Number | Present model | Comments added: change (95% interval) | Spoken added: change (95% interval) |
|---|---|---|---|---|
| YouTube comments | 1,978 | 79.0% | +1.7 (0.6 to 2.9) | +1.3 (0.3 to 2.2) |
| CMU-MOSEI, spoken opinions | 1,108 | 72.8% | +3.0 (1.5 to 4.5) | +13.1 (10.8 to 15.1) |
| CMU-MOSI, spoken movie reviews | 1,828 | 77.9% | +1.4 (0.4 to 2.4) | +2.6 (1.4 to 3.7) |

Good, bad, or neither (guessing is 33%):

| Test text | Number | Present model | Comments added: change (95% interval) | Spoken added: change (95% interval) |
|---|---|---|---|---|
| YouTube comments | 3,000 | 60.4% | +3.0 (1.9 to 4.1) | +0.3 (-0.6 to 1.2) |
| CMU-MOSEI, spoken opinions | 1,506 | 52.6% | +2.9 (1.1 to 4.8) | +14.1 (11.8 to 16.4) |
| CMU-MOSI, spoken movie reviews | 1,924 | 59.6% | +1.8 (-0.8 to 4.2) | +3.8 (0.9 to 6.7) |

**What this means.** Learning from ratings made the model better at telling good from bad, most of all for `spoken` on text from its own source. It did not help it tell one emotion from another. A likely reason is that "bad" covers anger, disgust, fear, and sadness alike, so a rating does not say which. This was not tested.

**Found afterward.** The comments model drew 10,873 different comments from the 60,000 available. Of the 9,329 spoken passages, 8,100 had already been used to teach emotions. See the [paper](../../docs/papers/YOUTUBE_RATINGS.md).
