# Emotion in the words: method and accuracy

After the Voice Sample is turned into words, ACT estimates the emotion in **what was said**: happiness, sadness, anger, fear, disgust, surprise or curiosity, and neutral. The seven percentages add to 100.

This is separate from [emotion in the voice](../affect-training/README.md), which listens to **how it sounded**. The two can disagree. Someone can describe a sad event in a flat voice.

**It is exploratory. It is not a measure of mood or PTSD and should not guide decisions about a person.**

## How it works

1. Whisper turns the recording into words.
2. The transcript is cut into sentences. Sentences over 40 words are cut again.
3. A public language model gives each sentence a score for 28 feelings.
4. The 28 are joined into seven emotions, using the grouping published with [GoEmotions](https://arxiv.org/abs/2005.00547), and scaled to add to 100%.
5. Sentences are averaged. Longer ones count more. A transcript under five words has no result.

Everything runs in the browser, so the words are not sent away for this step. If staff correct the transcript, the estimate is made again. The rules are in [`assets/word-emotion.js`](../../assets/word-emotion.js).

## The model

[RoBERTa tuned on GoEmotions](https://huggingface.co/SamLowe/roberta-base-go_emotions-onnx), by Sam Lowe, MIT license, about 125 MB. It learned from Reddit comments labeled by readers. **ACT did not train or change it.** The version is fixed in `assets/config.js`.

## Accuracy

Balanced accuracy is the share of texts named correctly, averaged over emotions. Nothing was adjusted using these texts. Brackets are 95% intervals.

| Text | Number | Guessing | Correct |
|---|---|---|---|
| ISEAR: people describing a time they felt an emotion | 5,182 | 20% | 34% (33 to 36) |
| MELD: single lines from a TV show | 2,610 | 14% | 27% (25 to 29) |

**It misses a lot, usually by saying neutral.** In ISEAR, people were asked about an emotion but often described only the event, such as "I passed an exam". The estimate depends on feelings being put into words:

| ISEAR | Share found | Right when this emotion was named |
|---|---|---|
| Happiness | 51% | 78% |
| Sadness | 61% | 59% |
| Fear | 26% | 94% |
| Anger | 21% | 74% |
| Disgust | 14% | 97% |

ISEAR has no neutral texts, so the last column would be lower in ordinary conversation. In MELD, where many lines are neutral, happiness was right 35% of the time it was named, anger 29%, and fear 7%. MELD labels also relied on the actors' voices and faces, which this model cannot see.

Full figures: `results.json`.

## Limits

- Not tested on ACT participants, people with PTSD, or one-minute speech samples.
- Tested on written text. Mistakes in the transcript will add errors.
- It reads each sentence alone, so sarcasm, context, and understatement are often missed.
- The question asks about yesterday, so much of the answer is likely to be neutral.
- English only.

## Repeat the test

Steps are at the top of `test_word_emotion.py`. To try the real model in a browser: `node checks/words.mjs`.
