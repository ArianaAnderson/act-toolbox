# Emotion estimate: how it was made and checked

The Voice Sample test can estimate how much a voice sounds angry, disgusted, afraid, happy, neutral, or sad. Study staff turn it on with a button.

**It is exploratory. It learned from actors, TV scenes, and online videos, not patients. It is not a measure of PTSD, mood, or stress, and should not guide decisions about a person.**

**Full research paper:** [text](../../docs/AFFECT_PAPER.md) and [web page](https://arianaanderson.github.io/act-toolbox/affect-paper/).

**Updated December 31, 2026.** The website now uses a retrained version. It did not pass the rule set for it in advance, and the lab chose to use it anyway. See [Retraining](#retraining-with-natural-speech). The training data and results before that section are for the first version.

## How it works

Two speech models each give their opinion, and the opinions are averaged.

1. **Whisper.** The first 8 layers of OpenAI's [Whisper small.en](https://huggingface.co/openai/whisper-small.en). Layers 5 to 8 were retrained for emotion.
2. **WavLM.** The first 10 layers of a large [model tuned on podcast speech](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Categorical) by the 3loi team. The model was not changed. Two small classifiers learned from it.

Speech is cut into 8-second pieces, and the results are averaged. Everything runs in the browser. Phones and tablets use only the first model, to save memory, so compare a person's visits only on the same kind of device.

## Training data, first version

8,441 public clips, listed in `training_clips.csv`. No ACT participant data was used, and no recordings are stored here.

- [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D): 5,891 clips from 72 actors saying set sentences
- [MELD](https://huggingface.co/datasets/ajyy/MELD_audio): 2,550 clips from the TV show Friends. These taught the model what ordinary conversational speech sounds like

Each emotion in each set had equal weight.

## Results, first version

The figures are balanced accuracy: the share of clips named correctly, averaged over emotions. The numbers in brackets are 95% intervals, allowing for clips from the same speaker being alike.

| Test recordings | Guessing | Old model | New, computers | New, phones |
|---|---|---|---|---|
| **ESD**, 10 speakers, 4 emotions | 25% | 66% (61 to 72) | 72% (66 to 77) | 66% (61 to 71) |
| JL Corpus, 4 speakers, 4 emotions | 25% | 63% (52 to 74) | 78% (75 to 81) | 73% (70 to 78) |
| CREMA-D, 19 new speakers, 6 emotions | 17% | 62% (59 to 65)* | 78% (74 to 82) | 77% (74 to 81) |
| RAVDESS, 24 speakers, 6 emotions | 17% | 56%* | 71% (66 to 75) | 67% (63 to 71) |
| MELD, TV conversation, 6 emotions | 17% | 23% | 35% | 34% |

\* The old model had been trained on many of these same clips, so these figures flatter it.

**ESD is the fairest test.** It was not used until every choice had been made. The other sets were checked during development, so their figures may be slightly high. MELD's training and test clips also share the same TV actors.

On ESD, the gain over the old model was about 5 points (95% interval 0.3 to 10.9), and 7 of 10 speakers did better. **This is a modest gain, and it is not even across emotions.** The new models found more anger (97%, was 49%) and neutral speech (80%, was 73%), but less happiness (49%, was 63%) and sadness (62%, was 81%). **The phone version did no better than the old model on ESD.**

Share of each emotion found by the new models on computers:

| Emotion | ESD | CREMA-D | TV conversation |
|---|---|---|---|
| Anger | 97% | 88% | 44% |
| Disgust | - | 79% | 28% |
| **Fear** | - | 60% | 22% |
| Happiness | 49% | 78% | 39% |
| Neutral | 80% | 94% | 39% |
| Sadness | 62% | 69% | 37% |

ESD has no clips of fear or disgust. For women and men the averages were: ESD 74% and 70%, CREMA-D held-out speakers 80% and 76%.

Longer speech, made by joining each speaker's clips for one emotion, up to a minute:

| Recordings | Short clips | Joined clips |
|---|---|---|
| ESD | 72% | 82% |
| JL Corpus | 78% | 88% |
| CREMA-D held-out speakers | 78% | 96% |
| RAVDESS | 71% | 77% |

For comparison, people who only heard the CREMA-D clips [named the intended emotion 40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/). Emotion in short acted clips is hard to hear, and these labels are what the actor intended, not what anyone felt.

## Natural speech and the 8-second pieces

The website cuts speech into 8-second pieces. We checked this on 765 clips of people talking in YouTube videos (CMU-MOSEI), each cut three ways. The plan was published before scoring.

| Piece length | Computers | Phones |
|---|---|---|
| 8 seconds | 26% | 24% |
| 4 seconds | 23% | 22% |
| 2.5 seconds | 23% | 22% |

Guessing gives 17%. Eight seconds was no worse than 2.5 (3.2 points better, 95% interval 0.3 to 6.3), so the setting stays. Accuracy was low at every length. Details are in Section 5.7 of the [paper](../../docs/AFFECT_PAPER.md). Totals are in [`natural_speech.json`](natural_speech.json), made by [`check_natural_speech.py`](check_natural_speech.py).

## Retraining with natural speech

On December 31, 2026 we retrained both parts with 7,030 more clips: 5,800 of people talking in YouTube videos (CMU-MOSEI) and 1,230 of improvised speech (EARS). The plan and a pass-or-fail rule were published before training. **The retrained models did not pass. The lab chose to use them on the website anyway**, on computers and phones, because the Voice Sample asks people to talk freely and they did better on natural speech.

| Test | Guessing | First version | Retrained | Change in points (95% interval) |
|---|---|---|---|---|
| CMU-MOSEI, natural, 1,043 clips | 17% | 23% (20 to 26) | 33% (29 to 37) | +10.6 (6.6 to 14.3) |
| Emo-Emilia, real-world, 600 clips | 17% | 47% (43 to 51) | 52% (48 to 55) | +4.8 (1.1 to 8.6) |
| VocalAffectBench, performed, 240 clips | 17% | 53% (47 to 58) | 63% (57 to 69) | +10.4 (5.1 to 16.1) |
| ESD, acted | 25% | 72% (66 to 77) | 64% (58 to 70) | -7.5 (-12.0 to -3.3) |
| JL Corpus, acted | 25% | 78% (75 to 81) | 72% (64 to 84) | -5.3 (-11.1 to 3.5) |
| CREMA-D held-out speakers, acted | 17% | 78% (75 to 82) | 77% (74 to 81) | -0.9 (-2.4 to 0.6) |
| RAVDESS, acted | 17% | 71% (66 to 75) | 69% (64 to 74) | -1.7 (-5.1 to 1.8) |

This table is for computers. Natural speech improved clearly, from 23% to 33%, but the four acted sets fell by 3.9 points on average, and the limit was 3. On phones natural speech also improved (21% to 31%), but Emo-Emilia fell by 2.3 points, and the limit was 2. On ESD the retrained models (64% and 62%) are no better than the public model ACT used first (66%). They also call less neutral speech neutral: 37% in CMU-MOSEI, down from 58%. Tests of confidence, sex, and length of speech on the retrained models are in the [new papers](../../docs/papers/WHISPER_VOICE_EMOTION.md). Every figure and choice is in [`IMPROVEMENT_PLAN.md`](IMPROVEMENT_PLAN.md) and [`final_voice.json`](final_voice.json).

## Limits

- **It is weak on natural speech.** By balanced accuracy it named about 1 in 3 correctly on TV scenes and on YouTube speech. A person describing their day is closer to these than to acting.
- **It misses much fear**, which matters in a PTSD study: about 4 in 10 CREMA-D clips, and most in TV scenes.
- It has not been tested in people with PTSD, on phone microphones, or in languages other than English.
- It always gives an answer, even when unsure. Close percentages mean it is unsure.
- Emotions such as surprise or calm are not included.
- This is a new model. It is not the lab's own model.

Data that could improve this model is listed in [`DATASETS.md`](DATASETS.md).

## Licenses

Check these before any use beyond this research, especially commercial use.

| Source | License | Used for |
|---|---|---|
| CREMA-D | Open Database License | Training and testing |
| MELD | GPL-3.0, as listed on its page. The clips come from a copyrighted TV show | Training and testing |
| Whisper small.en | Apache 2.0 | Starting model |
| 3loi WavLM | MIT | Starting model |
| [ESD](https://huggingface.co/datasets/AbstractTTS/ESD_english) | Not given on this page; [another copy](https://huggingface.co/datasets/jspaulsen/esd) lists CC BY-NC 4.0 | Testing only |
| [RAVDESS](https://zenodo.org/records/1188976) | CC BY-NC-SA 4.0 | Testing only |
| [JL Corpus](https://www.kaggle.com/datasets/tli725/jl-corpus) | CC0 | Testing only |
| [CMU-MOSEI](https://huggingface.co/datasets/cairocode/cmu_mosei_wav) | [Listed as CC BY-NC 4.0](https://audeering.github.io/datasets/datasets/cmu-mosei.html) | Testing. Training of the retrained version, which the website uses |
| [EARS](https://github.com/facebookresearch/ears_dataset) | CC BY-NC 4.0 | Training of the retrained version, which the website uses |
| [Emo-Emilia](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia) | CC BY-NC 4.0 | Testing only |
| [VocalAffectBench](https://huggingface.co/datasets/besimple-ai/vocal-affect-bench) | Its own license, which forbids voice cloning | Testing only |

## Repeat it

Needs Python with torch, transformers, onnx, onnxruntime, scikit-learn, scipy, and soundfile. No graphics card is needed. Download CREMA-D and the MELD training clips first, and choose a work folder outside this repository.

```bash
python3 train_affect.py path/to/AudioWAV path/to/meld_train work
python3 train_second.py path/to/AudioWAV path/to/meld_train work
python3 export_affect.py work
python3 test_affect.py my_test_clips.csv
# For the paper: every clip's answers, then the figures
python3 predict_clips.py my_test_clips.csv test_predictions.csv path/to/old_model
python3 paper_analyses.py test_predictions.csv
# How long the clips were, and the picture of one sentence
python3 clip_lengths.py path/to/AudioWAV path/to/meld_train my_test_clips.csv
python3 paper_example.py path/to/AudioWAV
```

To repeat the retraining:

```bash
python3 get_natural_speech.py work tested_videos.txt      # collect the new speech
python3 get_final_tests.py work                           # collect the final tests
python3 retrain_affect.py path/to/AudioWAV path/to/meld_train work dev_clips.csv old/affect.pt v1
python3 blend_affect.py path/to/AudioWAV path/to/meld_train work dev_clips.csv old/affect.pt work/v1.pt 0 0.5 0.75 1
python3 list_clips.py path/to/AudioWAV path/to/meld_train work dev_clips.csv
python3 second_features.py work/second_list.csv work/second_new
python3 choose_second.py work old 1
python3 export_v2.py work/v1.pt work/second_b.pt work
python3 second_features.py work/final_tests.csv work/final_second
# checks.csv lists the ESD, JL Corpus, CREMA-D, and RAVDESS test clips
python3 second_features.py work/checks.csv work/check_second
python3 final_voice.py work work/checks.csv               # once only
```

`test_affect.py` explains the columns its list of clips needs. Browsers keep downloaded models, so put a retrained model in a new folder, such as `whisper-v2`, and change `affectModels` in `assets/config.js`. Do not commit recordings.
