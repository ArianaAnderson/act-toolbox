"""Model type, training routine, and Python libraries for each paper.

build_papers.py puts these into Sections 4.9, 4.10, and 4.15, where the text
files have the marks @@MODEL_TYPE@@, @@ROUTINE@@, and @@LIBRARIES@@.

Everything here was read from the training code, not from memory. If you change
a script named below, change its description here and run build_papers.py.

    MODEL_TYPE   what kind of model it is, and whether it is a CNN
    ROUTINE      each step of training, in order, with the function used
    LIBRARIES    what each library did. Versions are kept once, in VERSIONS
"""

# The versions in ../../reproduce/requirements.txt. Python itself was 3.14.8.
VERSIONS = {"torch": "2.16.0+cpu", "transformers": "5.27.1", "tokenizers": "0.23.3", "scikit-learn": "1.10.0", "numpy": "2.5.5",
            "scipy": "1.18.1", "pandas": "3.1.2", "soundfile": "0.14.0", "audb": "1.15.0", "onnx": "1.24.0",
            "onnxruntime": "1.32.0", "py3langid": "not recorded", "Node.js": "20.20.2"}

CODE = "https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/"

# What a transformer is, in one line. Used by the four neural-network papers.
TRANSFORMER = "A transformer compares every part of its input with every other part (self-attention)."

MODEL_TYPE = {
    "whisper": f"""**Model type: a transformer, not a CNN.** The model is the listening half (encoder) of Whisper small.en. It has two one-dimensional convolution layers at the front, which shorten the spectrogram, followed by transformer layers, which do most of the work. {TRANSFORMER} It is not recurrent (no LSTM or GRU). Whisper's other half, which writes text, is not used. The model was fine-tuned: it began with Whisper's weights, not from random values.""",
    "wavlm": f"""**Model type: a fixed transformer, with logistic regression on top. Not a CNN.** WavLM Large has seven one-dimensional convolution layers at the front, which turn the sound wave into short steps, followed by transformer layers. {TRANSFORMER} It is not recurrent (no LSTM or GRU). We used WavLM only to produce features and changed none of its weights. **The only part we trained is two multinomial logistic regressions**, which are linear models, not deep networks.""",
    "arousal": """**Model type: logistic regression, not a neural network.** It is not a CNN or a transformer, and nothing in it was pretrained. It is a linear model with two outcomes, high or low arousal, fitted to seven named measures of the voice.""",
    "words": f"""**Model type: a transformer, not a CNN.** The model is RoBERTa base, an encoder-only transformer from the BERT family, with a small classifier on top (one dense layer, then a linear step to seven emotions). {TRANSFORMER} It has no convolution layers and is not recurrent (no LSTM or GRU). It reads text and does not write any. The model was fine-tuned: it began with a public model's weights, not from random values.""",
    "youtube": f"""**Model type: a transformer, not a CNN.** All three models are RoBERTa base, an encoder-only transformer from the BERT family, with a small classifier on top (one dense layer, then a linear step to seven emotions). {TRANSFORMER} They have no convolution layers and are not recurrent (no LSTM or GRU). They read text and do not write any. Each was fine-tuned: it began with a public model's weights, not from random values.""",
}

# Steps shared by the words model and the two YouTube models.
WORD_START = """1. **Load.** `AutoTokenizer` and `AutoModelForSequenceClassification` load the starting model.
2. **New last step.** The 28 outputs are replaced by a `torch.nn.Linear` layer with seven. Each begins as the average of the old weights for the feelings in its group.
3. **Fix the lower half.** The lookup tables and layers 1 to 6 are held fixed (`requires_grad_(False)`). Layers 7 to 12 and the classifier are trained."""
WORD_STEP = """5. **Batch.** Drawn texts are taken 256 at a time, sorted by length, and cut into batches of 32, in random order. Each batch is cut at 128 word pieces and padded to its longest text."""
WORD_UPDATE = """7. **Update.** Gradients are limited to a length of 1 (`clip_grad_norm_`). `torch.optim.AdamW` then changes the weights, with a learning rate of 0.00002 and weight decay of 0.01. `get_linear_schedule_with_warmup` raises the rate over the first 10% of steps, then lowers it in a straight line to 0. Dropout is 0.1, RoBERTa's own setting."""
WORD_EXPORT = """`torch.onnx.export` (opset 17) and ONNX Runtime's `quantize_dynamic` then make the 8-bit copy ([`export_words.py`]({code}word-emotion/export_words.py)). **All test results come from the 8-bit copy.**""".format(code=CODE)
LOOP = "The training loop was written by hand in PyTorch. The `Trainer` class in `transformers` was not used."

ROUTINE = {
    "whisper": f"""**Training routine, step by step.** This is the retrained version, made by [`retrain_affect.py`]({CODE}affect-training/retrain_affect.py). {LOOP}

1. **Load.** The first version's weights are loaded. The convolutions and layers 1 to 4 are held fixed. Layers 5 to 8 and the five classifiers are trained.
2. **Draw.** All 48,000 draws are made at the start, at random with replacement (NumPy `default_rng(0)`), using the chances in Section 4.11.
3. **Prepare each clip.** Up to 15 seconds are read. A random 5 seconds are kept if the clip is longer, and the loudness is changed at random. `WhisperFeatureExtractor` makes the 80-band spectrogram.
4. **Batch.** Each batch has 16 clips, padded to the longest. Padding is ignored in the layers and in the averages.
5. **Fixed part.** The batch passes through the convolutions and layers 1 to 4. One random stretch of up to 15% of each clip is then set to zero.
6. **Loss.** The batch passes through layers 5 to 8. Cross-entropy, with label smoothing of 0.1, is worked out for each of the five classifiers and averaged.
7. **Update.** Gradients are limited to a length of 1 (`clip_grad_norm_`). `torch.optim.AdamW` then changes the weights, with a learning rate of 0.00002 for the layers and 0.0001 for the classifiers. The rate rises over 100 steps, then falls in a straight line to 2% of its peak (`LambdaLR`).
8. **Repeat** for 3,000 steps. Development clips are scored every 1,000 steps, for information only. The last version is kept.
9. **Package.** `torch.onnx.export` (opset 17) and ONNX Runtime's `quantize_dynamic` make the 8-bit copy, in which only the matrix multiplications are reduced to 8 bits ([`export_v2.py`]({CODE}affect-training/export_v2.py)). **All test results come from the 8-bit copy.**""",
    "wavlm": f"""**Training routine, step by step.** WavLM itself was not trained. The classifiers were fitted by [`second_features.py`]({CODE}affect-training/second_features.py) and [`choose_second.py`]({CODE}affect-training/choose_second.py).

1. **Measure.** Each new clip is cut into pieces of 8 seconds and passed through the fixed WavLM layers with ONNX Runtime. The averages after layers 7 and 10 are saved. A clip with several pieces gets one average, in which longer pieces count more.
2. **Standardize.** Each of the 1,024 features has its training average subtracted and is divided by its training SD, separately for each layer.
3. **Weight.** Each clip gets a weight, so that data sets have the shares in Table 4 and emotions are even within each.
4. **Fit.** For each layer, one logistic regression starts from zero. `torch.optim.LBFGS` lowers the weighted cross-entropy plus the L2 penalty, using all 15,471 clips at once. It takes up to 250 rounds, with a strong Wolfe line search. The penalty is 0.3 x 0.2 x the sum of the squared weights. There are no batches, no learning-rate schedule, and no label smoothing.
5. **Join.** The log shares of the two classifiers are averaged, then a softmax gives the six shares.
6. **Choose.** Steps 3 to 5 are repeated for seven settings, and one is chosen on development clips.
7. **Package.** The classifiers are added to the 8-bit WavLM file ([`export_v2.py`]({CODE}affect-training/export_v2.py)). **All test results come from the 8-bit copy.**

The first version was fitted with scikit-learn's `LogisticRegression` (C = 0.0003, up to 250 rounds). PyTorch was used for the present version because the scikit-learn class does not accept shared answers.""",
    "arousal": f"""**Training routine, step by step.** The measures are made by [`extract_features.mjs`]({CODE}arousal-model/extract_features.mjs), and the model is fitted by [`train_arousal.py`]({CODE}arousal-model/train_arousal.py).

1. **Measure.** The website's own code works out the seven measures for each clip, in Node.js.
2. **Set test actors aside.** `GroupShuffleSplit` picks 20% of actors for testing (random seed 34030). No actor is in both parts.
3. **Standardize.** `StandardScaler` subtracts each measure's training average and divides by its training SD.
4. **Choose the penalty.** `LogisticRegressionCV` tries 10 values of C, evenly spaced on a log scale from 0.0001 to 10,000, with an L2 penalty and balanced class weights. `GroupKFold` makes five folds of whole actors. The value with the best average AUC is kept.
5. **Fit.** The model is fitted again on all training clips with that value, by the L-BFGS method, for up to 2,000 rounds.
6. **Test** on the actors set aside, with 2,000 bootstrap samples of whole actors.
7. **Save.** The averages, SDs, weights, and constant are written to a small JavaScript file. The model that was tested is the one the website uses.

There are no batches, learning rate, dropout, or early stopping, because this is not a neural network.""",
    "words": f"""**Training routine, step by step.** Made by [`train_words.py`]({CODE}word-emotion/train_words.py). {LOOP}

{WORD_START}
4. **Draw.** All 48,000 draws are made at the start, at random with replacement (NumPy `default_rng(0)`), using the chances in Section 4.11.
{WORD_STEP}
6. **Loss.** Cross-entropy on the seven emotions, with label smoothing of 0.1.
{WORD_UPDATE}
8. **Repeat** for 1,500 steps. Development texts are scored every 500 steps, for information only. The last version is kept.
9. **Package.** {WORD_EXPORT}""",
    "youtube": f"""**Training routine, step by step.** The two new models were made by [`train_words_youtube.py`]({CODE}word-emotion/train_words_youtube.py), and the present one by [`train_words.py`]({CODE}word-emotion/train_words.py). {LOOP}

{WORD_START}
4. **Draw.** All 60,000 draws for each new model are made at the start, at random with replacement (NumPy `default_rng(0)`): 80% from emotion text and 20% from rated text.
{WORD_STEP} Emotion text and rated text are mixed.
6. **Loss.** For emotion text: cross-entropy on the seven emotions. For rated text: the shares are first added up into good, bad, and neither (`logsumexp`), and cross-entropy is worked out on those three. Both use label smoothing of 0.1. The batch loss is the average over its 32 texts.
{WORD_UPDATE}
8. **Repeat** for 1,875 steps. The last version is kept.
9. **Package.** {WORD_EXPORT}""",
}

# Library and what it did in this paper. onnx and scipy appear only where used.
SCORING = ("scikit-learn", "Confusion matrices and balanced accuracy")
TABLES = ("pandas", "Reading and joining tables of clips or texts")
LIBRARIES = {
    "whisper": [("torch", "The network (`nn.Module`), loss, optimizer, schedule, and ONNX export"), ("transformers", "`WhisperModel` and `WhisperFeatureExtractor`"),
                ("scikit-learn", "Starting values of the first version's classifiers, comparison models, and scoring"), ("numpy", "Random draws, arrays, and bootstrap intervals"), TABLES,
                ("soundfile", "Reading sound files"), ("scipy", "Changing the sampling rate (`resample_poly`)"), ("audb", "Downloading CMU-MOSEI"), ("onnx", "Editing the packaged model"), ("onnxruntime", "8-bit copy, and running it for every test")],
    "wavlm": [("torch", "Fitting the classifiers (`optim.LBFGS`), and ONNX export"), ("transformers", "`WavLMModel` and `WavLMConfig`"),
              ("scikit-learn", "The first version's classifiers, comparison models, and scoring"), ("numpy", "Averages, standardizing, and bootstrap intervals"), TABLES,
              ("soundfile", "Reading sound files"), ("scipy", "Changing the sampling rate (`resample_poly`)"), ("audb", "Downloading CMU-MOSEI"), ("onnx", "Reading out WavLM's inner averages, and packaging"), ("onnxruntime", "Running WavLM to make features, the 8-bit copy, and every test")],
    "arousal": [("scikit-learn", "The model (`StandardScaler`, `LogisticRegressionCV`), splits (`GroupShuffleSplit`, `GroupKFold`), comparison models, and scoring"),
                ("numpy", "Arrays and bootstrap intervals"), ("pandas", "Reading the table of measures"), ("soundfile", "Reading the other collections"), ("Node.js", "Not Python: runs the website's code that makes the seven measures")],
    "words": [("torch", "Training loop, loss, optimizer, and ONNX export"), ("transformers", "`AutoModelForSequenceClassification`, `AutoTokenizer`, and `get_linear_schedule_with_warmup`"),
              ("tokenizers", "Cutting text into word pieces"), SCORING, ("numpy", "Random draws, arrays, and bootstrap intervals"), TABLES, ("audb", "Downloading CMU-MOSEI"), ("onnxruntime", "8-bit copy, and running it for every test")],
    "youtube": [("torch", "Training loop, both losses, optimizer, and ONNX export"), ("transformers", "`AutoModelForSequenceClassification`, `AutoTokenizer`, and `get_linear_schedule_with_warmup`"),
                ("tokenizers", "Cutting text into word pieces"), SCORING, ("numpy", "Random draws, arrays, and bootstrap intervals"), TABLES, ("audb", "Downloading CMU-MOSEI and CMU-MOSI"),
                ("py3langid", "Keeping only comments judged English"), ("onnxruntime", "8-bit copy, and running it for every test")],
}

# File name of each paper, to know which text belongs in it.
PAPERS = {"WHISPER_VOICE_EMOTION.md": "whisper", "WAVLM_VOICE_EMOTION.md": "wavlm", "VOICE_AROUSAL.md": "arousal",
          "EMOTION_IN_WORDS.md": "words", "YOUTUBE_RATINGS.md": "youtube"}


def fill(name, text):
    """Replace the three marks in one paper. Stops if a mark is missing."""
    which = PAPERS[name]
    rows = "\n".join(f"| {library} | {VERSIONS[library]} | {use} |" for library, use in LIBRARIES[which])
    libraries = ("The model was trained in Python 3.14.8 on an Intel Xeon processor (2 cores, 7 GB of memory), with no graphics card.\n\n"
                 "**Main software used for this model**\n\n| Library | Version | What it did here |\n|---|---|---|\n" + rows +
                 "\n\nSupplementary Table 1 lists all packages used across ACT's speech models. TensorFlow and Keras were not used.")
    for mark, value in (("@@MODEL_TYPE@@", MODEL_TYPE[which]), ("@@ROUTINE@@", ROUTINE[which]), ("@@LIBRARIES@@", libraries)):
        if text.count(mark) != 1:
            raise SystemExit(f"{name}: expected {mark} once, found {text.count(mark)}")
        text = text.replace(mark, value)
    return text
