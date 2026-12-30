# Proposal checklist

What the proposal and abstract describe, and where it stands.

**Done** means built and tested by the developer. It does not mean clinically validated.

## Tests and measures

| Proposal | Status | Where |
|---|---|---|
| Animal Naming | Done | `animal-naming/` |
| Digit Span | Done, voice or keypad answers | `digit-span/` |
| FAS | Done | `verbal-fluency/` |
| Hopkins or Rey verbal learning | Done with the Rey, the main choice. A rights check is drafted. The Hopkins and CVLT are optional and need a license | `word-list/` |
| PCL-5 | Done | `questionnaires/` |
| HAM-A, HAM-D | Done, completed by a trained rater. The abstract calls them self-reports, but they are clinician ratings | `questionnaires/` |
| PHQ-9, GAD-7 | Done. Self-reports of depression and anxiety, added because HAM-A and HAM-D need a trained rater | `questionnaires/` |
| LEC-5 | Done. Trauma exposure, added to go with the PCL-5 | `questionnaires/` |
| Executive function and attention | Done. Oral Trail Making, Color and Word, Action Fluency, Go/No-Go, and 2-Back, added to go with FAS and Digit Span | `spoken-tasks/`, `attention/` |
| Episodic memory for a story | Done. Added to go with the Word List | `spoken-tasks/` |
| Hearing and equipment check | Done. Added; not a medical hearing test | `spoken-tasks/` |
| CAPS-5 | Partial. Score entry only; the interview must be requested from the National Center for PTSD | `questionnaires/` |
| Vocal pitch, tone, tension, stress | Partial. Pitch, loudness, pauses, and voice quality are measured. No validated measure of tension or stress | `assets/vocal.js` |
| Affect recognition trained on public data | Partial. Uses an existing public model, trained on acted speech. Reading Aloud gives the same words for every voice. The lab's own model is not retrained or included | `voice-sample/` |

## Platform

| Proposal | Status | Where |
|---|---|---|
| Speech to text and automatic scoring | Done, inside the browser | `assets/transcriber.js` and each scorer |
| Spoken instructions and items | Done | `assets/voice.js` |
| Replaceable speech models | Done, one setting | `assets/config.js` |
| Modular design | Done | One folder for each test or group of tests |
| Persistent identifiers and metadata standards | Partial. Permanent IDs, schema version, and data dictionary. Not mapped to an outside standard | `docs/DATA_DICTIONARY.md` |
| Longitudinal follow-up | Done | Visit numbers and visit comparison |
| Practice effects | Partial. Change is shown, not corrected. The Word List has one form only | `tests/records.html` |
| Central storage of scores and recordings | Scores: connected, in personal Gmail for now. Recordings: built, turned off | `storage/Code.gs`, `docs/STORAGE_SETUP.md` |
| Authentication and authorization | Partial. Staff access is through Google. Participants use codes, not logins | `docs/PRIVACY_SECURITY.md` |
| HIPAA-level privacy | Needs UCLA approval | `docs/PRIVACY_SECURITY.md` |
| Security testing | Partial. Developer checks only | `docs/PRIVACY_SECURITY.md` |
| Documentation, user guide, training | Done | `docs/` |

## Still needed for validation

- Compare automatic scores with trained human scorers on the same recordings
- Compare remote with in-person testing
- Measure transcription errors across accents, ages, devices, and noise
- Age and education norms for this version. Published norms may not apply to browser testing

## Drafts ready for review

Nothing here has been sent.

- `requests/CAPS5_REQUEST.md`: asks the VA for the CAPS-5 interview
- `requests/WORD_LIST_LICENSE_REQUESTS.md`: Rey rights check, and optional Hopkins and CVLT requests
- `VALIDATION_PLAN.md`: study design to test accuracy, with `validation_sample_size.py` for the sample size
