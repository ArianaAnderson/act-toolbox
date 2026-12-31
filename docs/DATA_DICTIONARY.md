# Data dictionary

Meaning of each column in the Google Sheet and in the CSV and JSON downloads. Schema version 2.0. Each test fills only its own columns.

## Every record

| Column | Meaning |
|---|---|
| `received` | When storage last received the record (Google Sheet or study server, UTC) |
| `record_id` | Permanent random ID for the session |
| `schema_version` | Version of this dictionary |
| `participant` | Study-assigned code, never a name |
| `visit` | Visit number, for follow-up |
| `test` | Test name. The Rey Auditory Verbal Learning Test is stored as "Word List", its first name here, so old and new rows match |
| `started` | Start time (UTC, ISO 8601) |
| `ended` | End time, for tests in `spoken-tasks/` (UTC, ISO 8601) |
| `status` | Complete, Interrupted (the page was hidden during Go/No-Go, 2-Back, or Reaction Time, so do not use the score), Stopped early, Waiting for part 2, or Part 2 not done |
| `seconds` | Length of the session. For Animal Naming, FAS, Voice Sample, and tests in `spoken-tasks/`, recorded time |
| `score` | Main score, described for each test below |
| `score_source` | Automatic, or Edited if staff changed the words or what counts |
| `file` | Name of the recording. Several are separated by semicolons |

## Tests with recordings

| Column | Meaning |
|---|---|
| `transcript` | Words used for the score, after any correction |
| `automatic_transcript` | Words from the speech model, never changed |
| `speech_model` | Speech model used |

### Voice measures

For tests with several recordings, each value is the average across them. Descriptive only; there are no clinical cutoffs.

| Column | Meaning |
|---|---|
| `voice_pitch_hz` | Median pitch |
| `voice_pitch_sd_semitones` | How much the pitch varies |
| `voice_pitch_change_pct` | Average pitch change between moments 10 milliseconds apart. Related to jitter, but not the same measure |
| `voice_loudness_db` | Average loudness relative to the loudest possible digital level. Depends on the microphone and distance |
| `voice_loudness_sd_db` | How much the loudness varies |
| `voice_loudness_change_db` | Average loudness change between neighboring moments. Related to shimmer, but not the same measure |
| `voice_hnr_db` | Harmonics-to-noise ratio. Lower can mean a rougher or breathier voice, or a noisy room |
| `voice_brightness_db` | Loudness of high sounds (1000 to 5000 Hz) minus low sounds (50 to 1000 Hz). Closer to 0 often means a louder or more strained voice |
| `voice_speech_pct` | Share of the recording with speech |
| `voice_pauses` | Number of pauses |
| `voice_longest_pause_s` | Longest pause, in seconds |
| `voice_first_response_s` | Time before the first speech, in seconds |
| `voice_arousal` | Voice Sample and Reading Aloud only. How activated the voice sounds, 0 to 100. Exploratory; **not a stress, anxiety, or PTSD score**. The room and microphone change the level, so do not compare between people, sites, or devices. Method and accuracy: [`arousal-model/README.md`](../voice-sample/arousal-model/README.md) |

## Animal Naming

| Column | Meaning |
|---|---|
| `score` | Animals Score. Rules: [`animal-naming/scoring/README.md`](../animal-naming/scoring/README.md) |
| `automatic_score` | Score before any correction |
| `animals_counted` | Animals that earned a point |
| `overlaps_removed` | Repeats and overlaps that did not |
| `recording_source` | `file` if staff scored a recording made earlier. Blank for a live test |
| `recorded_date` | For a file: the date it was recorded, if staff entered it. `started` is when it was scored |
| `original_seconds` | For a file: its full length. Only the first 60 seconds are scored |

Subscales. None of them change the Animals Score. The `overlap_` columns and the set-loss and repeat counts follow `Animals_11_28_22.py`. The counts by kind were added for the website.

| Column | Meaning |
|---|---|
| `animals_dogs`, `animals_birds`, `animals_horses`, `animals_snakes`, `animals_fish` | Points from each kind, by the lists in `animal-naming/scoring/`. An animal missing from a list counts as other |
| `animals_other` | Points from every other animal. The six counts add up to the score |
| `animals_one_kind` | The kind, such as dogs, if every point came from it. Otherwise No |
| `overlap_dogs`, `overlap_birds`, `overlap_horses`, `overlap_snakes`, `overlap_fish` | 1 if they said both the word and one of its kinds, such as dog and beagle |
| `animals_said` | Animals said, counting repeats |
| `animal_repeats` | Animals said again |
| `plural_overlaps` | Animals said in both singular and plural. The Python script also counts some irregular plurals, such as mice, when the singular was not said; the website does not |
| `animal_set_loss` | Repeats plus singular and plural pairs |
| `other_words`, `other_word_repeats`, `other_words_said` | Words that are not animals: how many, how many repeated, and which |
| `total_set_loss` | `animal_set_loss` plus `other_words` |
| `total_repeats` | `animal_repeats` plus `other_word_repeats` |

## Digit Span

| Column | Meaning |
|---|---|
| `score` | Number sets answered correctly |
| `trials_given` | Number sets presented |
| `score_forward`, `score_reverse` | Sets answered correctly in each direction |
| `stopping_rule` | Rule used to end the test. Blank in records from before December 30, 2026, which stopped after two errors in total. Do not compare those scores directly with later ones |
| `longest_forward`, `longest_reverse` | Longest set answered correctly in each direction |
| `trials` | Every trial: direction, numbers, answer, how it was given, and 1 if correct |

## FAS

| Column | Meaning |
|---|---|
| `score` | Total different words across F, A, and S |
| `fas_f`, `fas_a`, `fas_s` | Words counted for each letter |
| `repeats` | Repeated words |
| `words_counted` | Words that earned a point |

## Rey Auditory Verbal Learning Test (stored as "Word List")

`a1` to `a5` are the five learning rounds, `b1` is the second list, `a6` is recall after the second list, and `a7` is recall after the delay.

| Column | Meaning |
|---|---|
| `word_list_version` | Words used: 1 is the original Rey lists, 2 is the Geffen alternate lists. Blank in older records, which all used version 1 |
| `score` | Total of rounds 1 to 5, out of 75 |
| `recall_a1` to `recall_a7`, `recall_b1` | Words recalled, out of 15 |
| `repeats_...` | Repeated correct words |
| `intrusions_...` | Words said that were not on that list. Saying one twice counts twice |
| `learning` | Total of rounds 1 to 5, minus five times round 1 |
| `lost_after_list_b` | Round 5 minus recall after the second list |
| `retention_pct` | Delayed recall as a percent of round 5 |
| `part_1_ended` | When part 1 ended |
| `delay_minutes` | True length of the delay |
| `delayed_transcript`, `delayed_automatic_transcript`, `delayed_file` | Part 2 words and recording |
| `recognition_hits` | First-list words correctly answered yes, out of 15 |
| `recognition_false_alarms` | Other words wrongly answered yes, out of 30 |
| `recognition_false_alarms_list_b` | Those from the second list, out of 15 |
| `recognition_answers` | Every word and answer |

## Voice Sample

| Column | Meaning |
|---|---|
| `words_per_minute` | Speaking rate |
| `words_happiness_pct`, `words_sadness_pct`, `words_anger_pct`, `words_fear_pct`, `words_disgust_pct`, `words_surprise_pct`, `words_neutral_pct` | Emotion in **what was said**, from the transcript. They add to 100. Blank if there were fewer than five words or it failed. Exploratory. Method and accuracy: [`word-emotion/README.md`](../voice-sample/word-emotion/README.md) |
| `words_emotion_model` | Language model used for those columns. `word-models/words-v2` from December 31, 2026; before that, a public model whose name includes `go_emotions`. **Do not compare percentages between the two** |
| `affect_estimate` | Emotion in **how it sounded**: percentages for each. Filled only if staff press the button. Exploratory; **not a measure of PTSD or mood**. Method and accuracy: [`affect-training/README.md`](../voice-sample/affect-training/README.md) |
| `affect_model` | Models used. Computers average two, and phones use one, so compare only rows with the same value. Names ending in `v2` are the retrained models, used from December 31, 2026; `v1` is the version before. Rows from before December 30, 2026 name an older public model |

## Spoken tasks

`score_max` is the highest possible score, where there is one. A test with several recordings has no score until all of them have been turned into words.

| Test | `score` |
|---|---|
| Hearing Check | Words repeated, out of 8 |
| Story Recall; Story Recall, later | Ideas recalled, out of 25 |
| Oral Trail Making | Seconds for part B. **Lower is better** |
| Color and Word (before December 30, 2026) | Ink colors named correctly in 45 seconds. Replaced by Stroop, below |
| Action Fluency | Different words in 60 seconds |
| Reading Aloud | Percent of the passage matched |
| Talk About Art | Words said. A description, not a grade; no norms |

| Column | Meaning |
|---|---|
| `ideas_recalled` | Story ideas that earned a point |
| `delay_minutes`, `first_record_id` | Story Recall, later: time since the first part ended, and that part's `record_id` |
| `retention_pct` | Later recall as a percent of the first. Blank if the first score was 0 or missing |
| `trails_a_seconds`, `trails_b_seconds` | Time until the button was pressed. Limits: 100 and 300 seconds |
| `trails_a_correct`, `trails_b_correct` | Items said in the right order, out of 25 |
| `trails_a_errors`, `trails_b_errors` | Items that were wrong or skipped |
| `trails_b_minus_a` | Part B seconds minus part A seconds |
| `stroop_words`, `stroop_colors`, `stroop_ink` | Old Color and Word test only: correct answers in each 45-second part |
| `stroop_words_errors`, `stroop_colors_errors`, `stroop_ink_errors` | Wrong or skipped items. A mistake the person corrects also counts here |
| `stroop_ink_minus_colors` | Ink minus colors. Further below 0 means more trouble ignoring the word |
| `repeats`, `words_counted` | Action Fluency: repeated words, and words that earned a point |
| `reading_seconds`, `words_per_minute` | Reading Aloud: time until the button was pressed, and matched words per minute |
| `speaking_seconds`, `words_per_minute` | Talk About Art: recording length, and words per minute |

## Stroop

`score` is the percent of 64 test words whose ink color was said correctly. Not comparable with the older Color and Word test, or with paper norms.

Times run from the word appearing to the start of the voice. They include small delays from the screen and microphone, which differ by device. Differences between kinds of word are more trustworthy than the times themselves. In checks with a known delay, times were off by up to about 0.1 seconds, and by a different amount in each browser and session. The difference was right to within 0.01 seconds. Any sound counts as the start of an answer, so "um" before a color makes that answer look faster.

| Column | Meaning |
|---|---|
| `stroop_answer` | `spoken`. Blank in rows from the morning of December 30, 2026, when answers were given with keys: 60 words, 3 colors, no animal words. Do not combine the two |
| `stroop_match_correct`, `stroop_neutral_correct`, `stroop_differ_correct` | Right answers when the word matched the ink (24 words), was an animal (16), or named another color (24) |
| `stroop_match_ms`, `stroop_neutral_ms`, `stroop_differ_ms` | Median time to answer, right answers only, in milliseconds |
| `stroop_effect_ms` | `differ` minus `match`. Higher means more trouble ignoring the word |
| `stroop_interference_ms` | `differ` minus `neutral`. The slowing caused by a clashing word |
| `stroop_facilitation_ms` | `neutral` minus `match`. The help from a matching word |
| `stroop_read_word` | Times the person read a clashing word instead of naming its ink |
| `no_answer`, `too_fast` | Words with no answer, and answers under 200 milliseconds, which are left out of the times |
| `trials` | Every word, its ink, the answer, and the time |
| `automatic_transcript` | Exactly what the speech model wrote. A number in brackets is a word that was heard again on its own |

Only the pitch, loudness, and harmonics voice measures are stored, because the pace of the words decides the pauses.

## Go/No-Go and 2-Back

| Column | Meaning |
|---|---|
| `score` | Percent of letters answered correctly |
| `hits`, `misses` | Letters that needed a press: pressed, or not |
| `false_alarms`, `correct_rejections` | Letters that needed no press: pressed, or not |
| `d_prime` | How well the two kinds of letters were told apart. 0 is chance. Half a letter is added to each count so perfect scores can be calculated |
| `response_ms`, `response_sd_ms` | Average and spread of correct response times, in milliseconds |
| `too_fast` | Presses under 100 milliseconds. Left out of the response times |
| `trials` | Every letter, `+` if it needed a press or `-` if not, then the response time if pressed |

## Reaction Time

`score` is the average time in part 2, the choice of four squares, in milliseconds. **Lower is better.** It is the same number as `choice_ms`. Times include delays from the screen and keyboard, which differ by device, so published norms do not apply.

Each column comes twice: `simple_` for part 1, one square, and `choice_` for part 2.

| Column | Meaning |
|---|---|
| `simple_ms`, `choice_ms` | Average time of right answers, in milliseconds |
| `simple_sd_ms`, `choice_sd_ms` | How much those times vary |
| `simple_correct`, `choice_correct` | Right answers, out of 20 and 40 |
| `simple_errors`, `choice_errors` | Wrong square. Always 0 in part 1 |
| `simple_no_answer`, `choice_no_answer` | No answer within 5 seconds |
| `simple_too_fast`, `choice_too_fast` | Answers under 100 milliseconds. Left out of the times |
| `simple_early`, `choice_early` | Presses before the cross appeared |
| `simple_trials`, `choice_trials` | Every trial, such as `3>3:412`: the square with the cross, the square pressed, and the time. `none` means no answer |

## Questionnaires and ratings

| Column | Meaning |
|---|---|
| `score`, `score_max` | Total, and the highest possible total |
| `rater` | Rater or interviewer ID (HAM-A, HAM-D, CAPS-5) |
| `item_answers` | Every item and its value, numbered as on the printed form. "not asked" means an earlier answer made it unnecessary |
| `cluster_b` to `cluster_e` | PCL-5 and CAPS-5: intrusion, avoidance, mood and thinking, arousal |
| `symptom_pattern_met` | PCL-5 (DSM-5) and PCL-M (DSM-IV): enough items rated Moderately or higher in every group. Not a diagnosis |
| `severity_range` | PHQ-9 and GAD-7: published range for the total. Not a diagnosis |
| `self_harm_item` | PHQ-9 item 9, 0 to 3. Any value above 0 needs the study's safety plan |
| `difficulty_item` | PHQ-9 item 10, 0 to 3. Not in the score. Blank if skipped |
| `events_happened`, `events_witnessed`, `events_learned`, `events_job`, `events_not_sure` | LEC-5: kinds of events with each answer, out of 17. LEC-5 has no `score` |
| `at_or_above_31` | PCL-5: total of 31 or more |
| `psychic_anxiety`, `somatic_anxiety` | HAM-A subtotals |
| `suicide_item` | HAM-D item 3, where any value above 0 needs the study's safety plan. Mississippi Scale item 10, where any value above 1 does |
| `reappraisal_mean`, `suppression_mean` | ERQ: averages from 1 to 7, for changing how one thinks about a situation, and for hiding feelings. There is no total. Higher means used more, not better or worse |

The PSS-10 adds no columns of its own. Its `score` runs from 0 to 40, with items 4, 5, 7, and 8 reversed. `item_answers` holds the answers as chosen, before reversing.

### Military and Creative Forces forms

Sources and cut points are in [`MILITARY_MEASURES.md`](MILITARY_MEASURES.md).

| Column | Meaning |
|---|---|
| `score` | PCL-M 17 to 85. Mississippi Scale 35 to 175. PC-PTSD-5 0 to 5. CES 0 to 41, weighted. DRRI-2 Warfare Exposure 9 to 54. MIDS 0 to 72, part 2 only. NSI 0 to 88. SWLS 5 to 35. Blank for session ratings and the Creative Forces survey |
| `reliving`, `avoidance_numbing`, `arousal` | PCL-M groups |
| `wish_dead_item`, `cannot_go_on_item` | Mississippi Scale items 8 and 15. Any value above 1 needs the study's safety plan |
| `trauma_reported`, `at_or_above_4` | PC-PTSD-5: a traumatic event was reported; score of 4 or more |
| `exposure_range` | CES: light to heavy |
| `acted`, `failed_to_act`, `witnessed` | MIDS part 1: exposure plus how bothered, 0 to 8 each |
| `moral_event_reported`, `at_or_above_27` | MIDS: any part 1 answer above 0; part 2 score of 27 or more |
| `event_frequency`, `years_since_event`, `months_since_event` | MIDS: about the worst event. Blank if none |
| `somatic_sensory`, `affective`, `cognitive` | NSI groups, out of 44, 28, and 16 |
| `satisfaction_range` | SWLS published range |
| `pain`, `stress`, `anxiety`, `fatigue`, `worries`, `physical_tension`, `sadness`, `anger` | Session ratings, 0 to 10. Lower is better |
| `ability_to_focus`, `well_being` | Session ratings, 0 to 10. Higher is better |
| `quality_of_life`, `health_satisfaction` | Creative Forces survey, 1 to 5 each |
| `activity_hours`, `took_part` | Creative Forces survey: answers about the last 30 days, in words |
| `arts_benefit_mean` | Creative Forces survey: average of the 13 arts items, 1 to 5. The survey's authors have not published scoring for this part |
| `sense_of_purpose`, `engaged_citizenship` | Creative Forces survey: Enriched Life Scale parts, 0 to 100 |
| `resilience_mean` | Creative Forces survey: Brief Resilience Scale, 1 to 5 |
| `social_support` | Creative Forces survey: 6 support items, 6 to 24 |

### Alcohol, drug, gambling, pain, and loneliness forms

Sources are at the top of `questionnaires/addiction-forms.js`. These are screens or progress measures, not diagnoses.

| Column | Meaning |
|---|---|
| `score` | AUDIT-C 0 to 12. CUDIT-R 0 to 32, with item 8 worth 0, 2, or 4. BBGS 0 to 3. PEG 0 to 10, the average of three answers. UCLA-3 3 to 9. Blank for TAPS and BAM, which have no total |
| `at_or_above_3`, `at_or_above_4`, `at_or_above_5` | AUDIT-C: [3 is the usual cut point for women, and 4 for men](https://www.health.mil/Reference-Center/Publications/2021/05/24/Management-of-Substance-Use-Disorders-Screening-and-Treatment-Pocket-Card). [The VA acts at 5](https://www.hepatitis.va.gov/alcohol/treatment/audit-c.asp). If every point came from item 1, drinking may be low risk. `at_or_above_4` is also used by the PC-PTSD-5 |
| `taps_tobacco`, `taps_marijuana`, `taps_stimulants`, `taps_heroin`, `taps_opioids`, `taps_sedatives`, `taps_adhd_medicine` | TAPS part 2, past 3 months, 0 to 3 each. 0 also means not asked because part 1 was "Never". [1 suggests problem use, 2 or more higher risk](https://nida.nih.gov/taps2) |
| `taps_alcohol`, `taps_other_drug` | The same, 0 to 4 and 0 to 1 |
| `cannabis_used` | CUDIT-R: any use in the past 6 months. If "no", nothing else is asked and the score is 0 |
| `at_or_above_8`, `at_or_above_12` | CUDIT-R: [possible risky use, possible disorder](https://www.phenxtoolkit.org/protocols/view/510310) |
| `gambling_screen_positive` | BBGS: any Yes |
| `bam_risk`, `bam_protective`, `bam_use` | BAM groups, out of 180, 180, and 90. Lower is better for risk and use, higher for protective. No cut points. [Answers in words are worth 0, 8, 15, 22, or 30](https://www.mentalhealth.va.gov/healthcare-providers/docs/VA_OMH_The_Brief_Addiction-Monitor_Instuctions_508.pdf) |
| `pain_average`, `pain_enjoyment`, `pain_activity` | PEG answers, 0 to 10 |
| `at_or_above_6` | UCLA-3: some researchers call 6 to 9 lonely |

In `item_answers`, TAPS items use the printed numbers, such as `2-1a`, and "Alcohol question" is 0 for the 5-drink wording and 1 for the 4-drink wording.

### CAPS-5 interview ratings

The page follows the past-month version.

| Column | Meaning |
|---|---|
| `status` | "Complete", or "No qualifying event". Without a qualifying event there is no score |
| `rater`, `interview_date`, `caps_version` | Interviewer ID, date, and "Past month" |
| `criterion_a` | Was there a qualifying event |
| `score` | Total severity, 0 to 80, from items 1 to 20 |
| `cluster_b` to `cluster_e` | Severity in each symptom group |
| `symptoms_b` to `symptoms_e`, `symptom_count` | Symptoms present in each group, and in total. Present means rated 2 or more and not judged unlikely to be related to the trauma |
| `symptom_pattern_met` | Enough symptoms in every group, B to E |
| `criterion_f`, `criterion_g` | Longer than 1 month; distress or impairment |
| `ptsd_criteria_met` | All of A to G met |
| `dissociative_subtype`, `delayed_onset` | "yes" only when all PTSD criteria are met |
| `dissociation_score` | Items 29 and 30, 0 to 8 |
| `onset_months`, `duration_months` | Months from the event to first symptoms, and how long they lasted |
| `global_validity`, `global_severity`, `global_improvement` | Interviewer's overall ratings. Validity of 4 means do not use the scores |

### PROMIS-29 and PANAS

| Column | Meaning |
|---|---|
| `physical_function_t`, `social_participation_t` | T scores. Higher is better |
| `anxiety_t`, `depression_t`, `fatigue_t`, `sleep_disturbance_t`, `pain_interference_t` | T scores. Higher is worse |
| `pain_intensity` | 0 to 10 |
| `positive_affect`, `negative_affect` | PANAS, 10 to 50 each |

## Links to outside standards

| Item | Standard |
|---|---|
| PHQ-9 `score` | [LOINC 44261-6](https://loinc.org/44261-6) |
| GAD-7 `score` | [LOINC 70274-6](https://loinc.org/70274-6) |
| `started`, `ended`, `received` | ISO 8601 dates and times, in UTC |
| The software itself | [CodeMeta](https://codemeta.github.io/) (`codemeta.json`) and [Citation File Format](https://citation-file-format.github.io/) (`CITATION.cff`) |

Other measures have not been matched to a standard code. Do not assume a code exists.
