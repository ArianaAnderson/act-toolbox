# Voice arousal: how it was made and checked

Voice arousal is a number from 0 to 100 for how activated a voice sounds. Angry or excited speech tends to score high, and calm or sad speech low. ACT shows it for Voice Sample and Reading Aloud.

**It is exploratory. It is not a measure of stress, anxiety, or PTSD.**

## Data

[CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D): 7,442 short clips from 91 actors, each saying set sentences in different emotions. It is shared under the Open Database License. No ACT participant data was used, and no recordings are stored here.

- High arousal: anger, fear, happiness
- Low arousal: neutral, sadness
- Left out: disgust, which fits neither group

Citation: Cao H, Cooper DG, Keutmann MK, Gur RC, Nenkova A, Verma R. CREMA-D: Crowd-sourced Emotional Multimodal Actors Dataset. IEEE Transactions on Affective Computing. 2014;5(4):377-390.

## Method

The website's own `assets/vocal.js` measured every clip. A logistic regression learned from 72 actors and was tested on 19 others it had never heard. On the website, speech is cut into pieces of about 2.5 seconds and the results are averaged.

## Results on the 19 new speakers

An AUC of 0.5 is chance and 1.0 is perfect.

| Check | Short clips | About 34 seconds of speech |
|---|---|---|
| AUC, all speakers | 0.81 (95% interval 0.78 to 0.85) | 0.88 |
| AUC, each person compared with themselves | 0.84 | 0.94 |

For short clips, the AUC was 0.84 for women and 0.80 for men. Longer speech was made by joining each actor's clips, 95 recordings in all, so it is not natural conversation.

| Acted emotion | Short clips called high | Average for longer speech |
|---|---|---|
| Anger | 92% | 81 |
| Happiness | 73% | 67 |
| **Fear** | **41%** | 50 |
| Neutral | 29% | 42 |
| Sadness | 11% | 31 |

## Results on other recordings

The model was then tested on three data sets it had never heard. It still puts most high-arousal clips above low ones, **but it calls nearly everything high.**

| Data set | Speakers | AUC (95% interval) | AUC within a person | Average score: anger | Sadness | Neutral clips called high |
|---|---|---|---|---|---|---|
| CREMA-D, new speakers | 19 | 0.81 (0.78 to 0.84) | 0.84 | 81 | 30 | 29% |
| ESD | 10 | 0.77 (0.72 to 0.82) | 0.82 | 95 | 86 | 100% |
| JL Corpus | 4 | 0.91 (0.83 to 0.97) | 0.92 | 90 | 64 | 84% |
| RAVDESS | 24 | 0.69 (0.67 to 0.72) | 0.74 | 94 | 88 | 97% |

**Main reason:** how much loudness varies, the measure with the most weight, is much larger in these sets. Background noise fills in the quiet parts of speech, so cleaner recordings probably vary more. The score therefore reflects the room as well as the voice.

**What to do:** never read one score as high or low. Compare a person only with their own other visits, in the same room, on the same device. The 50-point line has no meaning outside CREMA-D.

## Limits

- **The level is not comparable between rooms, devices, or studies.** See above.

- **It misses more than half of acted fear**, which matters in a PTSD study.
- Happiness also scores high, so a high number does not mean distress.
- Actors are not patients. It has not been tested on real stress or in people with PTSD.
- It learned from one data set, in English, recorded in one setting. Patients, ordinary conversation, phone microphones, and other languages are untested.
- This is a new, small model. It is not the lab's own model.

## Repeat it

Needs Node.js, and Python with numpy, pandas, and scikit-learn. Download `AudioWAV` and `VideoDemographics.csv` from CREMA-D, then run these here:

```bash
node extract_features.mjs path/to/AudioWAV features.csv
python3 train_arousal.py features.csv path/to/VideoDemographics.csv
node check_long_speech.mjs path/to/AudioWAV
python3 check_other_speech.py my_test_clips.csv
```

Step 2 rewrites `assets/arousal-model.js` and `results.json`. Step 3 adds the longer-speech results. Step 4 tests other data sets and writes `other_speech.json`; it uses the same list of clips as [`test_affect.py`](../affect-training/test_affect.py). If the measures in `assets/vocal.js` change, repeat all four. Do not commit the recordings or `features.csv`.
