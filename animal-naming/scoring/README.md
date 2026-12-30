# Animal Naming scoring files

Dr. Anderson's original scoring code and word lists. **Do not change the scoring rules.**

These are copies of the original files. The only code edit is the default input file name in each script, now `sample_recording.m4a`. Explanatory comments were also added.

| File | Purpose |
|---|---|
| `Animals_11_28_22.py` | Full version. Transcribes a recording and writes the Animals Score, plurals, duplicates, and set-loss counts. |
| `Animals_11_28_24.py` | Shorter, later version. Transcribes and counts animals, but does not print a final score. |
| `animals_Sorted.csv` | Animal names, longest first. The order matters: "zebra finch" must be matched before "zebra". |
| `SizeAdjectives.csv` | Size words removed before counting, so "big dog" and "dog" are one animal. |
| `BirdList2.csv`, `SnakeList2.csv` | Used to flag a category plus a member, such as "snake" and "cobra". |
| `silence.wav` | One second of silence, added around audio chunks by the 2022 script. |

## Known gaps

- `Doglist.csv`, `HorseList.csv`, and `FishList.csv` are missing. `Animals_11_28_22.py` opens them when a participant says "dog", "horse", or "fish" (or their plurals), and stops with an error without them.
- `Animals_11_28_22.py` uses `DataFrame.append`, which was removed in pandas 2.0, so it needs an older pandas version.
- The scripts expect ffmpeg at `/usr/local/bin/ffmpeg`.
- Transcription sends audio to Google's speech service. Confirm IRB approval before using participant recordings.

The website does not run these scripts yet. GitHub Pages cannot run Python.
