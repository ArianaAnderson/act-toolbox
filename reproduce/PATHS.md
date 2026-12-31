# Where every model, data set, and training folder is

Made by `docs/papers/build_papers.py` from the lists in `docs/papers/shared.py`. Edit those, not this file. `pwd` is the folder a command was run from.

# Emotion in the voice, Whisper part

Paper: [WHISPER_VOICE_EMOTION.md](../docs/papers/WHISPER_VOICE_EMOTION.md)

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect natural speech | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_natural_speech.py /home/user/workspace/v2 /home/user/workspace/v2/tested.txt` | `v2/clips.csv, v2/audio/` |
| Collect final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_final_tests.py /home/user/workspace/v2` | `v2/final_tests.csv, v2/final_audio/` |
| Train the first version | `/home/user/workspace/affect` | `sh fin.sh (runs train_affect.py)` | `affect/final/affect.pt` |
| Retrain | `/home/user/workspace/act/voice-sample/affect-training` | `python3 retrain_affect.py /home/user/workspace/crema/wav /home/user/workspace/affect/meldtr/train /home/user/workspace/v2 /home/user/workspace/affect/testclips_path.csv /home/user/workspace/affect/final/affect.pt v1 --steps 3000` | `v2/v1.pt, v2/v1.log` |
| Compare blends with the first version | `/home/user/workspace/act/voice-sample/affect-training` | `python3 blend_affect.py /home/user/workspace/crema/wav /home/user/workspace/affect/meldtr/train /home/user/workspace/v2 /home/user/workspace/affect/testclips_path.csv /home/user/workspace/affect/final/affect.pt /home/user/workspace/v2/v1.pt 0 .5 .75 1` | `v2/blend.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/affect-training` | `python3 export_v2.py /home/user/workspace/v2/v1.pt /home/user/workspace/v2/second_b.pt /home/user/workspace/v2` | `act/voice-sample/affect-models/whisper-v2/` |
| Score the final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 final_voice.py /home/user/workspace/v2 /home/user/workspace/v2/checks.csv` | `act/voice-sample/affect-training/final_voice.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/crema/wav` | CREMA-D, 7,442 WAV files, 16,000 Hz | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) |
| `/home/user/workspace/crema/demo.csv` | CREMA-D actor age, sex, race, ethnicity | Same |
| `/home/user/workspace/affect/meldtr/train` | MELD training sound, 2,550 FLAC files | [Copy on Hugging Face](https://huggingface.co/datasets/ajyy/MELD_audio) |
| `/home/user/workspace/affect/meld` | MELD test sound, 2,610 files | [Copy on Hugging Face](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test) |
| `/home/user/workspace/affect/jl, /home/user/workspace/affect/esd, /home/user/workspace/affect/ravdess` | Acted speech for choices and tests | Links in Section 4.2 |
| `/home/user/workspace/affect/testclips_path.csv` | List of acted development and test clips | [`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv) |
| `/home/user/workspace/v2/audio` | CMU-MOSEI and EARS clips | Remade by `get_natural_speech.py` |
| `/home/user/workspace/v2/clips.csv` | List and labels of those 9,881 clips | Remade by `get_natural_speech.py`; not published, because it names real people's videos |
| `/home/user/workspace/v2/final_audio` | Emo-Emilia and VocalAffectBench | Remade by `get_final_tests.py` |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Retrained, full precision | `/home/user/workspace/v2/v1.pt` | [voice_first_part.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/voice_first_part.pt), 114 MB |
| First version, the starting point | `/home/user/workspace/affect/final/affect.pt` | [affect.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/affect.pt), 114 MB |
| As used on the website, 8-bit | `/home/user/workspace/act/voice-sample/affect-models/whisper-v2/` | [whisper-v2](https://github.com/ArianaAnderson/act-toolbox/tree/main/voice-sample/affect-models/whisper-v2), 65 MB |

# Emotion in the voice, WavLM part

Paper: [WAVLM_VOICE_EMOTION.md](../docs/papers/WAVLM_VOICE_EMOTION.md)

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect natural speech | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_natural_speech.py /home/user/workspace/v2 /home/user/workspace/v2/tested.txt` | `v2/clips.csv, v2/audio/` |
| Collect final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 get_final_tests.py /home/user/workspace/v2` | `v2/final_tests.csv, v2/final_audio/` |
| Fit the first version | `/home/user/workspace/affect` | `sh fin.sh (runs train_second.py)` | `affect/final/second.pt, affect/final/second_features.npy` |
| List the clips | `/home/user/workspace/act/voice-sample/affect-training` | `python3 list_clips.py /home/user/workspace/crema/wav /home/user/workspace/affect/meldtr/train /home/user/workspace/v2 /home/user/workspace/affect/testclips_path.csv` | `v2/second_list.csv` |
| Measure the clips with WavLM | `/home/user/workspace/act/voice-sample/affect-training` | `python3 second_features.py /home/user/workspace/v2/second_list.csv /home/user/workspace/v2/second_new` | `v2/second_new/` |
| Fit seven settings and choose | `/home/user/workspace/act/voice-sample/affect-training` | `python3 choose_second.py /home/user/workspace/v2 /home/user/workspace/affect/final 1` | `v2/second_a.pt to second_g.pt, v2/cs2.log, v2/cs3.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/affect-training` | `python3 export_v2.py /home/user/workspace/v2/v1.pt /home/user/workspace/v2/second_b.pt /home/user/workspace/v2` | `act/voice-sample/affect-models/wavlm-v2/` |
| Score the final tests | `/home/user/workspace/act/voice-sample/affect-training` | `python3 final_voice.py /home/user/workspace/v2 /home/user/workspace/v2/checks.csv` | `act/voice-sample/affect-training/final_voice.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/crema/wav` | CREMA-D, 7,442 WAV files, 16,000 Hz | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) |
| `/home/user/workspace/crema/demo.csv` | CREMA-D actor age, sex, race, ethnicity | Same |
| `/home/user/workspace/affect/meldtr/train` | MELD training sound, 2,550 FLAC files | [Copy on Hugging Face](https://huggingface.co/datasets/ajyy/MELD_audio) |
| `/home/user/workspace/affect/meld` | MELD test sound, 2,610 files | [Copy on Hugging Face](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test) |
| `/home/user/workspace/affect/jl, /home/user/workspace/affect/esd, /home/user/workspace/affect/ravdess` | Acted speech for choices and tests | Links in Section 4.2 |
| `/home/user/workspace/affect/testclips_path.csv` | List of acted development and test clips | [`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv) |
| `/home/user/workspace/v2/audio` | CMU-MOSEI and EARS clips | Remade by `get_natural_speech.py` |
| `/home/user/workspace/v2/clips.csv` | List and labels of those 9,881 clips | Remade by `get_natural_speech.py`; not published, because it names real people's videos |
| `/home/user/workspace/v2/final_audio` | Emo-Emilia and VocalAffectBench | Remade by `get_final_tests.py` |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Retrained classifiers, full precision | `/home/user/workspace/v2/second_b.pt` | [voice_second_part.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/voice_second_part.pt), 51 KB |
| First version | `/home/user/workspace/affect/final/second.pt` | [second.pt](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/second.pt), 51 KB |
| As used on the website, 8-bit, with WavLM layers | `/home/user/workspace/act/voice-sample/affect-models/wavlm-v2/` | [wavlm-v2](https://github.com/ArianaAnderson/act-toolbox/tree/main/voice-sample/affect-models/wavlm-v2), 141 MB |

# Arousal in the voice

Paper: [VOICE_AROUSAL.md](../docs/papers/VOICE_AROUSAL.md)

It was trained in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Measure the clips | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `node extract_features.mjs /home/user/workspace/crema/wav /home/user/workspace/crema/features.csv` | `crema/features.csv` |
| Train and test | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `python3 train_arousal.py /home/user/workspace/crema/features.csv /home/user/workspace/crema/demo.csv` | `act/assets/arousal-model.js, act/voice-sample/arousal-model/results.json` |
| Test on other speech | `/home/user/workspace/act/voice-sample/arousal-model (*)` | `python3 check_other_speech.py /home/user/workspace/affect/testclips_path.csv` | `act/voice-sample/arousal-model/other_speech.json` |

(*) The folder of these scripts. The `pwd` from which they were first run was not recorded. Repeating them from this folder gives the identical model.

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/crema/wav` | CREMA-D, 7,442 WAV files, 16,000 Hz | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) |
| `/home/user/workspace/crema/demo.csv` | CREMA-D actor age, sex, race, ethnicity | Same |
| `/home/user/workspace/crema/features.csv` | Voice measures of each CREMA-D clip | Remade by `extract_features.mjs` |
| `/home/user/workspace/affect/jl, /home/user/workspace/affect/esd, /home/user/workspace/affect/ravdess` | Acted speech for choices and tests | Links in Section 4.2 |
| `/home/user/workspace/affect/testclips_path.csv` | List of acted development and test clips | [`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| The whole model, 22 numbers | `/home/user/workspace/act/assets/arousal-model.js` | [arousal-model.js](https://github.com/ArianaAnderson/act-toolbox/blob/main/assets/arousal-model.js) |

# Emotion in the words

Paper: [EMOTION_IN_WORDS.md](../docs/papers/EMOTION_IN_WORDS.md)

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect the text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 word_data.py /home/user/workspace/v2` | `v2/texts.csv` |
| Train | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w1 --frozen 6` | `v2/w1/, v2/q1.log` |
| Train the alternative (not used) | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w2 --frozen 6 --steps 2500 --shares envent=.25,empathetic=.15,mosei=.35,goemotions=.1,meld=.15` | `v2/w2/, v2/w2.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/w1 /home/user/workspace/v2/words-w1` | `act/voice-sample/word-models/words-v2/ (copied there)` |
| Score the final tests | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_words.py /home/user/workspace/v2 test /home/user/workspace/v2/words-w1 80` | `act/voice-sample/word-emotion/final_words.json` |
| Later test: collect YouTube text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 get_youtube.py /home/user/workspace/v2` | `v2/youtube.csv` |
| Later test: add comments | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-comments comments` | `v2/yt-comments/` |
| Later test: add spoken opinions | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-spoken spoken` | `v2/yt-spoken/` |
| Later test: package both | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/yt-comments /home/user/workspace/v2/words-yt-comments (and the same for yt-spoken)` | `v2/words-yt-comments/, v2/words-yt-spoken/` |
| Later test: score | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_youtube.py /home/user/workspace/v2` | `act/voice-sample/word-emotion/youtube_final.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/v2/texts.csv` | All 91,656 texts with labels and parts | Remade by `word_data.py` |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Retrained, full precision | `/home/user/workspace/v2/w1/model.safetensors` | [words.safetensors](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/words.safetensors), 499 MB |
| As used on the website, 8-bit | `/home/user/workspace/act/voice-sample/word-models/words-v2/` | [words-v2](https://github.com/ArianaAnderson/act-toolbox/tree/main/voice-sample/word-models/words-v2), 126 MB |

# YouTube ratings test (models not used)

Paper: [YOUTUBE_RATINGS.md](../docs/papers/YOUTUBE_RATINGS.md)

All training was done in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `/home/user/workspace`. **That workspace will not last,** so the last column gives the permanent place.

**Working folder (`pwd`) and command of each step**

| Step | `pwd` | Command | Writes (inside the workspace) |
|---|---|---|---|
| Collect the text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 word_data.py /home/user/workspace/v2` | `v2/texts.csv` |
| Train | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words.py /home/user/workspace/v2 w1 --frozen 6` | `v2/w1/, v2/q1.log` |
| Package for the website | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/w1 /home/user/workspace/v2/words-w1` | `act/voice-sample/word-models/words-v2/ (copied there)` |
| Collect youtube text | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 get_youtube.py /home/user/workspace/v2` | `v2/youtube.csv` |
| Add comments | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-comments comments` | `v2/yt-comments/` |
| Add spoken opinions | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 train_words_youtube.py /home/user/workspace/v2 yt-spoken spoken` | `v2/yt-spoken/` |
| Package both | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 export_words.py /home/user/workspace/v2/yt-comments /home/user/workspace/v2/words-yt-comments (and the same for yt-spoken)` | `v2/words-yt-comments/, v2/words-yt-spoken/` |
| Score | `/home/user/workspace/act/voice-sample/word-emotion` | `python3 compare_youtube.py /home/user/workspace/v2` | `act/voice-sample/word-emotion/youtube_final.json` |
| Count the texts | `/home/user/workspace/act` | `python3 docs/papers/youtube_numbers.py /home/user/workspace/v2` | `act/docs/papers/youtube_numbers.json` |

**Data folders**

| Folder on the training computer | Contents | Where to get it now |
|---|---|---|
| `/home/user/workspace/v2/texts.csv` | All 91,656 texts with labels and parts | Remade by `word_data.py` |
| `/home/user/workspace/v2/youtube.csv` | Rated comments, spoken opinions, and movie reviews | Remade by `get_youtube.py` |
| `/home/user/audb/cmu-mosi` | CMU-MOSI ratings and transcripts, version 1.1.1 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosi.html) |
| `/home/user/audb/cmu-mosei` | CMU-MOSEI labels and transcripts, version 1.2.4 | [audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html) |
| `/home/user/.cache/huggingface/hub` | Starting models | Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json) |

**Model files**

| Model | Path on the training computer | Permanent copy |
|---|---|---|
| Present model, for comparison | `/home/user/workspace/v2/w1/model.safetensors` | [words.safetensors](https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/words.safetensors), 499 MB |
| Comments added, full precision | `/home/user/workspace/v2/yt-comments/` | None. Not used by ACT; can be retrained |
| Spoken added, full precision | `/home/user/workspace/v2/yt-spoken/` | None. Not used by ACT; can be retrained |

# When you retrain

`retrain.sh WORK_FOLDER` makes the same folders inside `WORK_FOLDER`. Code is copied to `WORK_FOLDER/code`, and starting models go to `WORK_FOLDER/huggingface`.
