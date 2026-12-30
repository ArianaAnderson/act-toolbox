# Proposal checklist

What the proposal and abstract describe, and where it stands.

**Done** means built and tested by the developer. It does not mean clinically validated.

## Tests and measures

| Proposal | Status | Where |
|---|---|---|
| Animal Naming | Done | `animal-naming/` |
| Digit Span | Done, voice or keypad answers | `digit-span/` |
| FAS | Done | `verbal-fluency/` |
| Hopkins or Rey verbal learning | Done with the Rey, the main choice, in two versions for repeat visits. A rights check was sent to WPS and is not answered yet. The Hopkins and CVLT are optional and need a license | `word-list/` |
| PCL-5 | Done | `questionnaires/` |
| HAM-A, HAM-D | Done, completed by a trained rater. The abstract calls them self-reports, but they are clinician ratings | `questionnaires/` |
| PHQ-9, GAD-7 | Done. Self-reports of depression and anxiety, added because HAM-A and HAM-D need a trained rater | `questionnaires/` |
| LEC-5 | Done. Trauma exposure, added to go with the PCL-5 | `questionnaires/` |
| Executive function and attention | Done. Oral Trail Making, Stroop, Action Fluency, Go/No-Go, and 2-Back, added to go with FAS and Digit Span | `spoken-tasks/`, `stroop/`, `attention/` |
| Episodic memory for a story | Done. Added to go with the Word List | `spoken-tasks/` |
| Hearing and equipment check | Done. Added; not a medical hearing test | `spoken-tasks/` |
| CAPS-5 | Done for ratings and scoring, which match the official form. The interview is free for this use and has been received. It is given from the official form, not on this website. Interviewers still need training | `caps-5/` |
| Stress | Done with the PSS-10. The authors ask each study to send a free permission request | `questionnaires/` |
| Military and Creative Forces measures | Done. Added: PC-PTSD-5, PCL-M, Mississippi Scale, MIDS, CES, DRRI-2 Warfare Exposure, NSI, SWLS, PROMIS-29, PANAS, session ratings, and the Creative Forces survey | `questionnaires/`, `docs/MILITARY_MEASURES.md` |
| Addiction, pain, and loneliness | Done. Added: AUDIT-C, TAPS, CUDIT-R, BBGS, BAM, PEG, and UCLA-3, because these problems often come with PTSD | `questionnaires/addiction-forms.js` |
| Information for veterans | Done. Added | `veterans/` |
| Vocal pitch, tone, tension, stress | Partial. Pitch, loudness, brightness, pauses, and voice quality are measured. Voice arousal is an exploratory stand-in for tension. It is not a validated stress measure, and misses much acted fear | `assets/vocal.js`, `assets/arousal.js` |
| Affect recognition trained on public data | Partial. The voice arousal model was trained for this project on CREMA-D, a public set of acted speech, and checked on new speakers. The emotion estimate was trained for this project on CREMA-D and MELD, starting from open speech models, and tested on speakers it had never heard. It is weak on natural conversation. Neither is tested in PTSD. The lab's own model is not retrained or included | `voice-sample/arousal-model/`, `voice-sample/affect-training/` |

## Platform

| Proposal | Status | Where |
|---|---|---|
| Speech to text and automatic scoring | Done, inside the browser | `assets/transcriber.js` and each scorer |
| Spoken instructions and items | Done | `assets/voice.js` |
| Replaceable speech models | Done, one setting | `assets/config.js` |
| Modular design | Done | One folder for each test or group of tests |
| Persistent identifiers and metadata standards | Partial. Permanent IDs, schema version, data dictionary, CodeMeta and citation files, and LOINC codes for PHQ-9 and GAD-7. Other measures are not matched, and there is no DOI yet | `docs/DATA_DICTIONARY.md`, `codemeta.json`, `CITATION.cff` |
| Longitudinal follow-up | Done | Visit numbers and visit comparison |
| Practice effects | Partial. Change is shown, not corrected. The Word List has two versions, by visit. Story Recall and FAS have one | `tests/records.html`, `word-list/words.js` |
| Central storage of scores and recordings | Scores: connected, in personal Gmail for now. Recordings: built, turned off | `storage/Code.gs`, `docs/STORAGE_SETUP.md` |
| Authentication and authorization | Partial. Staff access is through Google. Participants use study IDs. Personal access codes work on the live storage script, but are off until the study team lists its participants | `docs/PRIVACY_SECURITY.md`, `docs/STORAGE_SETUP.md` |
| HIPAA-level privacy | Needs UCLA approval | `docs/PRIVACY_SECURITY.md` |
| Security testing | Partial. Developer checks only | `docs/PRIVACY_SECURITY.md` |
| Documentation, user guide, training | Done | `docs/` |
| Open-source release | Partial. The code is public, but has no license yet, so others have no clear right to reuse it. Needs a decision by Dr. Anderson and UCLA | `README.md` |

## Still needed for validation

- Compare automatic scores with trained human scorers on the same recordings
- Compare remote with in-person testing
- Measure transcription errors across accents, ages, devices, and noise
- Age and education norms for this version. Published norms may not apply to browser testing

## Drafts ready for review

Nothing here has been sent.

- `requests/CAPS5_REQUEST.md`: the CAPS-5 request and the VA's answer
- `requests/WORD_LIST_LICENSE_REQUESTS.md`: Rey rights check, and optional Hopkins and CVLT requests
- `VALIDATION_PLAN.md`: study design to test accuracy, with `validation_sample_size.py` for the sample size
