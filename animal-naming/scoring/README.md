# Animal Naming scoring files

Dr. Anderson's original scoring code and word lists. **Do not change the scoring rules.**

These are copies of the original files, except for the word list change noted below. The only code edit is the default input file name in each script, now `sample_recording.m4a`. Explanatory comments were also added.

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

## How repeats are scored

| Said | Animals Score | Reported separately |
|---|---|---|
| "dog, cat, dog" | 2 | 1 duplicate |
| "cat, cats" | 2 | 1 plural overlap |
| "dog, German shepherd" | 2 | dog and breed overlap |

Only exact repeats are removed from the Animals Score.

## Known gaps

- `Animals_11_28_22.py` uses `DataFrame.append`, which was removed in pandas 2.0, so it needs an older pandas version.
- `Animals_11_28_22.py` also uses `pandas.value_counts`, which is not available in pandas 3.
- The scripts expect ffmpeg at `/usr/local/bin/ffmpeg`.
- Transcription sends audio to Google's speech service. Confirm IRB approval before using participant recordings.

The website does not run these scripts yet. GitHub Pages cannot run Python.
