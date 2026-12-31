# Changelog

Changes that affect what participants see or how scores compare. For every change, see the [commit history](https://github.com/ArianaAnderson/act-toolbox/commits/main).

## December 31, 2026

**Added**
- Five pictures of where files come from, each step to a score, and where data goes, in `docs/DIAGRAMS.md`.
- A full paper for each of the four speech models, in `docs/papers/`. All are drafts.
- `reproduce/`, a separate codebase to download the exact models or retrain them, with every working folder and data location in `PATHS.md`.
- A companion paper on the YouTube test, `docs/papers/YOUTUBE_RATINGS.md`.
- A test of training the words model on YouTube text rated good or bad. It did not name emotions better, so the website model did not change.
- A release, `model-checkpoints-v2`, with the full-precision models.

**Changed**
- Every research paper now says what type of model was used, each step of its training, and the Python libraries and versions. No model or score changed.
- Corrected the record: permission to use PROMIS-29 has not been given yet. A request is drafted.
- Emotion in the words uses a new model, trained by ACT. Its average gain on three new sets of text was 13.6 points. On transcripts of natural speech the gain was small, and it names an emotion more often when there is none. **Do not compare percentages from before and after.** The `words_emotion_model` column shows which model was used

- Emotion in the voice uses retrained models, on computers and phones. On natural speech (CMU-MOSEI) they were right 33% of the time on computers, up from 23%, and 31% on phones, up from 21%. They are worse on acted speech. **They did not pass the rule published in advance, and the lab chose to use them anyway** ([why](docs/AFFECT_PAPER.md)). **Do not compare percentages from before and after.** The `affect_model` column shows which was used: names ending in `v2` are the retrained ones

**Fixed**
- In Firefox, a network that blocks the speech software no longer leaves the page waiting. It says so and offers another try

## December 30, 2026

**Added**
- Test of the voice emotion model on natural speech. The 8-second pieces are kept. Accuracy was low, about 1 in 4, and the Voice Sample page now says so. Scoring did not change
- More detail in the research paper: clip lengths, how sound becomes features, and every training setting
- Short summary of the limits on the Voice Sample results page
- Research paper on the emotion and voice arousal models
- Emotion in the words, for the Voice Sample. It runs by itself after transcription
- Interim terms of use: commercial and grant-funded use need an agreement
- Statistical analyses page and Project materials page
- Reaction Time results, both parts, on the Session records page
- Reaction Time, for processing speed
- ERQ, for how people manage emotions
- Scoring an Animal Naming recording made earlier
- Practice pattern on the Session records page
- Optional encrypted study server, not installed anywhere yet
- CAPS-5 interview ratings, military, Creative Forces, addiction, pain, and loneliness forms, PROMIS-29, PANAS, and PSS-10
- Veterans and PTSD page, and an introduction to every test
- Contributing guide, security contact, issue forms, and a workshop plan

**Changed**
- **Voice arousal: clearer warning.** Tests on other recordings showed that the room changes the level. Compare a person only with their own visits, in the same room, on the same device. The calculation did not change
- "Word List" is now shown as "Rey Auditory Verbal Learning Test". The words, scoring, and web address did not change. It is still stored as "Word List", so old and new rows match
- **Stroop replaced Color and Word**, and answers are spoken. Do not compare the two
- **Digit Span** now stops each direction separately. Do not compare with earlier scores
- **New emotion models.** Compare only rows with the same `affect_model`

## December 29, 2026

- Scores connected to the private Google Sheet
