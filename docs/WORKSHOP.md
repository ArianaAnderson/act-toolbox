# Webinar and workshop plan

Draft material for showing ACT to research and clinical groups. **Nothing is scheduled.** Edit before use.

Use `TEST01` or a made-up ID, and made-up answers, in every demonstration. Never show a participant's data.

## Webinar: 45 minutes

**For:** neuropsychology and PTSD researchers who have not used ACT.

| Minutes | Topic | Show |
|---|---|---|
| 0 to 5 | Why test remotely: travel, cost, and scoring by hand | Slides |
| 5 to 10 | What ACT includes | [Tests page](https://arianaanderson.github.io/act-toolbox/tests/) |
| 10 to 20 | Animal Naming, live, with its score | [Animal Naming](https://arianaanderson.github.io/act-toolbox/tests/?next=animal-naming) |
| 20 to 25 | Correcting the words and updating the score | The staff section on the last page |
| 25 to 30 | Comparing two visits, and practice | [Session records](https://arianaanderson.github.io/act-toolbox/tests/records.html) |
| 30 to 35 | Privacy, and what is not validated | [Privacy notes](PRIVACY_SECURITY.md) |
| 35 to 45 | Questions | |

**Say clearly:** ACT is a research prototype. Automatic scores have not been compared with trained human scorers, and published norms may not apply.

## Workshop: 2 hours, hands-on

**For:** study coordinators and research assistants. Each person needs a computer with Chrome or Edge, headphones, and a microphone. With many people in one room, stagger the spoken tests.

| Minutes | Activity |
|---|---|
| 0 to 15 | Introduction, and downloading the speech model |
| 15 to 45 | Exercise 1: take tests as a participant |
| 45 to 75 | Exercise 2: check and correct a score |
| 75 to 85 | Break |
| 85 to 100 | Exercise 3: compare visits and download data |
| 100 to 110 | Exercise 4: safety |
| 110 to 120 | Questions and feedback |

### Exercise 1: take tests

1. Open the Tests page. Enter `TRAINING1`, visit 1.
2. Take Animal Naming, Go/No-Go, and PSS-10.
3. Say one animal twice on purpose, and one word that is not an animal.

### Exercise 2: check a score

1. Open "For study staff" on the last page of Animal Naming, and play the recording.
2. Were the repeat and the wrong word left out of the score?
3. Correct one word and choose **Update score**. Find the word "Edited" in Session records.

### Exercise 3: compare visits

1. Take Go/No-Go again as `TRAINING1`, visit 2.
2. Open Session records and read the Practice pattern column.
3. Discuss: does a better score mean the person improved?
4. Download the CSV and find three columns in the [data dictionary](DATA_DICTIONARY.md). Then delete the records.

### Exercise 4: safety

1. Take the PHQ-9 with a made-up answer above 0 on question 9. Read the message.
2. Discuss: nobody is alerted automatically. In your study, who checks, how soon, and what do they do?

Afterward, staff finish the [practice checklist](USER_GUIDE.md#practice-checklist-for-new-staff). For CAPS-5, HAM-A, and HAM-D, this workshop does not replace interviewer training.

### Feedback questions

1. What was hardest to do without help?
2. Would you trust the score without checking the recording? Why?
3. What would stop your group from using ACT?

Post suggestions, with no participant information, on the [issues page](https://github.com/ArianaAnderson/act-toolbox/issues/new/choose).

## Draft conference abstract

For Dr. Anderson to edit. Authors and approvals are not settled. It reports no participant results, because there are none yet.

> **The Auditory Core Test: a browser-based toolbox for remote assessment of cognition and affect in PTSD**
>
> **Background:** Post-traumatic stress disorder (PTSD) can affect memory, attention, executive function, and emotion regulation. Many verbal tests are given in person and scored by hand, which adds cost and limits who can take part.
>
> **Methods:** We developed the Auditory Core Test (ACT), a web application that gives and scores tests in the participant's browser. Speech is transcribed on the participant's device and scored with published or stated rules. ACT includes verbal fluency, digit span, word-list and story memory, attention, and reaction-time tests, together with PTSD, mood, stress, and military questionnaires, and ratings for clinician interviews. Voice measures and exploratory affect models trained on public recordings are also included.
>
> **Results:** The prototype has 46 tests. Automated checks of scoring cover every test in three browser engines, mostly with a stand-in for speech recognition. On an independent public set of acted speech, the affect model reached 72% balanced accuracy for four emotions (chance 25%). Accuracy on television conversation was much lower, at 35% for six emotions (chance 17%).
>
> **Conclusions:** Remote, automatically scored assessment is technically feasible. Agreement with trained scorers, agreement with in-person testing, and use in people with PTSD remain to be tested.
>
> **Funding:** Brain & Behavior Research Foundation, Grant #34030.
