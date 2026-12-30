# Animal Naming scoring files

Dr. Anderson's original scoring code and word lists. **Do not change the scoring rules without Dr. Anderson's approval.**

These started as copies of the original files. Explanatory comments were added, the default input file is now `sample_recording.m4a`, and the approved changes are listed below.

| File | Purpose |
|---|---|
| `Animals_11_28_22.py` | Full version. Transcribes a recording and writes the Animals Score, plurals, duplicates, and set-loss counts. |
| `Animals_11_28_24.py` | Shorter, later version. Transcribes and counts animals, but does not print a final score. |
| `animals_Sorted.csv` | Animal names, longest first. The order matters: "zebra finch" must be matched before "zebra". |
| `SizeAdjectives.csv` | Size words removed before counting, so "big dog" and "dog" are one animal. |
| `BirdList2.csv`, `SnakeList2.csv`, `Doglist.csv`, `HorseList.csv`, `FishList.csv` | Used to flag a category plus a member, such as "snake" and "cobra". |
| `silence.wav` | One second of silence, added around audio chunks by the 2022 script. |

## Changes to the word lists

- December 29, 2026: added "bird" and "birds" to `animals_Sorted.csv`, at Dr. Anderson's request. Scores from before this change did not count either word.
- December 29, 2026: added "poodle" to `Doglist.csv`.
- December 29, 2026: removed eight entries from `Doglist.csv` that are not domestic dogs: amazon river dolphin pink dolphin, spiny dogfish shark, dogfish shark, spiny dogfish, dog salmon, raccoon dog, bush dog, and african wild dog. All eight remain in `animals_Sorted.csv`, so they still count as animals. Saying "dog" plus one of them now scores 2.
- December 29, 2026: added dogfish, dogfish shark, spiny dogfish, spiny dogfish shark, and dog salmon to `FishList.csv`, and "pink dolphin" to `animals_Sorted.csv`.

## Change to the scoring script

December 29, 2026, approved by Dr. Anderson: the Animals Score in `Animals_11_28_22.py` now counts each animal once. Before, overlaps were reported but still earned points, so earlier scores may be higher. Rescore older recordings before comparing them with new ones. `Animals_11_28_24.py` does not produce a score and was not changed.

Some names in the word lists end with a stray space, such as "moth ". The overlap rules now ignore it, so "moth, moths" is one animal.

## How repeats are scored

| Said | Score before | Score now | Rule |
|---|---|---|---|
| "dog, cat, dog" | 2 | 2 | Exact repeats count once |
| "cat, cats" | 2 | 1 | Singular and plural are one animal |
| "poodle, standard poodle" | 2 | 1 | All kinds of poodle are one animal |
| "dog, German shepherd" | 2 | 1 | A category does not count if a member was named |
| "dog, beagle, boxer" | 3 | 2 | Different members still count separately |

The category rule covers dog, bird, horse, snake, and fish, using their word lists. The score file lists every word removed as an overlap.

## Known gaps

- `Animals_11_28_22.py` uses `DataFrame.append`, which was removed in pandas 2.0, so it needs an older pandas version.
- `Animals_11_28_22.py` also uses `pandas.value_counts`, which is not available in pandas 3.
- The scripts expect ffmpeg at `/usr/local/bin/ffmpeg`.
- Transcription sends audio to Google's speech service. Confirm IRB approval before using participant recordings.

The website does not run these scripts, because GitHub Pages cannot run Python. `../scorer.js` applies the same rules in the browser and reads the CSV files in this folder, so editing a list updates both. If a rule in `Animals_11_28_22.py` changes, change `../scorer.js` to match.
