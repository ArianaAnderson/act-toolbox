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
| `status` | Complete, Stopped early, Waiting for part 2, or Part 2 not done |
| `seconds` | Length of the session. For Animal Naming, FAS and Voice Sample, recorded time |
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
| `voice_speech_pct` | Share of the recording with speech |
| `voice_pauses` | Number of pauses |
| `voice_longest_pause_s` | Longest pause, in seconds |
| `voice_first_response_s` | Time before the first speech, in seconds |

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
| `affect_estimate` | Percentages for each emotion, from an experimental model |
| `affect_model` | Model used |

## Questionnaires and ratings

| Column | Meaning |
|---|---|
| `score`, `score_max` | Total, and the highest possible total |
| `rater` | Rater ID (HAM-A, HAM-D, CAPS-5) |
| `item_answers` | Every item and its value |
| `cluster_b` to `cluster_e` | PCL-5 and CAPS-5: intrusion, avoidance, mood and thinking, arousal |
| `symptom_pattern_met` | PCL-5 and CAPS-5: enough items rated 2 or more in every group. Not a diagnosis |
| `at_or_above_31` | PCL-5: total of 31 or more |
| `psychic_anxiety`, `somatic_anxiety` | HAM-A subtotals |
| `suicide_item` | HAM-D item 3. Any value above 0 needs the study's safety plan |
