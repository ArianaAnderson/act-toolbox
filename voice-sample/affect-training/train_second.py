"""Train the second part of the emotion model, from a larger speech model.

    python3 train_second.py CREMA_FOLDER MELD_FOLDER WORK_FOLDER

Uses the same folders as train_affect.py. Writes second.pt to WORK_FOLDER.
Allow about 1 hour on 2 processor cores.

Why a second part: it makes different mistakes from the first, so averaging the
two is more accurate on recordings from unfamiliar rooms and microphones.

The larger model is WavLM Large, already tuned to emotion in podcast speech by
the 3loi team. Only its first 10 of 24 layers are used, which keeps the
download smaller and was as accurate as using more. The model itself is not
changed. Two small classifiers, after layers 7 and 10, learn from it.
"""
import csv
import sys
from pathlib import Path

import numpy as np
import torch
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
from sklearn.linear_model import LogisticRegression
from transformers import WavLMConfig, WavLMModel

from affect_data import EMOTIONS, HERE, read_audio
from train_affect import clip_weights

SOURCE = "3loi/SER-Odyssey-Baseline-WavLM-Categorical"
LAYERS = (7, 10)              # layers with a classifier
SOUND_MEAN = -8.278621631819787e-05   # from SOURCE's own settings
SOUND_SPREAD = 0.08485510250851999
LONGEST = 15                  # seconds of each clip used


def load_wavlm():
    """The first 10 layers of the podcast-tuned model."""
    saved = load_file(hf_hub_download(SOURCE, "model.safetensors"))
    model = WavLMModel(WavLMConfig.from_pretrained("microsoft/wavlm-large"))
    model.load_state_dict({k[len("ssl_model."):]: v for k, v in saved.items() if k.startswith("ssl_model.")}, strict=False)
    model.encoder.layers = model.encoder.layers[: max(LAYERS)]
    # This step belongs after layer 24, so it is switched off here.
    model.encoder.layer_norm = torch.nn.Identity()
    return model.eval()


def layer_averages(model, sound):
    """Average over time after each of LAYERS, for one recording."""
    states = model((sound - SOUND_MEAN) / SOUND_SPREAD, output_hidden_states=True).hidden_states
    return [states[layer].mean(1) for layer in LAYERS]


def main():
    """Measure the clips, fit the classifiers, and save second.pt."""
    crema, meld, work = map(Path, sys.argv[1:4])
    clips = list(csv.DictReader(open(HERE / "training_clips.csv")))
    emotions = np.array([c["emotion"] for c in clips])
    weights = clip_weights(emotions, np.array([c["source"] for c in clips]))
    answers = np.array([EMOTIONS.index(e) for e in emotions])

    # Measured once and saved, because this is the slow step
    saved = work / "second_features.npy"
    if not saved.exists():
        model = load_wavlm()
        features = np.zeros((len(LAYERS), len(clips), model.config.hidden_size), "float32")
        with torch.no_grad():
            for number, clip in enumerate(clips):
                file = crema / (clip["clip"] + ".wav") if clip["source"] == "crema" else meld / (clip["clip"] + ".flac")
                sound = torch.tensor(read_audio(file, LONGEST))[None]
                for k, value in enumerate(layer_averages(model, sound)):
                    features[k, number] = value[0].numpy()
                if number % 500 == 0:
                    print(number, "of", len(clips), flush=True)
        np.save(saved, features)

    parts = {"weight": [], "bias": []}
    for x in np.load(saved):
        middle, spread = x.mean(0), x.std(0) + 1e-6
        fit = LogisticRegression(C=3e-4, max_iter=250).fit((x - middle) / spread, answers, sample_weight=weights)
        # Fold the scaling into the classifier, so there is one step fewer.
        parts["weight"].append(fit.coef_ / spread)
        parts["bias"].append(fit.intercept_ - (fit.coef_ * middle / spread).sum(1))
    torch.save({k: torch.tensor(np.stack(v), dtype=torch.float32) for k, v in parts.items()}, work / "second.pt")


if __name__ == "__main__":
    main()
