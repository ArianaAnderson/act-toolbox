# Data that could improve the emotion estimate

Checked December 30, 2026. Updated December 31, 2026: CMU-MOSEI and EARS were used to retrain the voice models, and Emo-Emilia and VocalAffectBench to test them (see [`IMPROVEMENT_PLAN.md`](IMPROVEMENT_PLAN.md)). The website uses the retrained models, although they did not pass the rule set for them. Because these test sets have now been scored, **the next attempt needs a new, untouched one**. CREMA-D and MELD are already used for training; ESD, RAVDESS, and the JL Corpus for testing.

The model's main weaknesses are natural conversation, fear, and never having been tested in people with PTSD. More short acted clips would do little for these, so the list favors natural speech and people talking freely.

## Can be downloaded now

| Data | What it is | Best use | Terms |
|---|---|---|---|
| [EARS](https://github.com/facebookresearch/ears_dataset) | 107 speakers aged 18 to 75, 100 hours. Covers 22 emotions, both read and spoken freely | **Training.** More speakers than CREMA-D, and longer speech | CC BY-NC 4.0, non-commercial. Large: about 0.6 GB for the one speaker checked |
| [Emo-Emilia](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia) | 700 English clips of real-world speech, 100 for each of 7 emotions, including fear. Labels checked by at least two experts | **A new untouched test** of natural speech | CC BY-NC 4.0, non-commercial |
| [CMU-MOSEI](https://multicomp.cs.cmu.edu/resources/cmu-mosei-dataset/) | About 23,500 sentences from over 1,000 YouTube speakers | Training on natural speech. Raters also saw the video and heard the words, so labels may not match the voice alone | [CC BY-NC 4.0 as listed here](https://audeering.github.io/datasets/datasets/cmu-mosei.html). Check before use |
| [Expresso](https://speechbot.github.io/expresso/) | 4 speakers, with improvised conversation in 26 styles, including fearful, sad, angry, and happy | Small extra training set. Few speakers | CC BY-NC 4.0, non-commercial |

## Must be requested

| Data | What it is | Best use | How to get it |
|---|---|---|---|
| [MSP-Podcast](https://www.lab-msp.com/MSP/MSP-Podcast.html) | [409 hours of real podcast speech from more than 3,641 speakers](https://arxiv.org/html/2509.09791). Emotions rated by at least five people, with 1,943 fear clips | **Training on natural speech; the strongest choice.** Our second model already learned from an earlier version, so the gain may be smaller than its size suggests | Free. UCLA must sign the agreement |
| [Extended DAIC](https://dcapswoz.ict.usc.edu/) | [Interviews with 275 adults, including veterans, with PTSD (PCL-C) and depression (PHQ-8) scores](https://arxiv.org/html/2611.23348) | **Checking how the estimate relates to PTSD symptoms.** It has symptom scores, not emotion labels, so it cannot train the emotion model directly | Free to academic researchers. Use a university email |
| [Stanford Emotional Narratives](https://github.com/StanfordSocialNeuroscienceLab/SEND) | [193 clips of 49 people telling emotional life stories](https://pmc.ncbi.nlm.nih.gov/articles/PMC8414991/) | Testing. Closest to the Voice Sample task, but rated from negative to positive, not by named emotion | Request form. Raw video only where the speaker agreed to sharing |
| [IEMOCAP](https://sail.usc.edu/iemocap/iemocap_release.htm) | About 12 hours of two-person scenes by 10 actors, some improvised | Extra training or testing | Request form |

## Before training on them

- **This site publishes its models.** The [MSP-Podcast agreement](https://www.lab-msp.com/MSP/publications/Busso-FDPDTUA_V3.pdf) allows internal, non-commercial research and forbids sharing the data. It does not clearly say whether a model trained on the data can be public. Ask first, and ask the same about any other requested data.
- **Non-commercial data may limit later commercial use** of a model trained on it.
- Keep at least one set untouched for the final test. Emo-Emilia was used this way on December 31, 2026.
- Test on new speakers, never on clips from people in the training data.
- Do not put recordings in this repository.

## Suggested order

1. Request MSP-Podcast and Extended DAIC through UCLA. MSP-Podcast is large enough to train on and to set part aside as a new test.
2. Retrain with it, keeping more acted speech in the mix, since that is where the December 2026 attempt lost ground.
