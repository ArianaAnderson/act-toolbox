# Auditory Core Test (ACT)

The Auditory Core Test is a research software platform under development at the University of California, Los Angeles for remote assessment of cognition, psychiatric symptoms, and vocal affect.

## Project information

- **Principal Investigator:** Ariana Anderson
- **Institution:** University of California, Los Angeles (UCLA)
- **Research network:** National Neuropsychology Network (NNN)
- **Funding:** Brain & Behavior Research Foundation (BBRF), Grant #34030

## Current status

This repository contains the public ACT landing page and two working tests, Animal Naming and Digit Span. Animal Naming recordings are transcribed and scored inside the browser. Nothing is uploaded. Voice recordings stay in the browser until the participant saves the file. Participant IDs, transcripts, scores, and session details are kept in that browser's local storage until someone deletes them.

## How the files fit together

```text
index.html  (home page, "Tests" tab)
   |
tests/index.html  (participant ID, then choose a test)
   |-- animal-naming/index.html --> recorder.js     --> saves a WAV recording
   |                                   |-- transcriber.js   recording to words
   |                                   |-- scorer.js        words to Animals Score,
   |                                                        using the lists in scoring/
   |-- digit-span/index.html    --> digit-span.js   --> saves a CSV of every trial
   |-- tests/records.html       --> records.js      --> saves a CSV of all sessions

Shared by every page except the home page:
   assets/act.css      appearance
   assets/session.js   participant ID, session records, file names, CSV files

Original method, separate from the website, run by hand on a computer:
   WAV recording --> animal-naming/scoring/Animals_11_28_22.py --> score text file
```

## Every file and its purpose

### Main folder

| File | Purpose |
|---|---|
| `index.html` | ACT home page. Its styles are inside the file. |
| `README.md` | This guide. |
| `.gitignore` | Keeps voice recordings, transcripts, and score files out of GitHub. |
| `.nojekyll` | Tells GitHub Pages to publish the files exactly as they are. |

### `assets/`: shared by the tests

| File | Purpose |
|---|---|
| `act.css` | Colors, fonts, buttons, and layout for the test pages. |
| `session.js` | Remembers the participant ID, keeps session records, names files, and builds CSV files. |

### `tests/`: the Tests tab

| File | Purpose |
|---|---|
| `index.html` | Participant ID form and list of tests. |
| `tests.js` | Checks the ID and opens the chosen test. |
| `records.html` | Session records page for the study team. |
| `records.js` | Lists, downloads, and deletes session records. |

### `animal-naming/`: Animal Naming Test

| File | Purpose |
|---|---|
| `index.html` | Instructions, microphone check, countdown, recording, and save screens. |
| `recorder.js` | Records for 60 seconds, saves the audio as a WAV file, and shows the score. |
| `transcriber.js` | Turns the recording into words inside the browser, with the Whisper speech model. |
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

### `digit-span/`: Digit Span Test

| File | Purpose |
|---|---|
| `index.html` | Instructions, sound check, listening, keypad, and result screens. |
| `digit-span.js` | Speaks the digits, runs the trials, scores them, and saves the results. |
| `prototype/DigitSequence_01_25_24.py` | Original Python prototype. The website follows its rules. |

CSV word lists cannot hold comments without changing scoring, so they are described here instead.

## How automatic scoring works

1. The browser downloads an open speech model, OpenAI's Whisper, from Hugging Face, and the library that runs it from jsDelivr. This is about 250 MB on computers and 80 MB on phones and tablets, normally once per browser.
2. `transcriber.js` cuts the recording at pauses and turns it into words. The audio does not leave the browser.
3. `scorer.js` counts the animals with the word lists in `animal-naming/scoring/`.
4. The score, transcript, and animals counted are added to the session record. Corrected transcripts are marked "Edited", and the automatic score is kept beside them.

The original Python script sends audio to Google and combines several transcripts, so its score for a recording can differ from the website's. Transcripts can contain mistakes, and background noise can produce words nobody said. Check them against the recording before using scores as research data.

## Adding a test

1. Make a folder with an `index.html` and a script. Copy `digit-span/` as a starting point.
2. Call `ACT.requireParticipant("your-folder")` at the start and `ACT.addRecord(...)` at the end.
3. Add the folder name to `TEST_FOLDERS` in `tests/tests.js`, and a list item in `tests/index.html`.
4. Add the new files to the tables above.

To try it locally, run `python3 -m http.server` in this folder and open `http://localhost:8000/tests/`.

## Planned assessment areas

- PTSD and related symptom measures
- Verbal fluency
- Working and episodic memory
- Executive function and attention
- Voice-based measures of affect

## Website

The public website is designed for GitHub Pages and is served directly from the repository's `main` branch.

## Data and security

Browser storage is not a secure research database. It is not encrypted, and anyone using the same browser can open the session records page. Use study-assigned codes only, never names. Central storage needs an approved server.

Do not commit participant information, recordings, credentials, API keys, or unpublished research data to this repository. A future scoring service should be deployed separately in an institutionally approved environment.

## License

A software license has not yet been selected. Institutional ownership and licensing requirements should be confirmed before adding one.
