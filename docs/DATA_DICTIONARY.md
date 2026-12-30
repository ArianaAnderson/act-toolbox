# Data dictionary

Meaning of each column in the Google Sheet and in the CSV and JSON downloads. Schema version 2.0. Each test fills only its own columns.

## Every record

| Column | Meaning |
|---|---|
| `received` | When storage last received the record (Google Sheet only, UTC) |
| `record_id` | Permanent random ID for the session |
| `schema_version` | Version of this dictionary |
| `participant` | Study-assigned code, never a name |
| `visit` | Visit number, for follow-up |
| `test` | Test name |
| `started` | Start time (UTC, ISO 8601) |
| `ended` | End time, for tests in `spoken-tasks/` (UTC, ISO 8601) |
| `status` | Complete, Interrupted (the page was hidden during Go/No-Go or 2-Back, so do not use the score), Stopped early, Waiting for part 2, or Part 2 not done |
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
| `voice_arousal` | Voice Sample and Reading Aloud only. How activated the voice sounds, 0 to 100. Exploratory; **not a stress, anxiety, or PTSD score**. Method and accuracy: [`arousal-model/README.md`](../voice-sample/arousal-model/README.md) |

## Animal Naming

| Column | Meaning |
|---|---|
| `score` | Animals Score. Rules: [`animal-naming/scoring/README.md`](../animal-naming/scoring/README.md) |
| `automatic_score` | Score before any correction |
| `animals_counted` | Animals that earned a point |
| `overlaps_removed` | Repeats and overlaps that did not |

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

## Word List (Rey Auditory Verbal Learning Test)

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
| `affect_estimate` | Percentages for each emotion. Exploratory; **not a measure of PTSD or mood**. Method and accuracy: [`affect-training/README.md`](../voice-sample/affect-training/README.md) |
| `affect_model` | Models used. Computers average two, and phones use one, so compare only rows with the same value. Rows from before December 30, 2026 name an older, less accurate model |

## Spoken tasks

`score_max` is the highest possible score, where there is one. A test with several recordings has no score until all of them have been turned into words.

| Test | `score` |
|---|---|
| Hearing Check | Words repeated, out of 8 |
| Story Recall; Story Recall, later | Ideas recalled, out of 25 |
| Oral Trail Making | Seconds for part B. **Lower is better** |
| Color and Word | Ink colors named correctly in 45 seconds |
| Action Fluency | Different words in 60 seconds |
| Reading Aloud | Percent of the passage matched |

| Column | Meaning |
|---|---|
| `ideas_recalled` | Story ideas that earned a point |
| `delay_minutes`, `first_record_id` | Story Recall, later: time since the first part ended, and that part's `record_id` |
| `retention_pct` | Later recall as a percent of the first. Blank if the first score was 0 or missing |
| `trails_a_seconds`, `trails_b_seconds` | Time until the button was pressed. Limits: 100 and 300 seconds |
| `trails_a_correct`, `trails_b_correct` | Items said in the right order, out of 25 |
| `trails_a_errors`, `trails_b_errors` | Items that were wrong or skipped |
| `trails_b_minus_a` | Part B seconds minus part A seconds |
| `stroop_words`, `stroop_colors`, `stroop_ink` | Correct answers in each 45-second part |
| `stroop_words_errors`, `stroop_colors_errors`, `stroop_ink_errors` | Wrong or skipped items. A mistake the person corrects also counts here |
| `stroop_ink_minus_colors` | Ink minus colors. Further below 0 means more trouble ignoring the word |
| `repeats`, `words_counted` | Action Fluency: repeated words, and words that earned a point |
| `reading_seconds`, `words_per_minute` | Reading Aloud: time until the button was pressed, and matched words per minute |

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

## Questionnaires and ratings

| Column | Meaning |
|---|---|
| `score`, `score_max` | Total, and the highest possible total |
| `rater` | Rater ID (HAM-A, HAM-D, CAPS-5) |
| `item_answers` | Every item and its value |
| `cluster_b` to `cluster_e` | PCL-5 and CAPS-5: intrusion, avoidance, mood and thinking, arousal |
| `symptom_pattern_met` | PCL-5 and CAPS-5: enough items rated 2 or more in every group. Not a diagnosis |
| `severity_range` | PHQ-9 and GAD-7: published range for the total. Not a diagnosis |
| `self_harm_item` | PHQ-9 item 9, 0 to 3. Any value above 0 needs the study's safety plan |
| `difficulty_item` | PHQ-9 item 10, 0 to 3. Not in the score. Blank if skipped |
| `events_happened`, `events_witnessed`, `events_learned`, `events_job`, `events_not_sure` | LEC-5: kinds of events with each answer, out of 17. LEC-5 has no `score` |
| `at_or_above_31` | PCL-5: total of 31 or more |
| `psychic_anxiety`, `somatic_anxiety` | HAM-A subtotals |
| `suicide_item` | HAM-D item 3. Any value above 0 needs the study's safety plan |

## Links to outside standards

| Item | Standard |
|---|---|
| PHQ-9 `score` | [LOINC 44261-6](https://loinc.org/44261-6) |
| GAD-7 `score` | [LOINC 70274-6](https://loinc.org/70274-6) |
| `started`, `ended`, `received` | ISO 8601 dates and times, in UTC |
| The software itself | [CodeMeta](https://codemeta.github.io/) (`codemeta.json`) and [Citation File Format](https://citation-file-format.github.io/) (`CITATION.cff`) |

Other measures have not been matched to a standard code. Do not assume a code exists.
