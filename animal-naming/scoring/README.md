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
- December 29, 2026: removed "mountain" and "mountains" from `animals_Sorted.csv`, and "mountain" from `BirdList2.csv`. "Mountain lion" and similar names still count.
- December 29, 2026: added 18 names to `FishList.csv`: salmon, atlantic salmon, sockeye salmon, coho salmon, king salmon, pink salmon, anchovy, barracuda, eel, haddock, koi, perch, pike, piranha, pufferfish, seahorse, sole, and stingray. Saying "fish" plus one of them now scores 1.
- December 29, 2026, at Dr. Anderson's request: everyday words no longer count as animals. 70 entries were removed from `animals_Sorted.csv`, singular and plural:
  - Common words: list, does, human, female, infant, queen, yellow, spot, paint, permit, beta, miniature, banker, emerald, indigo.
  - Names and places: tom, billy, tiffany, madre, bombay, caspian, danube, groningen, hokkaido, karabakh, northeastern, suffolk.
  - Nationalities: albanian, belgian, breton, canadian, egyptian, icelandic, kazakh, latvian, mongolian.
  - Full names still count, such as "billy goat", "paint horse", and "belgian horse". So does "doe", but not "does".
  - Kept because they are often said as animals: jaguar, mustang, ray, sole, swift, drill, pointer, lab, oscar, morgan, persian, siamese, and newfoundland.
- December 29, 2026: Dr. Anderson confirmed that starfish and jellyfish are not fish. "Fish, jellyfish" scores 2.
- December 30, 2026: added "collie", "husky", and "dachshund" to `Doglist.csv`, at Dr. Anderson's request. "Dog" and one of these now count as one animal, not two. The website also began showing subscales, which do not change the Animals Score.

## Changes to the scoring script

December 29, 2026, approved by Dr. Anderson: the Animals Score in `Animals_11_28_22.py` now counts each animal once. Before, overlaps were reported but still earned points, so earlier scores may be higher. Rescore older recordings before comparing them with new ones. `Animals_11_28_24.py` does not produce a score and was not changed.

December 29, 2026, at Dr. Anderson's request, in `Animals_11_28_22.py` and `../scorer.js`:

- Only whole words match. "Crowded" no longer counts as "crow", and "stallion" no longer loses "tall".
- Names that need their size word are found before size words are removed, so "great dane" scores 1. "Giant panda, panda" still scores 1.
- Names that differ only in spaces are one animal, so "blue jay, bluejays" scores 1.
- Regular plurals missing from the list, such as "hippopotami", now count.
- "Bighorn sheep, sheep" now scores 2, like "tree frog, frog". Before, "big" was removed from inside "bighorn".

These changes can raise or lower a score. Rescore older transcripts before comparing them with new ones.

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

- Real animals that are also everyday words or names, such as "bug", "drill", "pointer", and "robin", count whenever they are said.
- Names with accented letters, such as "löwchen", do not match.
- `Animals_11_28_22.py` uses `DataFrame.append`, which was removed in pandas 2.0, so it needs an older pandas version.
- `Animals_11_28_22.py` also uses `pandas.value_counts`, which is not available in pandas 3.
- The scripts expect ffmpeg at `/usr/local/bin/ffmpeg`.
- Transcription sends audio to Google's speech service. Confirm IRB approval before using participant recordings.

The website does not run these scripts, because GitHub Pages cannot run Python. `../scorer.js` applies the same rules in the browser and reads the CSV files in this folder, so editing a list updates both. If a rule in `Animals_11_28_22.py` changes, change `../scorer.js` to match.
