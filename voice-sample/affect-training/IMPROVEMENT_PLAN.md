# Plan: better emotion estimates from the voice and from the words

Written December 30, 2026, **before any training or scoring**. Results will be added under a separate heading, whether or not they are good. The plan above that heading will not be changed; departures will be listed.

## Why

- **Voice.** On people talking in YouTube videos, balanced accuracy was 26% (guessing 17%). Over half of happy and sad clips were called neutral. The model learned from actors and a TV show.
- **Words.** On people describing emotional events, the public model was right 34% of the time (guessing 20%), usually erring toward neutral. It learned from Reddit comments and was never tuned by us.

## Voice

**New training data**

| Data | What is used | Terms |
|---|---|---|
| [CMU-MOSEI](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html), full set | Clips in its own training split, leaving out all 817 videos already used in our natural-speech test | CC BY-NC 4.0 |
| [EARS](https://github.com/facebookresearch/ears_dataset) | Improvised speech by emotion, about 30 seconds each from 107 people, cut into pieces | CC BY-NC 4.0 |

CREMA-D and MELD stay in training. No emotion or data set may dominate: clips are weighted as before, and common emotions in CMU-MOSEI are capped.

**What may be varied**, choosing only on the development data: hard or shared labels for CMU-MOSEI (raters often saw a little of several emotions), how much each data set counts, clip length, number of passes, which layers are trained, and how the parts are combined. Downloads should stay near their present size, so the site still works in a browser.

**Development data** (used for choices): CMU-MOSEI's own development split without the 817 videos, 15 EARS speakers kept out of training, RAVDESS, JL Corpus, and MELD test clips.

**Final tests** (scored once, at the end, old and new models on the same clips)

| Set | Speech | Status |
|---|---|---|
| CMU-MOSEI test split, without the 817 videos | Natural | Never scored |
| [Emo-Emilia](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia), English, without surprise | Real-world recordings, labels checked by experts | Never scored |
| [VocalAffectBench](https://huggingface.co/datasets/besimple-ai/vocal-affect-bench), without surprise | Performed, longer clips | Never scored |
| ESD, CREMA-D test speakers | Acted | Scored before. A check against losing ground |

**The site changes only if**, for the version in question (computers and phones are judged separately):

1. The average gain in balanced accuracy over CMU-MOSEI and Emo-Emilia has a 95% interval wholly above 0;
2. neither of those two falls by more than 2 points; and
3. the average over ESD, JL Corpus, CREMA-D, and RAVDESS falls by no more than 3 points.

## Words

**Training data**

| Data | What it is | Terms |
|---|---|---|
| [EmpatheticDialogues](https://huggingface.co/datasets/facebook/empathetic_dialogues) | Short descriptions of a time the writer felt an emotion | CC BY-NC 4.0 |
| [crowd-enVENT](https://www.romanklinger.de/data-sets/) | Everyday and emotional events described by the person who lived them, including events with no emotion | CC BY 4.0 |
| [GoEmotions](https://huggingface.co/datasets/google-research-datasets/go_emotions) | Reddit comments, already known to the present model | Apache 2.0 |
| CMU-MOSEI transcripts | Natural speech in words, same training videos as above | CC BY-NC 4.0 |
| MELD training lines | TV dialogue | GPL-3.0 |

The starting point is the present public model, so the size stays about the same. Choices (mix of data, passes, how much text is read at once) are made only on held-out parts of the training sets.

**Final tests** (once, old and new on the same texts)

| Set | Status |
|---|---|
| crowd-enVENT, writers kept out of training | Never scored |
| CMU-MOSEI test transcripts, without the 817 videos | Never scored |
| [BRIGHTER](https://huggingface.co/datasets/brighter-dataset/BRIGHTER-emotion-categories), English test split, texts with one emotion or none | Never scored |
| ISEAR and MELD test lines | Scored before. A check against losing ground |

**The site changes only if** the average gain over the three new sets has a 95% interval wholly above 0, none of the three falls by more than 2 points, and neither ISEAR nor MELD falls by more than 2.

## Rules for both

- Guessing, intervals, and balanced accuracy are as in the [paper](../../docs/AFFECT_PAPER.md). Intervals resample whole videos, speakers, or writers where they are known.
- CMU-MOSEI does not name speakers. One person may have videos in both training and test data, so its results may be somewhat high.
- CMU-MOSEI raters saw faces and heard words. Its labels are not of the voice alone.
- No recordings, transcripts, or clip-by-clip results that name real people's videos go into this repository.
- Better accuracy here would not show that the estimate works in PTSD.

---

## Departures from the plan

Written before any final test set was scored.

- **More development data for the voice.** CMU-MOSEI's own development split has only 10 usable fear clips. About 15% of its training videos were therefore also kept out of training and used for choices. The final tests are unchanged.
- **Shame and guilt** in crowd-enVENT train "sadness" but are not in the final test, because the site does not report them. ISEAR was treated the same way earlier. Joy, pride, and relief count as happiness. Boredom and trust are left out.
- **BRIGHTER** has no disgust label in English. A text called neutral there might express disgust.
- **Loudness.** Training clips for the first voice part were made louder or quieter at random. The plan did not list this.

## Choices made on development data

Recorded before any final test set was scored. Numbers are balanced accuracy, and "average" is over the five development sets.

**Voice, first part** (`retrain_affect.py`): 3,000 steps of 16 clips, up to 5 seconds each, starting from the present model. Half of each CMU-MOSEI answer is shared among the emotions raters marked.

| Version | EARS | JL | MELD | CMU-MOSEI | RAVDESS | Average |
|---|---|---|---|---|---|---|
| Present | 45% | 75% | 33% | 31% | 68% | 50% |
| Half old, half new | 57% | 73% | 35% | 34% | 67% | 53% |
| Three quarters new | 66% | 72% | 34% | 34% | 69% | 55% |
| **All new (chosen)** | 72% | 69% | 33% | 35% | 71% | 56% |

**Voice, second part** (`choose_second.py`): new classifiers on the same WavLM. Seven settings were tried. The two best were nearly equal (57.7% and 57.8% together with the first part), and setting "b" was chosen for natural speech.

| Both parts together | EARS | JL | MELD | CMU-MOSEI | RAVDESS | Average |
|---|---|---|---|---|---|---|
| Present | 48% | 76% | 35% | 30% | 72% | 52% |
| **New (chosen)** | 71% | 73% | 35% | 38% | 71% | 58% |

**Words, how much is read at once** (`compare_words.py`), with the first retrained version:

| Version | Empathetic | crowd-enVENT | GoEmotions | MELD | CMU-MOSEI | Average |
|---|---|---|---|---|---|---|
| Present, one sentence at a time | 39% | 46% | 57% | 26% | 23% | 38% |
| New, one sentence at a time | 73% | 72% | 57% | 38% | 32% | 54% |
| New, passages up to 40 words | 76% | 72% | 67% | 42% | 32% | 58% |
| **New, passages up to 80 words (chosen)** | 77% | 73% | 67% | 41% | 33% | 58% |

**Words, which version** (`train_words.py`). A second version trained longer (2,500 steps instead of 1,500), with other shares of each source. Both were packaged and read in passages up to 80 words. The first was kept, before any final words test was scored:

| Version | Empathetic | crowd-enVENT | GoEmotions | MELD | CMU-MOSEI | Average |
|---|---|---|---|---|---|---|
| Present | 39% | 46% | 57% | 26% | 23% | 38.2% |
| **First version (chosen)** | 77% | 73% | 67% | 41% | 33% | 58.1% |
| Second version | 77% | 73% | 64% | 42% | 32% | 57.5% |

## Results: voice

Scored once, December 31, 2026. **Neither version met all three rules. By the rule, the website should have kept its earlier models. The lab chose to override the rule** (see [below](#override-of-the-rule)). In the tables, "present" means the earlier models.

| Rule | Computers | Phones |
|---|---|---|
| 1. Average gain on CMU-MOSEI and Emo-Emilia is above 0 | **Met:** +7.7 points (4.9 to 10.3) | **Met:** +3.8 points (1.2 to 6.4) |
| 2. Neither of those falls by more than 2 points | **Met** | **Not met:** Emo-Emilia fell 2.3 |
| 3. The four acted sets fall by 3 points or less on average | **Not met:** they fell 3.9 | **Met:** they fell 2.0 |

**Computers, both parts together**

| Test | Guessing | Present | Retrained | Change in points (95% interval) |
|---|---|---|---|---|
| CMU-MOSEI, natural, 1,043 clips | 17% | 23% (20 to 26) | 33% (29 to 37) | +10.6 (6.6 to 14.3) |
| Emo-Emilia, real-world, 600 clips | 17% | 47% (43 to 51) | 52% (48 to 55) | +4.8 (1.1 to 8.6) |
| VocalAffectBench, performed, 240 clips | 17% | 53% (47 to 58) | 63% (57 to 69) | +10.4 (5.1 to 16.1) |
| ESD, acted | 25% | 72% (66 to 77) | 64% (58 to 70) | -7.5 (-12.0 to -3.3) |
| JL Corpus, acted | 25% | 78% (75 to 81) | 72% (64 to 84) | -5.3 (-11.1 to 3.5) |
| CREMA-D held-out speakers, acted | 17% | 78% (75 to 82) | 77% (74 to 81) | -0.9 (-2.4 to 0.6) |
| RAVDESS, acted | 17% | 71% (66 to 75) | 69% (64 to 74) | -1.7 (-5.1 to 1.8) |

**Phones, first part alone**

| Test | Guessing | Present | Retrained | Change in points (95% interval) |
|---|---|---|---|---|
| CMU-MOSEI, natural, 1,043 clips | 17% | 21% (18 to 24) | 31% (27 to 35) | +9.9 (6.2 to 13.6) |
| Emo-Emilia, real-world, 600 clips | 17% | 52% (48 to 55) | 50% (46 to 53) | -2.3 (-5.9 to 1.4) |
| VocalAffectBench, performed, 240 clips | 17% | 48% (43 to 54) | 61% (56 to 66) | +12.5 (6.4 to 18.3) |
| ESD, acted | 25% | 66% (61 to 71) | 62% (57 to 67) | -3.7 (-7.3 to -0.5) |
| JL Corpus, acted | 25% | 73% (70 to 78) | 67% (56 to 81) | -6.3 (-14.6 to 3.0) |
| CREMA-D held-out speakers, acted | 17% | 77% (74 to 81) | 76% (73 to 80) | -1.1 (-3.1 to 1.0) |
| RAVDESS, acted | 17% | 67% (63 to 71) | 70% (65 to 74) | +3.1 (-0.1 to 6.1) |

VocalAffectBench was not part of the rules. It does not name speakers, so its intervals treat every clip as a different person and may be too narrow.

**What changed.** The share of each emotion found, present model to retrained, on computers:

| Emotion | CMU-MOSEI | Emo-Emilia | VocalAffectBench | ESD |
|---|---|---|---|---|
| Anger | 18% to 11% | 93% to 84% | 85% to 78% | 97% to 99% |
| Disgust | 23% to 29% | 21% to 9% | 35% to 25% | - |
| Fear | 2% to 34% | 22% to 20% | 33% to 38% | - |
| Happiness | 7% to 49% | 46% to 88% | 35% to 93% | 49% to 39% |
| Neutral | 58% to 37% | 48% to 48% | 50% to 55% | 80% to 77% |
| Sadness | 27% to 39% | 52% to 62% | 78% to 90% | 62% to 43% |

The retrained model names far more happiness and fear in natural speech, where the present one said "neutral" too often. It finds less anger there, and less sadness in acted speech.

The retrained models are stored in `../affect-models/whisper-v2` and `wavlm-v2`. They should not be adjusted and scored again on these same final sets: a new attempt needs new test data.

### Override of the rule

Decided December 31, 2026, **after** the results above were known. The website uses the retrained voice models on computers and phones even though they did not pass. The Voice Sample asks people to talk freely, and these models did better on natural speech (CMU-MOSEI). The rule and results above are unchanged. The costs are listed in section 5.8 of the [paper](../../docs/AFFECT_PAPER.md).

## Results: words

Scored once, December 31, 2026. **The new model met every rule, so the website now uses it.** The first three sets below are the new ones. ISEAR and MELD are the earlier checks.

| Rule | Result |
|---|---|
| Average gain on the three new sets is above 0 | **Met:** +13.6 points (11.7 to 15.4) |
| None of the three falls by more than 2 points | **Met** |
| Neither ISEAR nor MELD falls by more than 2 points | **Met** |

| Text | Number | Guessing | Old model | New model | Change in points (95% interval) |
|---|---|---|---|---|---|
| crowd-enVENT: people describing an event in their life | 1,042 | 14% | 43% (40 to 47) | 71% (67 to 74) | +27.3 (23.8 to 30.7) |
| CMU-MOSEI: transcripts of people talking in videos | 1,602 | 14% | 23% (20 to 26) | 26% (23 to 29) | +3.0 (-0.1 to 5.9) |
| BRIGHTER: English social media posts | 1,382 | 17% | 41% (38 to 44) | 51% (48 to 54) | +10.4 (7.5 to 13.4) |
| ISEAR: people describing a time they felt an emotion | 5,182 | 20% | 34% (33 to 35) | 69% (68 to 71) | +35.2 (33.8 to 36.5) |
| MELD: single lines from a TV show | 2,610 | 14% | 27% (26 to 29) | 42% (39 to 45) | +14.8 (12.0 to 17.7) |

**Transcripts of natural speech remain the weak spot.** On CMU-MOSEI the gain was small and could be zero. The new model also names an emotion more readily: it recognized 27% of neutral passages there, where the old one recognized 75%. **An emotion shown for ordinary talk may not be real.**

The share of each emotion found, old model to new:

| Emotion | crowd-enVENT | CMU-MOSEI | BRIGHTER | ISEAR | MELD |
|---|---|---|---|---|---|
| Happiness | 60% to 86% | 37% to 61% | 51% to 63% | 51% to 74% | 48% to 65% |
| Sadness | 77% to 81% | 11% to 15% | 42% to 57% | 60% to 73% | 18% to 26% |
| Anger | 19% to 64% | 14% to 13% | 40% to 56% | 21% to 58% | 14% to 26% |
| Fear | 26% to 77% | 5% to 11% | 13% to 52% | 26% to 82% | 2% to 36% |
| Disgust | 16% to 71% | 3% to 32% | - | 14% to 60% | 2% to 22% |
| Surprise | 39% to 69% | 15% to 21% | 14% to 22% | - | 53% to 69% |
| Neutral | 68% to 47% | 75% to 27% | 85% to 57% | - | 54% to 49% |

CMU-MOSEI and crowd-enVENT were in both training and testing, with different videos and writers, and MELD with different lines from the same show. BRIGHTER and ISEAR were not used in training. Full figures: [`final_words.json`](../word-emotion/final_words.json).
