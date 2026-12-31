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
