# Validation plan

**Status:** draft for the investigator and IRB to review. The proposal sets no sample size or validation design, so the numbers here are recommendations.

**Question:** does ACT give scores that are accurate, repeatable, and comparable with in-person testing in adults with and without PTSD?

## Design in brief

One study answers all the questions. Enroll **150 adults** so that **128 finish**, allowing 15% to drop out.

| | Plan |
| --- | --- |
| Groups | 64 finishers with current PTSD by CAPS-5, and 64 without. Match the groups on age, sex, and education |
| Visit 1 | Consent, CAPS-5, questionnaires, then the first test session |
| Visit 2 | The second test session, 14 days later (10 to 21 allowed) |
| Order | Random: half start with ACT at home, half with an examiner in person. Stratify by PTSD group |
| Test versions | Two versions of each memory and fluency test, with version order also randomized |
| Repeat group | The half tested in person first, about 64 people, repeat ACT at home 14 days after visit 2. They get the version from visit 1 |

**Include:** age 18 or older, fluent in English, and able to use a device with a microphone.
**Exclude:** hearing or speech problems that prevent testing, dementia, recent moderate or severe brain injury, or being unable to consent. [Clinical lead to confirm]

## Main outcomes

There are two main questions, each with four scores: Animal Naming total, FAS total, Rey total for trials 1 to 5, and Digit Span total.

### 1. Does automatic scoring match people?

- Two trained people score every ACT recording separately. They do not see the automatic score, each other's score, or the PTSD group.
- Compare the automatic score, before any staff correction, with the average of the two human scores.
- **Statistic:** ICC(A,1), two-way, absolute agreement, single score, with its 95% interval.
- **Success:** the lower limit is above 0.90, which is [excellent agreement](https://pmc.ncbi.nlm.nih.gov/articles/PMC4913118/).
- Also report the average difference, Bland-Altman limits, word error rate, and agreement between the two people.

The average difference matters. One study of automatic phone scoring had an ICC of 0.89 for word recall but [counted 6.4 too few words on average](https://pmc.ncbi.nlm.nih.gov/articles/PMC10601928/).

### 2. Do home scores match in-person scores?

- **Statistic:** a mixed model for each score, with setting, visit, version, and group as fixed effects and participant as a random effect.
- **Success:** the 90% interval for home minus in-person is within 0.3 SD either way, using the in-person SD. [Clinical lead to confirm this margin]
- Also report ICC(A,1). A study of video testing with a live examiner found [an average of 0.74](https://pmc.ncbi.nlm.nih.gov/articles/PMC4410096/). ACT is self-run, so that result does not prove ACT works.

Apply Holm's correction to the four scores within each question.

## Other outcomes

| Question | Analysis |
| --- | --- |
| Are scores stable? | ICC(A,1), standard error of measurement, and smallest detectable change in the repeat group |
| Do people improve with practice? | Average change between the two ACT sessions in the repeat group |
| Does it measure the right skill? | Correlation with the matching in-person test, compared with unrelated tests |
| Do scores differ in PTSD? | Group difference adjusted for age, sex, and education. Then adjust for PHQ-9 and GAD-7 |
| Does the PCL-5 agree with the CAPS-5? | Area under the curve, and sensitivity and specificity at 31 to 33 |
| Does voice relate to mood? | Correlation of voice measures with HAM-A, HAM-D, and PCL-5. Exploratory |
| Is it fair? | Scoring error by accent, age, sex, race and ethnicity, device, browser, and noise |
| Can people use it? | Completion, technical failures, time taken, and staff corrections |

The newer tests, such as Story Recall, are exploratory. This study is too small to create norms. Those need a separate sample spread across age and education.

## Why 128 finishers

These figures come from `docs/validation_sample_size.py`. They are for one score at a time, before Holm's correction, which lowers power somewhat. The scoring check treats the human score as one scorer, not an average of two.

| Check | Assumption | Chance of success |
| --- | --- | --- |
| Automatic scoring | True ICC 0.95, average gap 0 | 98% |
| Automatic scoring | True ICC 0.95, average gap 0.1 SD | 80% |
| Automatic scoring | True ICC 0.95, average gap 0.2 SD | 2% |
| Home and in person | True difference 0, correlation 0.55 | 94% |
| PTSD difference | True difference 0.5 SD | 80% |
| PTSD difference | True difference 0.4 SD | 61% |

The study can detect moderate PTSD differences, not small ones. A small steady scoring gap would fail the first question, so do the pilot first.

## Pilot

Test 20 separate people before the main study. Use their recordings to fix scoring problems and to check the assumptions above. Do not include them in the main results.

## Analysis rules

- Register the plan before enrollment. Freeze the code and speech model version, and record both with every score.
- Use everyone with usable data. The mixed model handles missing visits if data are missing at random. Test that assumption in a sensitivity analysis.
- Count technical failures and report them by group. Do not drop them silently.
- Report the original automatic score and the staff-corrected score separately.
- Set rules for unusable recordings before seeing any scores.

## Before enrolling anyone

- [ ] IRB approval covers home recording, automatic scoring, and this design.
- [ ] UCLA approves where data are kept. **The current Gmail spreadsheet is for test data only.**
- [ ] A clinician is named to respond when PHQ-9 item 9 is above 0, with a written same-day procedure.
- [x] CAPS-5 received.
- [ ] Interviewers trained in the CAPS-5.
- [x] Second Rey version added. Staff must set the version by hand for people assigned to start with version 2.
- [ ] Word-list rights checked, for both versions.
- [ ] Second versions chosen for Animal Naming, FAS, and Digit Span.
- [ ] Tested on Safari, Firefox, iPhone, and Android.

## Timeline

| Months | Work |
| --- | --- |
| 1 to 3 | Approvals, storage, permissions, second versions, training |
| 4 | Pilot and fixes, then freeze the software |
| 5 to 14 | Enroll about 15 people a month and complete visits |
| 15 to 16 | Human scoring and data checks |
| 17 to 18 | Analysis and report |
