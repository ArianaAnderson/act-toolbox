# Get or retrain the ACT speech models

This folder is separate from the website. It answers two questions: how to have **exactly** the models ACT uses, and how to **train them again** from public data. **No password is needed for either.**

| File | What it is for |
|---|---|
| `README.md` | This guide |
| [`PATHS.md`](PATHS.md) | Every working folder (`pwd`), command, data folder, and model location |
| `get_models.py` | Downloads the exact models and checks each file |
| `get_data.py` | Downloads the recordings and starting models needed for training |
| `retrain.sh` | Runs every training stage in order |
| `verify.py` | Compares your data and your models with the originals |
| `settings.json` | Fixed versions, expected counts, and SHA-256 fingerprints |
| `requirements.txt` | Python package versions |
| `dev_clips.csv` | The acted clips used to choose settings and to test |
| `tested_videos.sha256` | Coded names of the 817 videos that must stay out of training |

## 1. Have exactly the same models

```bash
git clone https://github.com/ArianaAnderson/act-toolbox
cd act-toolbox/reproduce
python3 get_models.py ../../act-models                 # as used by the website
python3 get_models.py ../../act-models --checkpoints   # also full precision, about 725 MB more
```

Only Python is needed. The script ends with the number of files that are exact. **This is the only way to be sure of having the same model.** Full-precision files are in the [model-checkpoints-v2 release](https://github.com/ArianaAnderson/act-toolbox/releases/tag/model-checkpoints-v2).

## 2. Train them again

You need Linux or macOS, Python 3.14, Node.js 20, about 8 GB of memory, and tens of gigabytes of disk. No graphics card is needed.

```bash
pip install -r requirements.txt
sh retrain.sh ../../act-work              # everything
sh retrain.sh ../../act-work data words   # or only some stages
```

| Stage | What it does | Time on the original 2-core computer |
|---|---|---|
| `data` | Downloads everything, then checks the lists | Not measured; depends on the connection |
| `arousal` | Voice arousal | Minutes |
| `first` | First version of both voice parts | About 3 hours |
| `voice` | Retrained voice parts now on the website | About 6.5 hours |
| `words` | Emotion in words | About 1 hour |
| `check` | Compares your models with the originals | Minutes |
| `youtube` | The [YouTube ratings test](../docs/papers/YOUTUBE_RATINGS.md). Runs only when named; ACT does not use its models | About 2.5 hours |

To skip `first`, run `get_models.py ... --checkpoints` and copy `affect.pt` into `act-work/affect/final/`. `second.pt` and `second_features.npy` are also needed there for the WavLM part, and the second is made only by `first`.

Results go to the work folder. The published models are never changed.

## 3. Will a retrained model be the same?

**Arousal: yes. The others: very close, not guaranteed identical.** Rounding differs between processors and versions of PyTorch, and small differences grow over thousands of steps. Use `verify.py` to see how far apart the answers are.

| What we repeated on the original computer | Result |
|---|---|
| Downloading the published models with `get_models.py --checkpoints` | All 28 files exact |
| Data lists, counts, and texts | Same |
| Arousal training, from the saved measures | Identical file |
| WavLM classifiers, from the saved averages | Identical file |
| Packaging both voice parts for the website | Identical files |
| Words training | The first 200 of 1,500 steps were repeated, and the training loss was the same as the original at both points checked (2.369 and 1.475). The rest was not repeated |
| Whisper training | Same development scores before training, and same loss after the first 100 of 3,000 steps (1.556). Remaining steps not repeated |
| Downloading everything to an empty computer, then running every stage | **Not done** |

The WavLM averages of the 8,441 older clips were first computed by an [earlier script](../voice-sample/affect-training/experiments/ext13.py) and saved in 16-bit precision. `retrain.sh` uses the present code, which keeps 32 bits.

## Rules

- **Do not commit recordings or data sets.** Keep the work folder outside this repository.
- Do not tune a model on the final test sets.
- Several data sets allow noncommercial use only. See [`DATASETS.md`](../voice-sample/affect-training/DATASETS.md) and the lab's [terms](../LICENSE.md).
