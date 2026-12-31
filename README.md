# Auditory Core Test (ACT)

The Auditory Core Test is a research software platform under development at the University of California, Los Angeles for remote assessment of cognition, psychiatric symptoms, and vocal affect.

## Project information

- **Principal Investigator:** Ariana Anderson
- **Institution:** University of California, Los Angeles (UCLA)
- **Research network:** National Neuropsychology Network (NNN)
- **Funding:** Brain & Behavior Research Foundation (BBRF), Grant #34030

## Current status

All tests below run in the browser at the [Tests page](https://arianaanderson.github.io/act-toolbox/tests/). Recordings are transcribed and scored on the participant's own device.

**Private storage is connected.** Scores from every test go to the private Google Sheet "ACT study data" in Dr. Anderson's personal Gmail account, and a copy stays in the browser. Voice recordings are not uploaded. Personal Gmail has no HIPAA agreement, so use test data only until UCLA approves the storage. See [`docs/STORAGE_SETUP.md`](docs/STORAGE_SETUP.md). This is a research prototype. Automatic scores have not been validated against trained human scorers.

**A recording made earlier can be scored.** On the Animal Naming page, staff open "For study staff: score a recording you already have".

**An encrypted study server is built but not installed.** It could replace the Google Sheet once UCLA approves and runs it. See [`server/README.md`](server/README.md).

**Access codes are built but off.** Participants enter a study ID only. See [`docs/STORAGE_SETUP.md`](docs/STORAGE_SETUP.md) to turn codes on.

| Test | Folder |
|---|---|
| Animal Naming | `animal-naming/` |
| Digit Span | `digit-span/` |
| Rey Auditory Verbal Learning Test, two versions | `word-list/` |
| FAS (letter fluency) | `verbal-fluency/` |
| Voice Sample (voice measures, and exploratory estimates of voice arousal, emotion in the words, and emotion in the voice) | `voice-sample/` |
| Hearing Check, Story Recall (two parts), Oral Trail Making, Action Fluency, Reading Aloud, Talk About Art | `spoken-tasks/` |
| Stroop | `stroop/` |
| Go/No-Go, 2-Back | `attention/` |
| Reaction Time (processing speed) | `reaction-time/` |
| PCL-5, PSS-10 (stress), PHQ-9, GAD-7, LEC-5, ERQ (managing emotions) | `questionnaires/` |
| Alcohol, drugs, and gambling: AUDIT-C, TAPS, CUDIT-R (cannabis), BBGS (gambling), BAM (progress in addiction treatment) | `questionnaires/` |
| PEG (pain), UCLA-3 (loneliness) | `questionnaires/` |
| Military and veterans: PC-PTSD-5, PCL-M, Mississippi Scale, MIDS, CES, DRRI-2 Warfare Exposure, NSI | `questionnaires/` |
| Creative Forces and arts programs: Session ratings before and after, PROMIS-29, PANAS (past week and right now), SWLS, Creative Forces survey | `questionnaires/` |
| HAM-A, HAM-D, for trained raters | `questionnaires/` |
| CAPS-5 interview ratings, for trained interviewers | `caps-5/` |

**What each test measures, who made it, and why it is used** is shown at the start of every test and listed on the [About the tests page](https://arianaanderson.github.io/act-toolbox/tests/about.html). The words are in `assets/about.js`.

**[Veterans and PTSD](https://arianaanderson.github.io/act-toolbox/veterans/)** explains PTSD symptoms, related problems such as addiction, which test covers each problem, and where to get help.

**Scores are shown on the last page of every test**, to whoever took it, including depression and PTSD scores. To hide them from participants, change `showScores` to `false` in `assets/config.js`. LEC-5, TAPS, BAM, PROMIS-29, PANAS, session ratings, and the Creative Forces survey have no single total, by design. Their separate scores are shown and stored.

**Spoken tests need the page to stay open** until the score appears, because the words are found on the person's own device. The page says about how long. Other tests score at once.

## How a visit works

```mermaid
flowchart TD
  A["Study team gives the person a study ID and visit number"] --> B{"How is it given?"}
  B -->|"At home, by the participant"| C["Send a link: the Tests page, or one test"]
  B -->|"In person or on a call"| D["Staff open the Tests page"]
  B -->|"CAPS-5, HAM-A, HAM-D"| E["Trained interviewer talks with the person first"]
  C --> F["Enter ID and visit on the website"]
  D --> F
  E --> F
  F --> G["Spoken tests: listen and speak"]
  F --> H["Questionnaires and key-press tests: choose answers"]
  F --> I["Interviewer enters ratings"]
  G --> J["Speech becomes words on that device"]
  J --> K["Website scores the answers on that device"]
  H --> K
  I --> K
  K --> L["Saved in that browser"]
  L --> M["Sent to the private Google Sheet. Tries again later if offline"]
  K -.-> R["Staff save the voice recording. It is not uploaded"]
  K -.-> N["Safety message, if a suicide question is above its lowest answer. Nobody is alerted"]
  M --> O["Staff check transcripts, scores, and safety answers"]
  O --> P["Compare visits and analyze"]
```

The same map as a picture: [`docs/workflow-map.png`](docs/workflow-map.png).

**Where files come from and where data goes:** five pictures in [`docs/DIAGRAMS.md`](docs/DIAGRAMS.md). Two are here.

![Where every website file comes from](docs/diagrams/1-where-files-come-from.png)

![Where participant data goes](docs/diagrams/4-where-data-goes.png)

**Does someone have to start the participant off?** No. The tests exist only as web pages, so the person must open the website, but staff do not need to be there.

- Send the [Tests page](https://arianaanderson.github.io/act-toolbox/tests/) for the full menu, or a link to one test, such as `https://arianaanderson.github.io/act-toolbox/tests/?next=digit-span`. The link asks for the ID and visit, then opens that test. The last word is the test's key in `tests/tests.js`.
- While access codes are off, any ID works, so check for typing mistakes. With codes on, list the person in the Google Sheet first.
- Use the same browser, ID, and visit for both parts of the Rey word list and Story Recall.
- The website does not run over the telephone. For paper or phone answers, staff must enter them.
- CAPS-5, HAM-A, and HAM-D start with a trained interviewer, not with the participant.

## Not yet tested: Safari and real phones

Checked on December 30, 2026. Use Chrome or Edge on a computer for study visits. Participants install nothing: no Python and no programs. The first spoken test downloads the speech model, so it needs the internet.

| Browser | What was checked |
|---|---|
| Chrome's engine, also used by Edge | Every test, from start to score, by an automated check. On December 30, 2026, every test was also taken on the public website, in Chrome on a Mac or, for the 10 added later that day, in Chromium on Linux. Storage accepted every score |
| Firefox | Every test, from start to score, by an automated check |
| Safari 18.6 on a Mac | The 36 test pages that existed that morning open, and 14 sampled form scores were right. The 10 added later were checked only in Safari's engine. **Recording has not been tested**, because Safari needs a person to allow the microphone |
| iPhones and Android phones | **Not tested.** Only the layout was checked, at a phone's screen size |
| A Windows computer | **Not tested**, but Chrome and Edge there use the same engine |

To test a phone or Safari, use the ID `TEST01` and check that:

1. The [Tests page](https://arianaanderson.github.io/act-toolbox/tests/) opens, and text and buttons fit the screen.
2. The browser asks to use the microphone, and Hearing Check plays its sounds.
3. Animal Naming records for the full minute, then shows a transcript and score. The first use downloads the speech model, so use Wi-Fi.
4. Voice Sample finishes without the page closing or reloading. It uses the most memory.
5. One questionnaire, such as PSS-10, can be finished and saved.
6. Each result appears once in the private Google Sheet.

Test at least Safari on an iPhone, Safari on a Mac, and Chrome on an Android phone. Write down the device, browser version, date, and any problem, then update this note.

## How the files fit together

For diagrams, model training, datasets, and results, see the full [architecture report](docs/ARCHITECTURE.md).

```text
index.html  (home page, "Tests" tab, list of all tests)
   |
tests/index.html + tests.js  (participant ID, then choose a test)
   |-- animal-naming/   index.html --> recorder.js      --> scorer.js + scoring/ word lists
   |-- digit-span/      index.html --> digit-span.js
   |-- word-list/       index.html --> word-list.js     --> words.js
   |-- verbal-fluency/  index.html --> fas.js           --> scorer.js
   |-- voice-sample/    index.html --> voice-sample.js
   |-- spoken-tasks/    index.html --> spoken-task.js   --> tasks.js --> scoring.js
   |-- stroop/          index.html --> stroop.js       --> scoring.js
   |-- attention/       index.html --> attention.js
   |-- reaction-time/   index.html --> reaction-time.js
   |-- questionnaires/  index.html --> questionnaire.js --> forms.js + military-forms.js + addiction-forms.js
   |-- caps-5/          index.html --> caps-5.js        --> scoring.js
   |-- veterans/        index.html  (information page, links to tests)
   |-- analyses/        index.html  (statistical help and research background)
   |-- materials/       index.html  (links to guides, checks, and plans)
   |-- affect-paper/    index.html  (research paper on the emotion models)
   |-- tests/records.html --> records.js   (compare visits, download, delete)

Shared files in assets/:
   every test page     act.css, config.js, session.js
   voice tests         voice.js --> transcriber.js --> vocal.js
   Voice Sample and
   Reading Aloud       transcriber.js --> arousal.js --> arousal-model.js
   Voice Sample        transcriber.js --> word-emotion.js              (emotion in the words)
                       transcriber.js --> voice-sample/affect-models/  (emotion in the voice)
   FAS, Rey list,
   Voice Sample,
   Stroop, and
   spoken-tasks/       review.js
   (Animal Naming has its own recording and review code, and shares transcriber.js.)

Where scores go:
   session.js --> this browser
              --> storage/Code.gs --> private Google Sheet      (used now)
              or  server/app.py   --> encrypted study server    (optional, not installed)

How the voice arousal model was made, run by hand on a computer:
   CREMA-D recordings --> voice-sample/arousal-model/ --> assets/arousal-model.js

How the emotion models were made, run by hand on a computer:
   Public recordings of speech --> voice-sample/affect-training/ --> voice-sample/affect-models/

Original method, separate from the website, run by hand on a computer:
   WAV recording --> animal-naming/scoring/Animals_11_28_22.py --> score text file
```

## Every file and its purpose

### Main folder

| File | Purpose |
|---|---|
| `index.html` | ACT home page. Its styles are inside the file. |
| `README.md` | This guide. |
| `CHANGELOG.md` | Changes that affect participants or how scores compare. |
| `CONTRIBUTING.md` | How others can report problems, suggest tests, or change the code. |
| `LICENSE.md` | Interim terms of use: who may use ACT, and when an agreement and payment are needed. |
| `SECURITY.md` | How to report a security problem privately. |
| `CITATION.cff` | How to cite this software. GitHub reads it for the "Cite this repository" button. |
| `codemeta.json` | Software description in the CodeMeta standard, for research catalogs. JSON cannot hold comments. |
| `.gitignore` | Keeps voice recordings, transcripts, score files, and server data and keys out of GitHub. |
| `.nojekyll` | Tells GitHub Pages to publish the files exactly as they are. |

### `.github/`: forms for people who want to help

| File | Purpose |
|---|---|
| `ISSUE_TEMPLATE/config.yml` | Settings for the "New issue" page. |
| `ISSUE_TEMPLATE/problem.yml` | Form for reporting a problem. |
| `ISSUE_TEMPLATE/suggestion.yml` | Form for suggesting a test or change. |
| `pull_request_template.md` | Checklist for code changes. |

### `assets/`: shared by the tests

| File | Purpose |
|---|---|
| `config.js` | Study settings: storage address, recording upload, speech models, Rey word list and Story Recall delays, access codes. |
| `act.css` | Colors, fonts, buttons, and layout for the test pages. |
| `session.js` | Remembers the participant ID, keeps session records, sends them to storage, checks access codes, names files, and builds CSV files. |
| `voice.js` | Microphone, recording, WAV files, and spoken instructions. |
| `transcriber.js` | Turns recordings into words inside the browser, with the Whisper speech model. Also runs the emotion models. |
| `word-emotion.js` | Rules that turn a transcript into seven emotions, for the Voice Sample. |
| `vocal.js` | Measures pitch, loudness, brightness, pauses, and voice quality. |
| `arousal.js` | Turns the voice measures into voice arousal, from 0 to 100. |
| `arousal-model.js` | The numbers `arousal.js` uses. Made by `train_arousal.py`; do not edit by hand. |
| `wait.js` | The "Please wait while we analyze and score your data" message. Learns how fast each device is. |
| `about.js` | The introduction to every test: what it measures, who made it, what it is for, and sources. |
| `review.js` | Staff section for playing recordings, correcting words, and saving files. |

### `tests/`: the Tests tab

| File | Purpose |
|---|---|
| `index.html` | Participant ID form and list of tests. |
| `about.html` | About the tests: every introduction on one page. |
| `tests.js` | Checks the ID, and the access code if used, and opens the chosen test. |
| `records.html` | Session records page for the study team. |
| `records.js` | Lists, compares, downloads, and deletes session records, and describes practice patterns. |

### `animal-naming/`: Animal Naming Test

| File | Purpose |
|---|---|
| `index.html` | Instructions, microphone check, countdown, recording, and save screens. Staff section for scoring an existing recording. |
| `recorder.js` | Records for 60 seconds, or opens a recording made earlier, then saves a WAV file and shows the score. |
| `scorer.js` | Applies the scoring rules to the words. Gives the same score as `Animals_11_28_22.py` for the same transcript. |

### `animal-naming/scoring/`: scoring, do not change the rules without Dr. Anderson's approval

| File | Purpose |
|---|---|
| `Animals_11_28_22.py` | Full script: transcribes a recording and writes the Animals Score. |
| `Animals_11_28_24.py` | Shorter later script. Does not produce a final score. |
| `animals_Sorted.csv` | Animal names, longest first. |
| `SizeAdjectives.csv` | Size words ignored when counting, such as "giant". |
| `BirdList2.csv` | Bird species, to spot "bird" plus a species. |
| `SnakeList2.csv` | Snake species, to spot "snake" plus a species. |
| `Doglist.csv` | Dog breeds, to spot "dog" plus a breed. |
| `HorseList.csv` | Horse breeds, to spot "horse" plus a breed. |
| `FishList.csv` | Fish species, to spot "fish" plus a species. |
| `silence.wav` | One second of silence used by the 2022 script. |
| `README.md` | Scoring notes and known gaps. |

CSV word lists cannot hold comments without changing scoring, so they are described here instead.

### `digit-span/`: Digit Span Test

| File | Purpose |
|---|---|
| `index.html` | Instructions, sound check, listening, keypad, and result screens. |
| `digit-span.js` | Speaks the digits, runs the trials, scores them, and saves the results. |
| `prototype/DigitSequence_01_25_24.py` | Python prototype. The website follows the same rules. |

Digit Span uses the standard stopping rule: a direction ends when both tries at one length are wrong. Forward and reverse stop and are scored separately.

### `word-list/`: Rey Auditory Verbal Learning Test

The folder, web address, and stored test name are still "Word List", so links work and old and new scores match.

| File | Purpose |
|---|---|
| `index.html` | Screens for both parts. |
| `word-list.js` | Chooses the word version, speaks the lists, records recall, runs part 2, and saves scores. |
| `words.js` | Both versions of the words, and the scoring rules. |

Version 1 uses the original Rey lists. Version 2 uses the [Geffen alternate lists](https://pmc.ncbi.nlm.nih.gov/articles/PMC5488610/). Odd visits get version 1 and even visits get version 2, unless staff choose. Part 2 always uses the version from part 1.

The 15 new words in each version's yes or no part were chosen for this site. They are not the published recognition form, so published norms for that part do not apply.

### `verbal-fluency/`: FAS

| File | Purpose |
|---|---|
| `index.html` | Instructions, recording, and result screens. |
| `fas.js` | Runs 60 seconds for each letter and saves scores. |
| `scorer.js` | Scoring rules for repeats, word endings, names, and numbers. |

### `voice-sample/`: Voice Sample

| File | Purpose |
|---|---|
| `index.html` | Instructions, recording, and result screens. |
| `voice-sample.js` | Records 60 seconds of speech, and shows voice measures, emotion in the words, and the optional estimate of emotion in the voice. |

### `voice-sample/word-emotion/`: how emotion in the words was checked

The website does not use these files. It uses the model in `word-models/` and the rules in `assets/word-emotion.js`.

| File | Purpose |
|---|---|
| `README.md` | Method, training text, accuracy, and limits. |
| `word_data.py` | Step 1. Collects public texts and sorts them into training, development, and test. |
| `train_words.py` | Step 2. Trains the model. |
| `export_words.py` | Step 3. Packages it for the website. |
| `compare_words.py` | Step 4. Compares the old and new models and applies the published rule. |
| `final_words.json` | Results of step 4. |
| `YOUTUBE_PLAN.md` | A test of adding YouTube text rated good or bad: the plan, written first, then the results. |
| `get_youtube.py` | YouTube test, step 1. Collects rated comments, spoken passages, and movie reviews. |
| `train_words_youtube.py` | YouTube test, step 2. Trains the model again with one of them added. |
| `compare_youtube.py` | YouTube test, step 3. Compares the new models with the present one and applies the rule. |
| `youtube_final.json` | Results of the YouTube test. Neither new model is used. |

### `voice-sample/word-models/words-v2/`: the words model

These files cannot hold comments, so they are described here.

| File | Purpose |
|---|---|
| `config.json` | The seven emotions, and settings the browser library needs. |
| `tokenizer.json`, `tokenizer_config.json` | How words are split into pieces the model knows. |
| `onnx/model_quantized.onnx` | The steps only. |
| `onnx/model_quantized.onnx_data`, `..._data_1` | The model's numbers, 125 MB, in two files because GitHub allows 100 MB each. |

### `voice-sample/arousal-model/`: how voice arousal was made and checked

The website does not use these files.

| File | Purpose |
|---|---|
| `README.md` | Data, method, results, limits, and steps to repeat it. |
| `extract_features.mjs` | Step 1. Measures every public recording with the website's own code. |
| `train_arousal.py` | Step 2. Fits the model, checks it on new speakers, and writes `assets/arousal-model.js`. |
| `check_long_speech.mjs` | Step 3. Checks longer speech. |
| `check_other_speech.py` | Step 4. Tests the finished model on three data sets it never heard. |
| `read_wav.mjs` | Opens WAV files for steps 1, 3, and 4. |
| `results.json` | Accuracy figures written by steps 2 and 3. |
| `other_speech.json` | Accuracy figures written by step 4. |

### `voice-sample/affect-models/`: the emotion models

Computers average both parts. Phones and tablets use only the first. These files cannot hold comments, so they are described here.

| File | Purpose |
|---|---|
| `whisper-v2/onnx/model_quantized.onnx` | **Used by the website.** First part, 65 MB: fine-tuned from OpenAI's Whisper, then retrained with natural speech. |
| `wavlm-v2/onnx/model_quantized.onnx` | **Used by the website.** Second part, from the 3loi team's WavLM model. The steps only. |
| `wavlm-v2/onnx/model_quantized.onnx_data`, `..._data_1` | The second part's numbers, 140 MB, in two files because GitHub allows 100 MB each. |
| `whisper-v1/`, `wavlm-v1/` | The first version, used until December 31, 2026. Kept for comparison, and to go back to. The v2 models did not pass our published rule; the lab chose to use them anyway. See section 5.8 of `docs/AFFECT_PAPER.md`. |
| `config.json` in each folder | Names of the six emotions, in order, and how many data files to load. |
| `preprocessor_config.json` in each folder | Sound settings: 16,000 samples a second, no volume change. |

### `voice-sample/affect-training/`: how the emotion models were made and checked

The website does not use these files.

| File | Purpose |
|---|---|
| `README.md` | Data, method, results, limits, licenses, and steps to repeat it. |
| `training_clips.csv` | Names and emotions of the public clips used for training. No audio. |
| `affect_data.py` | Shared pieces: reading audio and working out accuracy. |
| `train_affect.py` | Step 1. Fine-tunes Whisper. |
| `train_second.py` | Step 2. Trains the second part. |
| `experiments/` | 33 working scripts that show how the models were chosen. Not needed to use the models. Its own [README](voice-sample/affect-training/experiments/README.md) names each one. |
| `export_affect.py` | Step 3. Packages both parts for the website. |
| `test_affect.py` | Step 4. Tests the packaged models on new recordings. |
| `predict_clips.py` | Paper, step 1. Saves what each model says about every test clip. |
| `test_predictions.csv` | What step 1 saved: clip names and numbers for 6,358 public clips. No audio. |
| `paper_analyses.py` | Paper, step 2. Works out every new figure and draws the charts. |
| `paper_results.json` | Figures written by step 2. |
| `clip_lengths.py` | Paper, step 3. Measures how long every training and test clip was. |
| `clip_lengths.json` | Lengths written by step 3. |
| `paper_example.py` | Paper, step 4. Draws one sentence as a sound wave and as the spectrogram the model is given. |
| `IMPROVEMENT_PLAN.md` | Plan for retraining both emotion models, written before training, then the choices and results. |
| `get_natural_speech.py` | Retraining, step 1. Collects natural and improvised speech. |
| `get_final_tests.py` | Retraining, step 2. Collects the final test recordings. |
| `retrain_affect.py` | Retraining, step 3. Trains the first part with natural speech added. |
| `blend_affect.py` | Retraining, step 4. Tries mixtures of the old and new first part. |
| `list_clips.py` | Retraining, before step 5. Lists the clips that step 5 measures. |
| `second_features.py` | Retraining, step 5. Measures clips with WavLM. |
| `choose_second.py` | Retraining, step 6. Trains the second part and compares settings. |
| `export_v2.py` | Retraining, step 7. Packages both parts. |
| `final_voice.py` | Retraining, step 8. Scores the final tests once and applies the published rule. |
| `final_voice.json` | Results of step 8. The retrained models did not pass. The lab chose to use them anyway. |
| `check_natural_speech.py` | Tests the website's 8-second pieces on people speaking freely. The plan is at the top, written before scoring. One check added afterward is marked. |
| `natural_speech.json` | Results of that test. Totals only, no video names. |
| `results.json` | Accuracy figures from step 4, for the new models and the one they replaced. |
| `DATASETS.md` | Other emotion recordings that could improve the models: what each offers, its terms, and how to get it. |

### `spoken-tasks/`: six spoken tests on one page

The web address picks the test, for example `spoken-tasks/?task=reading`.

| File | Purpose |
|---|---|
| `index.html` | Instructions, microphone check, recording, and result screens. |
| `tasks.js` | Wording, items, sources, and stored details for each test. |
| `scoring.js` | Rules that turn words into scores. |
| `spoken-task.js` | Runs the test, checks the story delay, and saves scores. |

The story was written for this site. Published norms do not apply to it.

### `stroop/`: Stroop

One word every 3 seconds. The person says each ink color aloud while one recording runs. The timing and three kinds of word follow [Holmlund and others, 2023](https://doi.org/10.3390/brainsci13030442). It replaced "Color and Word" on December 30, 2026; the two scores cannot be compared.

| File | Purpose |
|---|---|
| `index.html` | Instructions, practice, test, and result screens. |
| `stroop.js` | Word order, timing, recording, and showing the score. |
| `scoring.js` | Finds when each answer began and which color it was, then scores them. |

### `attention/`: Go/No-Go and 2-Back

| File | Purpose |
|---|---|
| `index.html` | Instructions, practice, letters, and result screens. |
| `attention.js` | Rules, letter timing, response times, and scoring for both tests. |

### `reaction-time/`: Reaction Time

Follows the [Deary-Liewald task](https://doi.org/10.3758/s13428-010-0024-1): one square, then a choice of four. It measures processing speed.

| File | Purpose |
|---|---|
| `index.html` | Instructions, practice, squares, and result screens. |
| `reaction-time.js` | Both parts: timing, keys or taps, and scoring. |

### `questionnaires/`: 29 forms on one page

The web address picks the form, for example `questionnaires/?form=pcl-m`.

| File | Purpose |
|---|---|
| `index.html` | One page used by every form. |
| `questionnaire.js` | Builds the form, hides questions that do not apply, checks for missing answers, and saves the score. |
| `forms.js` | Questions, answers, scoring rules, and sources for PCL-5, PSS-10, PHQ-9, GAD-7, LEC-5, ERQ, HAM-A, and HAM-D. Also explains how a form is written. |
| `military-forms.js` | The same for the military and Creative Forces forms. |
| `addiction-forms.js` | The same for AUDIT-C, TAPS, CUDIT-R, BBGS, BAM, PEG, and UCLA-3. |

### `veterans/`: information about PTSD

| File | Purpose |
|---|---|
| `index.html` | Veterans and PTSD in plain words: symptoms, addiction and other related problems, arts therapy, a list of tests by problem, and where to get help. |

### `analyses/`, `materials/`, and `affect-paper/`: pages for research teams

| File | Purpose |
|---|---|
| `analyses/index.html` | How Dr. Anderson's lab can help with statistical analyses, and her research background with links to sources. No rates, on purpose. |
| `materials/index.html` | One page of links to the security checks, contributor guides, workshop plan, and study guides. |
| `affect-paper/index.html` | Web page of the research paper. Made by `docs/build_paper.py`; do not edit by hand. |

### `caps-5/`: CAPS-5 interview ratings

For trained interviewers, after giving the official interview. The interview questions are not included.

| File | Purpose |
|---|---|
| `index.html` | Interview details, all 30 ratings, and result screens. |
| `caps-5.js` | Builds the ratings, keeps a draft until finished, checks for missing answers, and saves the result. |
| `scoring.js` | Total, symptom groups, each diagnostic rule, and subtypes. |

### `storage/`: private score storage

| File | Purpose |
|---|---|
| `Code.gs` | Google Apps Script that puts scores in a private Google Sheet. Runs at Google, not on this website. |

### `server/`: optional encrypted study server

Not used yet. It would replace the Google Sheet, on a computer UCLA approves. Setup and limits: [`server/README.md`](server/README.md).

| File | Purpose |
|---|---|
| `README.md` | How to try it, install it, and back it up. |
| `app.py` | Receives scores and recordings, encrypts them, and gives staff a sign-in page. |
| `test_app.py` | 22 checks of the server, including attempts to misuse it. |
| `requirements.txt` | The Python packages it needs. |
| `templates/` | The staff pages: `base.html` (shared frame), `sign-in.html`, `records.html`, `participants.html`, `activity.html`. |
| `static/staff.css` | How the staff pages look. |

### `checks/`: automated checks

These take every test in a real browser and compare the scores with the right answers. Except for `live.mjs`, they cannot reach the study's Google Sheet. The website does not use them, except `index.html`.

| File | Purpose |
|---|---|
| `README.md` | How to run the checks. |
| `run-all.mjs` | Runs every check in Chromium, Firefox, and WebKit, the engine inside Safari. |
| `tools.mjs` | Shared tools: serves the site with storage off, opens browsers, imitates a microphone. |
| `pages.mjs` | Every link opens its test and fits the screen. |
| `about.mjs` | Every test has an introduction. |
| `animals.mjs` | Animals Score and subscales. |
| `forms.mjs` | Every questionnaire's score. |
| `stroop.mjs`, `caps-5.mjs`, `spoken.mjs`, `reaction-time.mjs` | The other tests, from start to score. |
| `files.mjs` | Scoring a recording made earlier, and the practice pattern. |
| `server.mjs` | The website and the study server together. |
| `security.mjs` | Common security and privacy mistakes. Not an outside review. |
| `storage.mjs`, `fake-google.mjs` | Sending scores, using an imitation of Google. |
| `speech.mjs` | The real speech model on one recording. |
| `words.mjs` | The real "emotion in the words" model on made-up sentences. |
| `blocked.mjs` | A blocked outside download is reported instead of waiting forever. |
| `timing.mjs` | How long each spoken test takes to score. Stroop is timed by `stroop.mjs`. |
| `live.mjs` | Takes every test on the public website as TEST01, to confirm that scores reach the Google Sheet. **Saves rows.** |
| `index.html`, `self-check.js` | A page that checks the browser it is opened in, for phones and Safari. |
| `serve-local.py` | Runs that page on one computer with storage off, for real Safari. |
| `package.json` | Names the one tool the checks need, Playwright. |

### `docs/`: guides

| File | Purpose |
|---|---|
| `ARCHITECTURE.md` | Full report: how ACT is built, where each part lives, and how the voice models were trained and tested, with datasets and results. |
| `AFFECT_PAPER.md` | Research paper on the emotion and voice arousal models: data, training, results, and limits. Draft. |
| `papers/` | One full paper for each speech model, and the code that builds them. See the table below. |
| `build_paper.py` | Makes the web page `affect-paper/index.html` from that text. |
| `figures/` | The paper's figures. Three charts are drawn by `paper_analyses.py`, and `affect-features.png` by `paper_example.py`. |
| `USER_GUIDE.md` | How to give tests and check scores, with a staff training checklist. |
| `WORKSHOP.md` | Draft webinar, hands-on workshop, and conference abstract. Nothing is scheduled. |
| `STORAGE_SETUP.md` | Steps to connect the private Google Sheet. |
| `DATA_DICTIONARY.md` | Meaning of every stored column. |
| `PRIVACY_SECURITY.md` | Where information goes, protections, known limits, and approvals needed. |
| `PROPOSAL_CHECKLIST.md` | Each part of the proposal, and whether it is done. |
| `MILITARY_MEASURES.md` | Which assessments Creative Forces programs use, what was added, how each is scored, and what was left out. |
| `workflow-map.png` | Picture of the workflow map at the top of this file. |
| `workflow-map.mjs` | Draws that picture from the map in this file. |
| `DIAGRAMS.md` | Page showing the five pictures below, with the code each was read from. |
| `diagrams.mjs` | Draws those five pictures. |
| `diagrams/1-where-files-come-from.png` | Every file the website loads, and who supplies it. |
| `diagrams/2-start-to-final-score.png` | Each step and file from opening the website to the score. |
| `diagrams/3-voice-sample-detail.png` | Which model does what in the Voice Sample. |
| `diagrams/4-where-data-goes.png` | Where answers, scores, transcripts, and recordings are kept or sent. |
| `diagrams/5-how-your-models-got-here.png` | From public data, through training, to the website. |
| `TEST_IDEAS.md` | Tests to consider adding. |
| `VALIDATION_PLAN.md` | Draft study plan to check ACT against human scorers and in-person tests. |
| `validation_sample_size.py` | Calculates the sample-size figures in the plan. The website does not use it. |
| `requests/CAPS5_REQUEST.md` | The CAPS-5 request, and the VA's answer: free for non-commercial use by qualified professionals. |
| `requests/HEALTHMEASURES_REQUEST.md` | Draft email asking to use PROMIS-29 in ACT, and HealthMeasures in Open AIMS. Not sent. |
| `requests/LICENSE_REQUEST.md` | Draft email asking UCLA to confirm who owns ACT and to approve its license. Not sent. |
| `requests/WORD_LIST_LICENSE_REQUESTS.md` | Rights check for the Rey list, sent to WPS and waiting for an answer. Also optional Hopkins and CVLT requests, not sent. |

### `docs/papers/`: the research papers

| File | What it is for |
|---|---|
| [`WHISPER_VOICE_EMOTION.md`](docs/papers/WHISPER_VOICE_EMOTION.md) | Paper: emotion in the voice, Whisper part (all devices). Draft. |
| [`WAVLM_VOICE_EMOTION.md`](docs/papers/WAVLM_VOICE_EMOTION.md) | Paper: emotion in the voice, WavLM part (computers only). Draft. |
| [`VOICE_AROUSAL.md`](docs/papers/VOICE_AROUSAL.md) | Paper: arousal in the voice. Draft. |
| [`EMOTION_IN_WORDS.md`](docs/papers/EMOTION_IN_WORDS.md) | Paper: emotion in the words. Draft. |
| [`YOUTUBE_RATINGS.md`](docs/papers/YOUTUBE_RATINGS.md) | Companion to the words paper: training on YouTube text rated good or bad, which did not help. Draft. |
| `build_papers.py` | Builds the five papers and `reproduce/PATHS.md`. Edit the text files below, not the papers. |
| `text_voice.py`, `text_arousal.py`, `text_words.py`, `text_youtube.py` | The text of each paper |
| `text_methods.py` | Each paper's model type, step-by-step training routine, and Python libraries |
| `shared.py` | Text used in several papers: data sets, software, references, folders, and commands |
| `paper_numbers.py`, `paper_numbers.json` | Works out the extra results from saved answers, and those results. Totals only; no clip names. |
| `youtube_numbers.py`, `youtube_numbers.json` | Counts for the YouTube paper, and those counts. Totals only. |
| `paper_figures.py`, `figures/` | Draws the figures, and the 27 pictures |

### `reproduce/`: get or retrain the exact models

Separate from the website. Start with [`reproduce/README.md`](reproduce/README.md).

| File | What it is for |
|---|---|
| [`PATHS.md`](reproduce/PATHS.md) | Every working folder (`pwd`), command, data folder, and model location |
| `get_models.py` | Downloads the exact models and checks each one |
| `get_data.py`, `retrain.sh` | Download the data and repeat the training |
| `verify.py` | Compares your data and models with the originals |
| `settings.json`, `requirements.txt` | Fixed versions, counts, and fingerprints |
| `dev_clips.csv`, `tested_videos.sha256` | Clips used for choices, and coded names of videos kept out of training |

## How automatic scoring works

1. The browser downloads an open speech model, OpenAI's Whisper, from Hugging Face, and the library that runs it from jsDelivr. This is about 250 MB on computers and 80 MB on phones and tablets, normally once per browser. The Voice Sample downloads about 125 MB more from this website to find emotion in the words.
2. `transcriber.js` cuts the recording at pauses and turns it into words. The audio does not leave the browser.
3. The test's own scorer counts the words. Animal Naming uses the word lists in `animal-naming/scoring/`.
4. The score, transcript, and words counted are added to the session record. Corrected transcripts are marked "Edited", and the automatic words are kept beside them.

The original Animal Naming Python script sends audio to Google and combines several transcripts, so its score for a recording can differ from the website's. Transcripts can contain mistakes, and background noise can produce words nobody said. Check them against the recording before using scores as research data.

## Adding a test

1. Make a folder with an `index.html` and a script. Copy `verbal-fluency/` for a voice test or `digit-span/` for a keypad test. A simple spoken test only needs a new entry in `spoken-tasks/tasks.js`. A questionnaire only needs a new entry in `questionnaires/forms.js`, `military-forms.js`, or `addiction-forms.js`.
2. Call `ACT.requireParticipant("your-key")` at the start and `ACT.addRecord(...)` at the end.
3. Add the test to `TEST_PAGES` in `tests/tests.js`, a list item in `tests/index.html`, and a link in "All tests" in the main `index.html`.
4. Add an introduction to `assets/about.js`: what the test measures, who made it, and what it is for.
5. Add the new files to the tables above, and new columns to `docs/DATA_DICTIONARY.md`.

To try it locally, run `python3 -m http.server` in this folder and open `http://localhost:8000/tests/`.

## Help and support

- **Giving tests:** the [user guide](docs/USER_GUIDE.md), with common problems and a staff checklist.
- **Problems and ideas:** the [issues page](https://github.com/ArianaAnderson/act-toolbox/issues/new/choose). It is public, so never include participant information.
- **Changing the code:** [`CONTRIBUTING.md`](CONTRIBUTING.md). **What changed:** [`CHANGELOG.md`](CHANGELOG.md).
- **Teaching others:** [`docs/WORKSHOP.md`](docs/WORKSHOP.md).

## Website

The public website is designed for GitHub Pages and is served directly from the repository's `main` branch.

## Data and security

Browser storage is not a secure research database. It is not encrypted, and anyone using the same browser can open the session records page. Use study-assigned codes only, never names. See `docs/PRIVACY_SECURITY.md` for the full list of limits and the approvals needed before collecting participant data.

Do not commit participant information, recordings, credentials, API keys, or unpublished research data to this repository.

## License

**ACT is not open source.** Interim terms are in [`LICENSE.md`](LICENSE.md), until UCLA confirms ownership and approves a final license.

- **Commercial or grant-funded use** needs a signed agreement, including payment to the lab, before it starts.
- **Unfunded academic, teaching, and nonprofit use** is free with written permission.

A draft request to UCLA is in [`docs/requests/LICENSE_REQUEST.md`](docs/requests/LICENSE_REQUEST.md). It has not been sent.

## Statistical analyses

Dr. Anderson's lab can help plan, run, and report analyses for studies that use ACT. See the [Statistical analyses page](https://arianaanderson.github.io/act-toolbox/analyses/).
