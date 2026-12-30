# User guide and staff training

## Before a session

1. Use a current version of Chrome, Edge, Safari, or Firefox. Chrome has been tested most.
2. Work in a quiet room. Turn up the volume.
3. Give the participant a study code. Never use a name, initials, or date of birth.
4. The first voice test downloads a speech model: about 250 MB on a computer, 80 MB on a phone. On slow internet, open one test early.

## Giving tests

1. Open the [Tests page](https://arianaanderson.github.io/act-toolbox/tests/). Enter the participant ID and visit number, and the access code if your study uses them. Use the correct visit number, because it chooses the Word List version.
2. Choose a test and follow the screen.
3. Keep the page open until it says scoring is done. This can take a few minutes.
4. Save the recordings. They are not kept after the page closes.

Suggested order. Choose only the tests your study needs; all of them together are too long for one sitting.

1. Hearing Check, Animal Naming, Digit Span
2. Word List part 1
3. During the 20-minute wait: Go/No-Go, 2-Back, and the questionnaires
4. Word List part 2
5. Story Recall
6. During the 20-minute wait: Oral Trail Making, Color and Word
7. Story Recall, later
8. FAS, Action Fluency, Voice Sample, Reading Aloud

Keep tests that use many words, such as FAS, out of both waits, because their words can mix with the list or the story.

| Test | Measures | Time |
|---|---|---|
| Animal Naming | Verbal fluency by category | 2 minutes |
| Digit Span | Attention, short-term and working memory | 5 minutes |
| Word List (Rey) | Learning and episodic memory | 10 minutes, then 5 after a wait |
| FAS | Verbal fluency by letter, executive function | 5 minutes |
| Hearing Check | Sound and microphone. Not a medical test | 1 minute |
| Story Recall | Memory for a story | 3 minutes, then 2 after a wait |
| Oral Trail Making | Task switching | 3 minutes |
| Color and Word | Ignoring a habit, by the Stroop method. Needs color vision | 4 minutes |
| Action Fluency | Naming actions, executive function | 2 minutes |
| Go/No-Go | Impulse control and attention | 4 minutes |
| 2-Back | Working memory | 4 minutes |
| Reading Aloud | Voice measures with the same words for everyone | 2 minutes |
| Voice Sample | Pitch, loudness, pauses, exploratory voice arousal and emotion estimates | 2 minutes |
| PCL-5 | PTSD symptoms, self-report | 5 to 10 minutes |
| PHQ-9 | Depression symptoms, self-report | 3 minutes |
| GAD-7 | Anxiety symptoms, self-report | 2 minutes |
| LEC-5 | Kinds of stressful events, self-report. No total score | 5 minutes |
| HAM-A, HAM-D | Anxiety and depression, trained rater | After the interview |
| CAPS-5 scores | Entry of ratings from the official interview | After the interview |

Times are estimates. Digit Span takes longer for people who remember long sets, because each direction continues until both tries at one length are wrong.

## Checking scores

Automatic transcripts contain mistakes, and noise can produce words nobody said. For every recording used as research data:

1. Open "For study staff" on the finished page and play the recording.
2. Correct the words, then choose **Update score**. For FAS, Word List, Story Recall, and Action Fluency, choose a word to count it or stop counting it.
3. The record is marked "Edited". The automatic words are kept beside it.

FAS: check names of people and places, small words such as "and", and numbers. Word List: check that the staff section is closed before the participant returns for part 2. The same applies to Story Recall.

Oral Trail Making: time runs until "I am finished" is pressed, so watch for a late press. Mistakes are not corrected during the test, unlike the usual version.

Color and Word: fast speech is hard to transcribe. Check every recording.

Action Fluency: the website cannot tell whether a word is an action. Stop counting any that are not.

Go/No-Go and 2-Back: do not use a score marked "Interrupted". Response times depend on the device, so use the same one at every visit.

## Safety

- PHQ-9 question 9 asks about thoughts of death or self-harm. If the answer is above 0, the participant sees a message, after pressing Finish, to tell the study team, with 988 and 911. **Nobody is alerted automatically.** Decide who checks every PHQ-9, how soon, and what they do, before giving it to anyone at home.
- LEC-5 asks about assault, combat, and death. Tell participants they can stop.
- HAM-D shows an alert when the suicide item is above 0. Follow the study's safety plan before the participant leaves.
- The PCL-5 has no suicide question, and nobody is alerted to a high score. Decide who reviews scores, and how soon.

## Reviewing data

[Session records](https://arianaanderson.github.io/act-toolbox/tests/records.html) lists the sessions in that browser, compares visits, and downloads CSV or JSON. After a shared computer is used, download the records, then delete them.

A higher score at a later visit can be practice rather than improvement. The Word List changes words between visits: version 1 on odd visits, version 2 on even visits. This reduces practice effects but does not remove them. Visit 3 repeats the words from visit 1.

To use another version, open "For study staff: word version" before part 1. If half the participants should start with version 2, staff must choose it for them. The two versions are [not guaranteed to be equally hard](https://pmc.ncbi.nlm.nih.gov/articles/PMC3574868/), so compare visits with care.

**Voice arousal** (Voice Sample and Reading Aloud) is a number from 0 to 100 for how activated a voice sounds. It is exploratory. Compare a person only with their own earlier visits, on the same device. Do not read it as stress, anxiety, or PTSD, and do not take a low number as a sign that someone is calm: the model missed more than half of acted fear.

**Emotion estimate** (Voice Sample) appears after staff press "Estimate emotion", and takes about a minute. It is exploratory. It was right about 7 or 8 times in 10 on acted speech, but only about 1 time in 3 on TV conversation, and it misses much fear. Close percentages mean the model is unsure. Do not use it to make decisions about a person. Phones use a simpler version, so compare visits only on the same kind of device. [Full results](../voice-sample/affect-training/README.md)

## Practice checklist for new staff

- [ ] Complete every test as `TRAINING1`
- [ ] Correct one transcript and confirm the record says "Edited"
- [ ] Finish both parts of the Word List and of Story Recall
- [ ] Start the Word List as visit 2 and confirm it shows version 2
- [ ] Complete one PHQ-9 with question 9 above 0 and read the message shown
- [ ] Enter one HAM-D with the suicide item above 0 and find the safety alert
- [ ] Download the records, then delete them

## Common problems

| Problem | What to do |
|---|---|
| Microphone is blocked | Allow the microphone in the browser's site settings, then reload |
| No spoken words | Check the volume and mute switch, or try another browser |
| Scoring fails | Check the internet connection. Save the recording first; the words can be typed in by hand |
| Part 2 of the Word List or Story Recall is missing | Use the same browser, participant ID, and visit number |
| ID and access code do not match | Check both in the Participants tab. Capital letters matter |
| "Waiting to send" | Check the internet and the approved ID list, then reopen the page |
