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
