# ACT architecture and speech model report

How the Auditory Core Test (ACT) is built, where each part lives, and how its emotion and voice arousal models were trained and tested. Written so sections can be used in a report. Current as of December 30, 2026.

**Status:** research prototype. "Tested" here means tested by the developer. Nothing in ACT has been clinically validated.

## Contents

1. [Summary](#1-summary)
2. [System overview](#2-system-overview)
3. [Where each part lives](#3-where-each-part-lives)
4. [What happens during a test](#4-what-happens-during-a-test)
5. [The tests and how they are scored](#5-the-tests-and-how-they-are-scored)
6. [Speech to text](#6-speech-to-text)
7. [Voice measures](#7-voice-measures)
8. [Model A: voice arousal](#8-model-a-voice-arousal)
9. [Model B: emotion estimate](#9-model-b-emotion-estimate)
10. [Data storage](#10-data-storage)
11. [Privacy and security](#11-privacy-and-security)
12. [How it was tested, and what was not](#12-how-it-was-tested-and-what-was-not)
13. [Differences from the proposal](#13-differences-from-the-proposal)
14. [Changing the system](#14-changing-the-system)
15. [Text for a methods section](#15-text-for-a-methods-section)
16. [Sources](#16-sources)

## 1. Summary

- ACT is a website of cognitive tests, questionnaires, and voice analysis. There is nothing to install.
- **The analysis runs on the participant's own device.** Speech to text, scoring, and emotion models are downloaded to the browser. Recordings are not sent out for analysis.
- Scores go to a private Google Sheet. The website can add records but cannot read them. An encrypted study server is also built, but not installed.
- Three kinds of speech model are used:

| Model | Job | Trained by | Training data |
|---|---|---|---|
| Whisper | Speech to text | OpenAI; used unchanged | OpenAI's own |
| Voice arousal (Model A) | How activated a voice sounds, 0 to 100 | This project | CREMA-D |
| Emotion estimate (Model B) | Shares for six emotions | This project, starting from two public models | CREMA-D, MELD, CMU-MOSEI, and EARS |
| Emotion in the words | Shares for seven emotions | This project, starting from a public model | [Five public text sets](../voice-sample/word-emotion/README.md#the-model) |

- **No ACT participant data was used to train any model.**
- Models A and B are exploratory. They learned from actors, and Model B also from TV scenes and natural speech. They have not been tested in people with PTSD.

## 2. System overview

```mermaid
flowchart LR
  subgraph GH["GitHub Pages (public)"]
    SITE["Website files"]
    EM["Emotion models"]
    AM["Voice arousal model"]
    WL["Scoring word lists"]
  end
  subgraph OUT["Outside downloads"]
    HF["Hugging Face: Whisper"]
    CDN["jsDelivr: Transformers.js"]
  end
  subgraph DEV["Participant's browser"]
    PAGE["Test page"]
    WORKER["Background worker: speech to text, voice measures, arousal, emotion"]
    SCORE["Test scorer"]
    LOCAL["Records kept in this browser"]
  end
  subgraph GOOG["Study's Google account (private)"]
    GS["Apps Script: Code.gs"]
    SHEET["Google Sheet: scores"]
    DRIVE["Drive folder: recordings (off)"]
  end
  SITE --> PAGE
  EM --> WORKER
  AM --> WORKER
  WL --> SCORE
  HF --> WORKER
  CDN --> WORKER
  PAGE -- recording --> WORKER
  WORKER -- words --> SCORE
  SCORE --> LOCAL
  WORKER -- voice measures --> LOCAL
  LOCAL -- scores and words --> GS
  GS --> SHEET
  GS -.-> DRIVE
```

ACT runs without its own server today. The website is a set of plain files, and the only code that runs outside the browser is one Google script. The optional [study server](../server/README.md) can take the place of the Google parts of this diagram.

| Choice | Reason | Cost |
|---|---|---|
| Analysis in the browser | Recordings need not leave the device, and there is no server to run | First use needs a large download, and older devices are slow |
| Plain HTML, CSS, and JavaScript, no build step | Every published file can be read as it is | Some code repeats |
| One folder for each test or group | A test can be added or replaced alone | Shared changes touch `assets/`, which affects all tests |
| Google Sheet for storage now | Private, familiar, no database to manage | Needs UCLA approval; not a clinical database |
| Optional study server | Encrypted, staff sign-in, activity log, on a computer the study controls | Someone must install, update, and back it up |

## 3. Where each part lives

The [main README](../README.md) lists the purpose of every file. This is the map by function.

| Part | Lives in | Runs on |
|---|---|---|
| Home page | `index.html` | Browser |
| Participant ID and test menu | `tests/index.html`, `tests/tests.js` | Browser |
| Records page for staff | `tests/records.html`, `tests/records.js` | Browser |
| Study settings | `assets/config.js` | Browser |
| Participant, records, sending | `assets/session.js` | Browser |
| Microphone, recording, spoken instructions | `assets/voice.js` (Animal Naming: `animal-naming/recorder.js`) | Browser |
| Speech to text, and running the emotion models | `assets/transcriber.js` | Browser, background worker |
| Pitch, loudness, pauses, voice quality | `assets/vocal.js` | Browser, background worker |
| Voice arousal: calculation and trained numbers | `assets/arousal.js`, `assets/arousal-model.js` | Browser, background worker |
| Emotion models, trained files | `voice-sample/affect-models/` | Browser, background worker |
| Staff corrections | `assets/review.js` | Browser |
| Each test | `animal-naming/`, `digit-span/`, `verbal-fluency/`, `word-list/`, `voice-sample/`, `spoken-tasks/`, `stroop/`, `attention/`, `reaction-time/`, `questionnaires/`, `caps-5/` | Browser |
| Animal word lists and original Python scoring | `animal-naming/scoring/` | Lists: browser. Python: by hand |
| Storage in use | `storage/Code.gs` | Google |
| Optional encrypted storage | `server/` | A study's own server. Not installed |
| Automated checks | `checks/`, `server/test_app.py` | By hand, on a computer |
| Training and testing of voice arousal | `voice-sample/arousal-model/` | By hand, on a computer |
| Training and testing of the emotion estimate | `voice-sample/affect-training/` | By hand, on a computer |
| Guides, data dictionary, validation plan | `docs/` | Reading only |

**Kept elsewhere**

| Item | Where | Why |
|---|---|---|
| Whisper speech-to-text models | [Hugging Face, small.en](https://huggingface.co/onnx-community/whisper-small.en) and [base.en](https://huggingface.co/onnx-community/whisper-base.en) | Public, unchanged, and large |
| Transformers.js, fixed at version 4.4.0 | jsDelivr | Public library that runs the models |
| Scores | Private Google Sheet | Participant data must not be public |
| Training recordings | Their original sources (section 9.2) | Not ours to republish |

## 4. What happens during a test

For the whole visit, from giving an ID to checking scores, see the [workflow map](../README.md#how-a-visit-works).

```mermaid
sequenceDiagram
  participant P as Participant
  participant T as Test page
  participant W as Background worker
  participant B as Browser storage
  participant G as Google script
  participant S as Private Sheet
  P->>T: Study ID and visit number
  T->>P: Instructions and microphone check
  P->>T: Speaks
  T->>B: Creates a session record
  T->>W: Recording
  W->>W: Cut at pauses, turn into words, measure the voice
  W->>T: Words and voice measures
  T->>T: Apply the test's scoring rules
  T->>B: Add score to the record
  B->>G: Send record
  G->>G: Check ID, code, field names, sizes
  G->>S: Add or update one row, and keep a copy in History
```

- Every session gets a permanent random ID. A later correction updates the same row, and earlier versions stay in the History tab.
- If the connection fails, the record waits in the browser and is tried again on the next page.
- Animal Naming can also score a recording made earlier. It skips the microphone steps, and the rest is the same.
- Digit Span, Go/No-Go, 2-Back, Reaction Time, and the questionnaires can be answered without a voice recording.

## 5. The tests and how they are scored

| Test | Main score | Method | Code |
|---|---|---|---|
| Animal Naming | Different animals in 60 seconds | Longest names first, each animal once. A category such as "dog" does not count if a member was named | `animal-naming/scorer.js` |
| Digit Span | Sets answered correctly | Two forward and two reverse trials at each length, from 3 digits. A direction ends after two errors at one length | `digit-span/digit-span.js` |
| FAS | Different words over three minutes | Repeats, changed endings, names, and numbers do not count | `verbal-fluency/scorer.js` |
| Rey Auditory Verbal Learning Test | Words recalled over five rounds, out of 75 | Also a second list, 20-minute recall, and yes or no recognition. Two versions | `word-list/words.js` |
| Voice Sample | None; voice measures | One minute of free speech | `voice-sample/voice-sample.js` |
| Hearing Check | Words repeated, out of 8 | Equipment check, not a medical test | `spoken-tasks/` |
| Story Recall, now and later | Ideas recalled, out of 25 | Matches key words for each idea | `spoken-tasks/scoring.js` |
| Oral Trail Making | Seconds for part B | Order checked by longest matching sequence | `spoken-tasks/scoring.js` |
| Stroop | Percent of ink colors said correctly, out of 64 | Also the extra time when word and color differ | `stroop/scoring.js` |
| Action Fluency | Different words in 60 seconds | Repeats do not count | `spoken-tasks/scoring.js` |
| Reading Aloud | Percent of passage matched | Same sequence method | `spoken-tasks/scoring.js` |
| Talk About Art | Words said; voice measures | Free speech. Not a graded test | `spoken-tasks/tasks.js` |
| Go/No-Go, 2-Back | Percent correct | Also d-prime and response times | `attention/attention.js` |
| Reaction Time | Average time to choose among four squares. Lower is better | Follows the Deary-Liewald task. Also simple reaction time, errors, and variation | `reaction-time/reaction-time.js` |
| PCL-5, PSS-10, PHQ-9, GAD-7, LEC-5, ERQ | Published totals; LEC-5 has counts only, and ERQ has two averages | Self-report | `questionnaires/forms.js` |
| PC-PTSD-5, PCL-M, Mississippi Scale, MIDS, CES, DRRI-2 Warfare Exposure, NSI, SWLS, PROMIS-29, PANAS | Published scoring | Self-report. See [`MILITARY_MEASURES.md`](MILITARY_MEASURES.md) | `questionnaires/military-forms.js` |
| Session ratings, Creative Forces survey | No total; each rating or part is stored | Self-report | `questionnaires/military-forms.js` |
| AUDIT-C, CUDIT-R, BBGS, PEG, UCLA-3 | Published scoring | Self-report | `questionnaires/addiction-forms.js` |
| TAPS, BAM | No total; a score for each substance or group | Self-report | `questionnaires/addiction-forms.js` |
| HAM-A, HAM-D | Published totals | Entered by a trained rater | `questionnaires/forms.js` |
| CAPS-5 interview ratings | Severity 0 to 80, and each diagnostic rule | Entered by a trained interviewer. The interview questions are not included | `caps-5/scoring.js` |

All stored columns are defined in [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md). Items written for this site have no published norms: Stroop, Story Recall, Go/No-Go, 2-Back, and the new words in Rey recognition. Reaction Time follows a published task, but its norms do not apply.

## 6. Speech to text

Code: `assets/transcriber.js`. Model: OpenAI's Whisper, English versions, unchanged.

1. Audio is converted to one channel at 16,000 samples a second.
2. Recordings longer than 28 seconds are cut at the quietest 0.3-second moment, at least 15 seconds in, so words are not split. Pieces do not overlap, so nothing is counted twice.
3. Silent pieces are skipped, because Whisper can invent words in silence.
4. Whisper runs in the browser as WebAssembly, with weights stored as 8-bit numbers.

| Device | Model | Download |
|---|---|---|
| Computers | Whisper small.en | About 250 MB |
| Phones, tablets, and devices reporting under 4 GB of memory; Digit Span on every device | Whisper base.en | About 80 MB |

**Known risk:** accuracy on ACT recordings has not been measured. Staff can correct any transcript; the automatic words are always kept beside the correction.

## 7. Voice measures

Code: `assets/vocal.js`. These are direct measurements, not a trained model.

The recording is cut into 40-millisecond frames, one every 10 milliseconds. Pitch comes from the autocorrelation of each frame, corrected for the shape of the window (Boersma, 1993), between 75 and 400 Hz.

| Group | Measures |
|---|---|
| Pitch | Median, variation, change between frames |
| Loudness | Average, variation, change between frames |
| Voice quality | Harmonics-to-noise ratio, brightness (1000 to 5000 Hz against 50 to 1000 Hz) |
| Timing | Share of time speaking, pauses of 0.5 seconds or more, longest pause, time to first speech |

Loudness and voice quality depend on the microphone and room. Compare a person with their own visits on the same device.

## 8. Model A: voice arousal

A number from 0 to 100 for how activated a voice sounds. It is shown for Voice Sample and Reading Aloud. Full details: [`arousal-model/README.md`](../voice-sample/arousal-model/README.md).

| | |
|---|---|
| **Data** | CREMA-D only |
| **High arousal** | Anger, fear, happiness |
| **Low arousal** | Neutral, sadness. Disgust was left out because it fits neither group |
| **Input** | Measures from `assets/vocal.js`, the same code the website uses |
| **Method** | Logistic regression. Penalty chosen by 5-fold cross-validation, keeping each actor in one fold |
| **Training** | 4,881 clips, 72 actors |
| **Test** | 1,285 clips, 19 other actors |
| **On the website** | Speech is cut into 2.5-second pieces, and the results are averaged |

**Results on the 19 new actors:** AUC 0.81 (95% interval 0.78 to 0.85), where 0.5 is chance and 1.0 is perfect. For about 34 seconds of joined speech, 0.88. It called 92% of angry clips high, 73% of happy, and only **41% of fearful clips**.

**Results on other recordings:** AUC 0.77 on ESD, 0.91 on the JL Corpus, and 0.69 on RAVDESS. **The level did not carry over:** 84% to 100% of neutral clips were called high, mainly because loudness varies more in those recordings. Compare a person only with their own other visits, in the same room, on the same device.

**Files:** `extract_features.mjs` measures the clips, `train_arousal.py` trains and tests, `check_long_speech.mjs` checks longer speech, `check_other_speech.py` checks other data sets, and the result is `assets/arousal-model.js`.

## 9. Model B: emotion estimate

Full research paper: [`AFFECT_PAPER.md`](AFFECT_PAPER.md).

This model listens to the voice. A separate model, also trained by ACT, estimates emotion from the transcript: [`word-emotion/README.md`](../voice-sample/word-emotion/README.md).

Shares for anger, disgust, fear, happiness, neutral, and sadness, which add to 100%. Staff start it with a button on the Voice Sample page. Full details: [`affect-training/README.md`](../voice-sample/affect-training/README.md).

**Updated December 31, 2026.** The website uses a retrained version (`whisper-v2`, `wavlm-v2`) with the same design. It added 5,800 clips from CMU-MOSEI and 1,230 from EARS. It did better on natural speech (33% on computers, up from 23%) and worse on acted speech, and **did not pass the rule set for it in advance. The lab chose to use it anyway.** Sections 9.2 to 9.7 describe the first version. The retraining and the decision are in section 5.8 of the [paper](AFFECT_PAPER.md).

### 9.1 Design

```mermaid
flowchart TB
  A["Speech, cut into 8-second pieces"] --> B1
  A --> C1
  subgraph ONE["Part 1: Whisper, 65 MB, all devices"]
    B1["Layers 1 to 4, unchanged"] --> B2["Layers 5 to 8, retrained for emotion"]
    B2 --> B3["5 small classifiers, after layers 4 to 8, averaged"]
  end
  subgraph TWO["Part 2: WavLM Large, 141 MB, computers only"]
    C1["Layers 1 to 10 of 24, unchanged"] --> C2["2 small classifiers, after layers 7 and 10, averaged"]
  end
  B3 --> D["Combine both parts"]
  C2 --> D
  D --> E["Average over all pieces: six shares"]
```

**Why two parts?** They make different mistakes. In development, adding Part 2 gained about 5 to 6 points on RAVDESS and the JL Corpus and lost nothing on the other sets. Using all 24 WavLM layers was no better than using 10.

**How they are combined:** for each piece, the two sets of shares are combined by geometric mean, so an emotion needs support from both, then scaled to add to 1. Pieces are then averaged. Pieces that are silent or under 2 seconds are skipped.

### 9.2 Which dataset did what

| Dataset | Kind of speech | Role | Clips | License |
|---|---|---|---|---|
| [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) | 91 actors, set sentences | **Trained Model A, and both parts of Model B** (72 actors) | 5,891 for Model B | Open Database License |
| | | **Tested** both models (19 other actors) | 1,551 for Model B | |
| [MELD](https://huggingface.co/datasets/ajyy/MELD_audio) | TV show conversation | **Trained both parts of Model B** | 2,550 | GPL-3.0 as listed; clips are from a copyrighted show |
| [MELD test set](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test) | Same show, other clips | **Tested** Model B | 1,076 | As above |
| [ESD](https://huggingface.co/datasets/AbstractTTS/ESD_english) | 10 English speakers, acted | **Final test** of Model B, not used for any choice | 1,715 | Not stated here; [another copy](https://huggingface.co/datasets/jspaulsen/esd) lists CC BY-NC 4.0 |
| [RAVDESS](https://zenodo.org/records/1188976) | 24 actors | **Tested** Model B | 1,056 | CC BY-NC-SA 4.0 |
| [JL Corpus](https://www.kaggle.com/datasets/tli725/jl-corpus) | 4 speakers, acted | **Tested** Model B | 960 | CC0 |

The two starting models had their own earlier training:

| Starting model | Earlier training | Changed here? | License |
|---|---|---|---|
| [Whisper small.en](https://huggingface.co/openai/whisper-small.en) | Speech to text, by OpenAI | Layers 5 to 8 retrained; layers 9 to 12 not used | Apache 2.0 |
| [3loi WavLM Large](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) | Emotion in podcast speech (MSP-Podcast), by the 3loi team | No. Only new classifiers were added | MIT |

So **MSP-Podcast influenced Part 2 indirectly**, but ACT did not download or train on it.

### 9.3 Training clips

8,441 clips, all listed by name in [`training_clips.csv`](../voice-sample/affect-training/training_clips.csv).

| Emotion | CREMA-D | MELD | Total |
|---|---|---|---|
| Anger | 1,006 | 450 | 1,456 |
| Disgust | 1,006 | 256 | 1,262 |
| Fear | 1,006 | 244 | 1,250 |
| Happiness | 1,006 | 450 | 1,456 |
| Neutral | 861 | 700 | 1,561 |
| Sadness | 1,006 | 450 | 1,456 |
| **Total** | **5,891** | **2,550** | **8,441** |

- **CREMA-D** supplies clear examples from many voices. The label is the emotion the actor was asked to show.
- **MELD** supplies conversational speech, with background sound and natural pacing. MELD also labels surprise, which was not used.
- Each emotion in each dataset was given equal total weight, so common emotions and the larger dataset did not dominate.
- The 19 CREMA-D test actors were kept out completely.

### 9.4 Training Part 1 (Whisper)

Script: `train_affect.py`

1. Each clip was converted to 16,000 samples a second and cut at 8 seconds.
2. Layers 1 to 4 were run once and their output saved, for speed. They were not changed.
3. Output was averaged over time after each of layers 4 to 8, and each average fed one small classifier.
4. The classifiers were started from a logistic regression on unchanged Whisper.
5. Layers 5 to 8 and the classifiers were then trained together.

| Setting | Value |
|---|---|
| Passes through the data | 3 |
| Batch size | 16 clips |
| Learning rate | 0.00002 for layers; 0.0001 for classifiers |
| Schedule | 100-step warm-up, then a steady decrease |
| Optimizer | AdamW, weight decay 0.05 |
| Loss | Weighted cross-entropy, label smoothing 0.1 |
| Protection against overfitting | Dropout 0.2; a random stretch of up to 15% of each clip blanked; no clip weighted above 4 times the average |
| Equipment | 2 processor cores, about 2 hours, no graphics card |

### 9.5 Training Part 2 (WavLM)

Script: `train_second.py`

1. Up to 15 seconds of each clip was run through the first 10 layers of the 3loi model, which were not changed.
2. Output was averaged over time after layers 7 and 10.
3. One logistic regression was fitted to each average, with the same weights as Part 1.

This takes about 1 hour on 2 processor cores.

### 9.6 Packaging for the browser

Script: `export_affect.py`

- Each part became one ONNX model that holds every step from sound wave to six numbers.
- Large tables were stored as 8-bit numbers to shrink the download.
- Part 2 was split because GitHub allows at most 100 MB in one file.
- **All results below are from these packaged files**, not the larger originals. In development, browser output matched Python output.

### 9.7 Results

Balanced accuracy: the share of clips named correctly, averaged over emotions. Brackets are 95% intervals made by resampling whole speakers. "Old model" is the [public model](https://huggingface.co/onnx-community/Speech-Emotion-Classification-ONNX) ACT used before.

| Test set | Guessing | Old model | New, computers | New, phones |
|---|---|---|---|---|
| **ESD, the fairest test** | 25% | 66% (61 to 72) | **72% (66 to 77)** | 66% (61 to 71) |
| JL Corpus | 25% | 63% (52 to 74) | 78% (75 to 81) | 73% (70 to 78) |
| CREMA-D, new speakers | 17% | 62% (59 to 65)* | 78% (74 to 82) | 77% (74 to 81) |
| RAVDESS | 17% | 56%* | 71% (66 to 75) | 67% (63 to 71) |
| MELD, TV conversation | 17% | 23% | 35% | 34% |

\* The old model had been trained on many of these same clips, so these figures flatter it.

**On ESD, the gain was about 5 points (95% interval 0.3 to 10.9), and 7 of 10 speakers did better.** This is modest, and the phone version did not improve on the old model there.

Share of each emotion found, computers version, with the old model in brackets:

| Emotion | ESD | CREMA-D | MELD |
|---|---|---|---|
| Anger | 97% (49%) | 88% (49%) | 44% (7%) |
| Disgust | Not in set | 79% (88%) | 28% (37%) |
| Fear | Not in set | 60% (43%) | 22% (26%) |
| Happiness | 49% (63%) | 78% (60%) | 39% (21%) |
| Neutral | 80% (73%) | 94% (58%) | 39% (2%) |
| Sadness | 62% (81%) | 69% (74%) | 37% (44%) |

The gains are largest for anger and neutral. **The new model finds less sadness than the old one in all three sets**, and less happiness on ESD.

For context, people who only heard CREMA-D clips [named the intended emotion 40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/).

### 9.8 Limits

- **Weak on natural speech:** about 1 in 3 correct on TV scenes and on YouTube speech (CMU-MOSEI), by balanced accuracy. The 8-second pieces are not the cause: they did no worse than 2.5-second ones. The Voice Sample is closer to conversation than to acting.
- **Misses much fear**, which matters for PTSD.
- Labels are what an actor intended or what raters perceived, not what anyone felt.
- Not tested in people with PTSD, on phone microphones, or in other languages.
- ESD and CMU-MOSEI are the only sets that played no part in choices. The other test figures may be slightly high, and MELD training and test clips share actors.
- It always answers, even when unsure. It is not a measure of PTSD, mood, or stress.
- Computers and phones use different versions. Compare visits only on the same kind of device; `affect_model` records which was used.
- MELD's source is a copyrighted TV show. Ask UCLA to review the licenses before wider release or commercial use.

### 9.9 Improving it

[`DATASETS.md`](../voice-sample/affect-training/DATASETS.md) compares other data. Emo-Emilia, EARS, and CMU-MOSEI have now been used. Suggested next step: request MSP-Podcast and Extended DAIC, which has PTSD symptom scores.

## 10. Data storage

Code: `assets/session.js` in the browser and `storage/Code.gs` at Google. Setup: [`STORAGE_SETUP.md`](STORAGE_SETUP.md).

| Place | Contents | Kept |
|---|---|---|
| Browser, this tab | Current ID and visit | Until the tab closes |
| Browser, this device | Session records, and the list waiting to be sent | Until staff delete them |
| Sheet, Records tab | One row for each session | Until staff delete them |
| Sheet, History tab | Every version of every record | Until staff delete them |
| Sheet, Participants tab | Approved IDs and access codes. Empty now, so any ID is accepted | Set by staff |
| Drive folder | Recordings, **turned off** | Not used |

**Optional study server.** `server/app.py` accepts the same messages, so changing `storageUrl` is enough to switch. It encrypts data with AES-256-GCM before writing it, keeps the key in a separate file, and gives staff a sign-in, downloads, an activity log, and a way to erase one participant. It is not installed.

Current account: Dr. Anderson's personal Gmail, for test data only.

## 11. Privacy and security

- Recordings stay in the browser unless staff save them or turn on upload.
- Study codes are used instead of names.
- The Google script accepts records and never returns stored data. It checks IDs, field names, and sizes, and stops submitted text from running as a formula.
- Access codes work on the live script but are off.
- **Main gaps:** personal Gmail has no HIPAA agreement, participants do not log in, records in the browser are not encrypted, and there has been no outside security review. The study server would close the storage gap, once UCLA approves and runs it.

Full list and approvals needed: [`PRIVACY_SECURITY.md`](PRIVACY_SECURITY.md).

## 12. How it was tested, and what was not

| Checked | How |
|---|---|
| Every test, start to finish | Automated Chromium, Firefox, and WebKit, the engine inside Safari, mostly with a stand-in for speech to text. In WebKit, a stand-in also replaces the microphone, and only Stroop's scoring was checked |
| Emotion models on the live website | Automated Chromium browser |
| Animal Naming scorer | Same score as the Python script for the same transcript |
| Google storage | Every test on the live site as TEST01; access codes on the live script |
| Study server | 22 checks of its own, and the website sending to it on one computer |
| Models A and B | Speakers not used in training, except that MELD's test shares TV actors |

| Not checked |
|---|
| Automatic scores against trained human scorers |
| Remote against in-person testing |
| Speech-to-text errors on ACT recordings |
| Recording in real Safari, a physical phone, or a Windows PC |
| The study server on a real network |
| Any model in people with PTSD |

[`VALIDATION_PLAN.md`](VALIDATION_PLAN.md) is a draft study to close the clinical gaps.

## 13. Differences from the proposal

[`PROPOSAL_CHECKLIST.md`](PROPOSAL_CHECKLIST.md) covers every item. The parts that are not complete:

| Item | Where it stands |
|---|---|
| Lab's own affect model | Not included. New models were trained on public data instead |
| Validated stress measure | PSS-10 questionnaire added. No validated measure of stress from voice; voice arousal is an exploratory stand-in |
| CAPS-5 interview | All ratings and scoring are built and match the official form. The questions are read from that form, not from this website |
| HIPAA-level storage | An encrypted server is built. UCLA must approve and run it, or approve another account |
| Security testing | Developer checks only, now automated. No outside review |
| Open-source release | Not open source. The code is public under interim terms that limit commercial and grant-funded use. The proposal said open source, so UCLA and the funder should confirm |
| Webinars, workshops, conference talks | Materials drafted in [`WORKSHOP.md`](WORKSHOP.md). None held |
| Release through the NNN | Not started |
| Clinical validation | Planned, not started |

## 14. Changing the system

| To change | Edit |
|---|---|
| Speech model, delays, upload, access codes, storage address | `assets/config.js` |
| Animal names | CSV files in `animal-naming/scoring/`. Rules need Dr. Anderson's approval |
| A questionnaire | `questionnaires/forms.js`, `military-forms.js`, or `addiction-forms.js` |
| The veterans page | `veterans/index.html` |
| A spoken test | `spoken-tasks/tasks.js` |
| Voice measures | `assets/vocal.js`, then retrain Model A, which depends on them |
| Emotion models | Retrain, save in a new folder such as `whisper-v2`, and update `affectModels` in `assets/config.js` |
| Storage script | `storage/Code.gs`, then publish a new version at Google. Make the same change in `server/app.py` |

To run the site on a computer: `python3 -m http.server` in the main folder, then open `http://localhost:8000/tests/`.

To repeat the emotion training:

```bash
cd voice-sample/affect-training
python3 train_affect.py path/to/AudioWAV path/to/meld_train work   # Part 1
python3 train_second.py path/to/AudioWAV path/to/meld_train work   # Part 2
python3 export_affect.py work                                      # package both
python3 test_affect.py my_test_clips.csv                           # test
```

## 15. Text for a methods section

Edit as needed, and check against the final version used.

> ACT is a browser-based assessment platform. Speech was transcribed on the participant's device with OpenAI's Whisper (English models) and scored with rule-based algorithms specific to each test. Acoustic measures of pitch, loudness, voice quality, and timing were calculated from 40 ms frames at 10 ms steps.
>
> Vocal affect was estimated with an ensemble of two models trained on 8,441 public clips: 5,891 acted clips from 72 speakers in CREMA-D and 2,550 clips of television dialogue from MELD. The first model fine-tuned layers 5 to 8 of the Whisper small.en encoder. The second fitted logistic regression classifiers to layers 7 and 10 of a frozen WavLM Large model previously tuned on podcast speech. Classes were weighted equally within each dataset. Both models were then retrained with 5,800 clips of natural speech from CMU-MOSEI and 1,230 clips of improvised speech from EARS. The ensemble was used on computers and the first model alone on mobile devices.
>
> The retrained models were compared with the earlier ones under a rule published in advance. On computers, balanced accuracy on natural speech from online videos (CMU-MOSEI; 1,043 clips, six emotions, chance 17%) was 33.2%, against 22.6% before. On acted speech it was 64.4% on ESD (10 speakers, four emotions, chance 25%), against 72.0%, and 77.2% on 19 held-out CREMA-D speakers (six emotions, chance 17%), against 78.1%. The mean loss on four acted sets, 3.9 points, exceeded the prespecified limit of 3, and the mobile version also missed one criterion. The retrained models were used despite this, a decision made after the results were known, because participants speak freely in this task. The models have not been validated in people with PTSD, and affect estimates are exploratory.

## 16. Sources

**Data:** [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D), [CREMA-D listener study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/), [MELD training audio](https://huggingface.co/datasets/ajyy/MELD_audio), [MELD test audio](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test), [ESD](https://huggingface.co/datasets/AbstractTTS/ESD_english), [RAVDESS](https://zenodo.org/records/1188976), [JL Corpus](https://www.kaggle.com/datasets/tli725/jl-corpus)

**Models:** [Whisper small.en](https://huggingface.co/openai/whisper-small.en), [3loi WavLM](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical), [replaced model](https://huggingface.co/onnx-community/Speech-Emotion-Classification-ONNX)

**Tests:** sources for each instrument are at the top of `questionnaires/forms.js`, `spoken-tasks/tasks.js`, and `word-list/words.js`.
