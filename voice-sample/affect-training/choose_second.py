"""Train the second part's classifiers and choose settings on development clips.

    python3 choose_second.py WORK_FOLDER OLD_FOLDER BLEND [CHOICES]

OLD_FOLDER holds second_features.npy and second.pt from train_second.py.
WORK_FOLDER holds second_list.csv, second_new/ from second_features.py, and
dev_BLEND.npy from blend_affect.py. BLEND picks the version of the first part.

WavLM itself is not changed. Two small classifiers, after layers 7 and 10, learn
from clips of all four data sets. What may vary: how much each data set counts,
how strongly the classifiers are held back, and whether CMU-MOSEI ratings are
shared among emotions. CHOICES such as
"fg" tries only those. Writes WORK_FOLDER/second_NAME.pt for each.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn.functional as F

from affect_data import EMOTIONS, HERE
from retrain_affect import answers_for, summary

CHOICES = {   # share of each data set, and strength of the restraint
    "a": ({"crema": .25, "meld": .25, "mosei": .35, "ears": .15}, 1.0),
    "b": ({"crema": .25, "meld": .25, "mosei": .35, "ears": .15}, 0.3),
    "c": ({"crema": .25, "meld": .25, "mosei": .35, "ears": .15}, 3.0),
    "d": ({"crema": .35, "meld": .25, "mosei": .25, "ears": .15}, 1.0),
    "e": ({"crema": .2, "meld": .2, "mosei": .5, "ears": .1}, 1.0),
    "f": ({"crema": .25, "meld": .25, "mosei": .35, "ears": .15}, 0.1),
    "g": ({"crema": .25, "meld": .25, "mosei": .35, "ears": .15}, 0.03),
}


def fit(x, targets, weights, hold):
    """Logistic regression that accepts shared answers. Returns weight, bias."""
    x, targets = torch.tensor(x), torch.tensor(targets)
    say = torch.tensor(weights / weights.sum(), dtype=torch.float32)
    weight = torch.zeros(len(EMOTIONS), x.shape[1], requires_grad=True)
    bias = torch.zeros(len(EMOTIONS), requires_grad=True)
    optimizer = torch.optim.LBFGS([weight, bias], max_iter=250, line_search_fn="strong_wolfe")

    def loss():
        """Error on the clips, plus a cost for large weights."""
        optimizer.zero_grad()
        value = (F.cross_entropy(x @ weight.T + bias, targets, reduction="none") * say).sum() + hold * 0.2 * (weight ** 2).sum()
        value.backward()
        return value

    optimizer.step(loss)
    return weight.detach().numpy(), bias.detach().numpy()


def log_share(raw):
    """Scores to logs of shares."""
    return F.log_softmax(torch.tensor(raw), -1).numpy()


def by_clip(features, about, count):
    """One average for each clip, from its pieces, weighted by length."""
    total, seconds = np.zeros((count, *features.shape[1:])), np.zeros(count)
    for value, (clip, length) in zip(features, about):
        total[int(clip)] += value * length
        seconds[int(clip)] += length
    return (total / seconds[:, None, None]).astype("float32")


def main():
    """Fit each choice and compare, alone and joined with the first part."""
    work, old, blend = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    table = pd.read_csv(work / "second_list.csv")
    features, about = np.load(work / "second_new" / "features.npy"), np.load(work / "second_new" / "pieces.npy")
    is_dev = (table.k == "dev").to_numpy()
    dev, new = table[is_dev].reset_index(drop=True), table[~is_dev].reset_index(drop=True)
    count = len(dev)   # development clips come first in the list
    piece_dev = about[:, 0] < count
    dev_features, dev_clip = features[piece_dev], about[piece_dev, 0].astype(int)
    clips = pd.read_csv(work / "clips.csv").set_index("clip")
    new = new.join(clips[["anger", "disgust", "fear", "happiness", "sadness"]], on="clip")
    before = pd.read_csv(HERE / "training_clips.csv")
    train = pd.concat([before, new], ignore_index=True)
    x = np.concatenate([np.load(old / "second_features.npy").transpose(1, 0, 2), by_clip(features, about, len(table))[count:]])
    first = np.load(work / f"dev_{blend}.npy")

    def shares(parts):
        """Shares for each development clip, averaged over its pieces."""
        logs = np.mean([log_share(dev_features[:, k] @ w.T + b) for k, (w, b) in enumerate(parts)], axis=0)
        each = np.exp(log_share(logs))
        return np.stack([np.bincount(dev_clip, each[:, i], count) for i in range(6)], 1) / np.bincount(dev_clip, minlength=count)[:, None]

    def report(name, parts):
        """Print this choice alone and together with the first part."""
        second = shares(parts)
        both = np.exp((np.log(first + 1e-9) + np.log(second + 1e-9)) / 2)
        for label, value in (("alone", second), ("together", both)):
            scores = summary(dev, value)
            print(name, label, json.dumps(scores), "average", round(float(np.mean(list(scores.values()))), 3), flush=True)

    present = torch.load(old / "second.pt")
    report("present", [(present["weight"][k].numpy(), present["bias"][k].numpy()) for k in range(2)])
    size = train.groupby(["source", "emotion"])["clip"].transform("size")
    for name, (share, hold) in CHOICES.items():
        if len(sys.argv) > 4 and name not in sys.argv[4]:
            continue
        weights = (train.source.map(share) / size).to_numpy()
        parts = []
        for k in range(2):
            middle, spread = x[:, k].mean(0), x[:, k].std(0) + 1e-6
            w, b = fit((x[:, k] - middle) / spread, answers_for(train, 0.5), weights, hold)
            parts.append((w / spread, b - (w * middle / spread).sum(1)))
        torch.save({"weight": torch.tensor(np.stack([w for w, _ in parts]), dtype=torch.float32),
                    "bias": torch.tensor(np.stack([b for _, b in parts]), dtype=torch.float32)}, work / f"second_{name}.pt")
        report(name, parts)


if __name__ == "__main__":
    main()
