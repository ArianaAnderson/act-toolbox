# Emotion in the words: method and accuracy

After the Voice Sample is turned into words, ACT estimates the emotion in **what was said**: happiness, sadness, anger, fear, disgust, surprise or curiosity, and neutral. The seven percentages add to 100.

This is separate from [emotion in the voice](../affect-training/README.md), which listens to **how it sounded**. The two can disagree. Someone can describe a sad event in a flat voice.

**It is exploratory. It is not a measure of mood or PTSD and should not guide decisions about a person.**

**The model changed on December 31, 2026.** The `words_emotion_model` column says which one was used. **Do not compare percentages from the two models.**

## How it works

1. Whisper turns the recording into words.
2. Whole sentences are joined into passages of up to 80 words, because each sentence helps explain the next.
3. ACT's language model shares 100% among the seven emotions for each passage.
4. Passages are averaged. Longer ones count more. A transcript under five words has no result.

Everything runs in the browser, so the words are not sent away for this step. If staff correct the transcript, the estimate is made again. The rules are in [`assets/word-emotion.js`](../../assets/word-emotion.js).

## The model

It starts from [RoBERTa tuned on GoEmotions](https://huggingface.co/SamLowe/roberta-base-go_emotions), by Sam Lowe, which scores 28 feelings. ACT replaced its last step with one for seven emotions and trained its top six of twelve layers further, for 1,500 steps of 32 texts. It is about 125 MB and is stored in `../word-models/words-v2`.

| Training text | What it is | Share of training | License |
|---|---|---|---|
| [crowd-enVENT](https://www.romanklinger.de/data-sets/) | People describing events that caused an emotion | 25% | CC BY 4.0 |
| CMU-MOSEI | [Transcripts](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) of people talking in videos | 25% | CC BY-NC 4.0 |
| [EmpatheticDialogues](https://huggingface.co/datasets/facebook/empathetic_dialogues) | People describing a personal situation | 20% | CC BY-NC 4.0 |
| [GoEmotions](https://huggingface.co/datasets/google-research-datasets/go_emotions) | Reddit comments | 15% | Apache 2.0 |
| MELD | Lines from a TV show | 15% | See the [voice license table](../affect-training/README.md#licenses) |

Several of these allow noncommercial use only, so this model may not be usable commercially.

## Accuracy

Balanced accuracy is the share of texts named correctly, averaged over emotions. The plan and the rule for replacing the old model were [published before training](../affect-training/IMPROVEMENT_PLAN.md), and each set was scored once. Brackets are 95% intervals.

| Text | Number | Guessing | Old model | New model | Change in points (95% interval) |
|---|---|---|---|---|---|
| crowd-enVENT: people describing an event in their life | 1,042 | 14% | 43% (40 to 47) | 71% (67 to 74) | +27.3 (23.8 to 30.7) |
| CMU-MOSEI: transcripts of people talking in videos | 1,602 | 14% | 23% (20 to 26) | 26% (23 to 29) | +3.0 (-0.1 to 5.9) |
| BRIGHTER: English social media posts | 1,382 | 17% | 41% (38 to 44) | 51% (48 to 54) | +10.4 (7.5 to 13.4) |
| ISEAR: people describing a time they felt an emotion | 5,182 | 20% | 34% (33 to 35) | 69% (68 to 71) | +35.2 (33.8 to 36.5) |
| MELD: single lines from a TV show | 2,610 | 14% | 27% (26 to 29) | 42% (39 to 45) | +14.8 (12.0 to 17.7) |

**Transcripts of natural speech remain the weak spot.** On CMU-MOSEI the gain was small and could be zero. The new model also names an emotion more readily: it recognized 27% of neutral passages there, where the old one recognized 75%. **An emotion shown for ordinary talk may not be real.**

Share of each emotion found, old model to new:

| Emotion | crowd-enVENT | CMU-MOSEI | BRIGHTER | ISEAR | MELD |
|---|---|---|---|---|---|
| Happiness | 60% to 86% | 37% to 61% | 51% to 63% | 51% to 74% | 48% to 65% |
| Sadness | 77% to 81% | 11% to 15% | 42% to 57% | 60% to 73% | 18% to 26% |
| Anger | 19% to 64% | 14% to 13% | 40% to 56% | 21% to 58% | 14% to 26% |
| Fear | 26% to 77% | 5% to 11% | 13% to 52% | 26% to 82% | 2% to 36% |
| Disgust | 16% to 71% | 3% to 32% | - | 14% to 60% | 2% to 22% |
| Surprise | 39% to 69% | 15% to 21% | 14% to 22% | - | 53% to 69% |
| Neutral | 68% to 47% | 75% to 27% | 85% to 57% | - | 54% to 49% |

Full figures: `final_words.json`.

## Tested and not used: YouTube text rated good or bad

We trained the model again with YouTube comments rated good or bad (10,873 different ones, drawn from 60,000), and again with spoken YouTube opinions rated good or bad. Both got better at good or bad, but neither named emotions better. The average change on the three deciding sets was -0.9 (-1.9 to 0.1) points with comments and -0.6 (-1.5 to 0.4) with spoken opinions. **The website model did not change.** Plan and results: [`YOUTUBE_PLAN.md`](YOUTUBE_PLAN.md). Paper: [`YOUTUBE_RATINGS.md`](../../docs/papers/YOUTUBE_RATINGS.md).

## Limits

- Not tested on ACT participants, people with PTSD, or one-minute speech samples.
- Most test texts were written. Mistakes in the transcript will add errors.
- CMU-MOSEI labels also relied on voices and faces, which this model cannot see. MELD's did too.
- CMU-MOSEI, crowd-enVENT, and MELD were in both training and testing, with different texts. BRIGHTER and ISEAR were only tested.
- Sarcasm and understatement are often missed.
- English only.

## Repeat it

```bash
python3 word_data.py work              # collect the texts
python3 train_words.py work w1 --frozen 6
python3 export_words.py work/w1 work/words-w1
python3 compare_words.py work dev work/words-w1     # as often as you like
python3 compare_words.py work test work/words-w1 80 # once only
```

The YouTube test, after the steps above:

```bash
python3 get_youtube.py work
python3 train_words_youtube.py work yt-comments comments
python3 train_words_youtube.py work yt-spoken spoken
python3 export_words.py work/yt-comments work/words-yt-comments
python3 export_words.py work/yt-spoken work/words-yt-spoken
python3 compare_youtube.py work                     # once only
```

`work` must also hold the starting model; the top of each script explains. To try the model in a browser: `node checks/words.mjs`.
