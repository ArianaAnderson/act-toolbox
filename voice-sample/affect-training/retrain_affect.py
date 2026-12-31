"""Retrain the first part of the emotion model with natural speech added.

    python3 retrain_affect.py CREMA_FOLDER MELD_FOLDER WORK_FOLDER DEV_CSV START.pt NAME
        [--steps 3000] [--rate 2e-5] [--shares crema=.25,...] [--soft 0.5]

WORK_FOLDER holds clips.csv and audio/ from get_natural_speech.py. START.pt is
the present model (affect.pt from train_affect.py). DEV_CSV lists development
clips, with columns set, emotion, path. The result is WORK_FOLDER/NAME.pt.

What is new, compared with train_affect.py
  - CMU-MOSEI (YouTube videos) and EARS (improvised speech) join CREMA-D and MELD.
  - It starts from the present model instead of from Whisper.
  - Clips are drawn at random: first by data set, then by emotion within it. So
    no data set and no emotion can dominate.
  - A random 5 seconds is used from longer clips, at a random loudness.
  - CMU-MOSEI raters often marked several emotions. With --soft, part of the
    answer is shared among them in proportion to the ratings.
  - Whisper's first layers run as needed, instead of filling 5 GB of disk.
Test clips are never opened here.
"""
import argparse
import json
import time
import zlib
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from transformers import WhisperFeatureExtractor, WhisperModel

from affect_data import EMOTIONS, HERE, SAMPLE_RATE, WHISPER, read_audio, score
from train_affect import FIRST, AffectNet, layer_output

SECONDS = 5            # longest stretch of a training clip used at once
PIECE = 8              # development clips are read in pieces, as on the website
SHARES = "crema=.25,meld=.25,mosei=.35,ears=.15"
RATINGS = {"anger": 0, "disgust": 1, "fear": 2, "happiness": 3, "sadness": 5}


def held_out(video):
    """True for about 15% of CMU-MOSEI training videos, kept for choices.

    Its own development split has only 10 fear clips, too few to choose by.
    """
    return zlib.crc32(video.encode()) % 100 < 15


def all_clips(crema, meld, work):
    """Training clips, and natural clips kept for choices, with their paths."""
    old = pd.read_csv(HERE / "training_clips.csv")
    old["path"] = [str(crema / (c + ".wav")) if s == "crema" else str(meld / (c + ".flac")) for c, s in zip(old["clip"], old.source)]
    new = pd.read_csv(work / "clips.csv", dtype={"group": str})
    new["path"] = [str(work / "audio" / (c + ".flac")) for c in new["clip"]]
    held = (new.source == "mosei") & (new.split == "train") & new.group.map(held_out)
    new.loc[held, "split"] = "dev"
    old["split"] = "train"
    table = pd.concat([old, new], ignore_index=True)
    return table[table.split == "train"].reset_index(drop=True), table[table.split == "dev"].reset_index(drop=True)


def answers_for(table, soft):
    """What the model should say for each clip: six numbers that add to 1."""
    out = np.zeros((len(table), len(EMOTIONS)), "float32")
    out[np.arange(len(table)), [EMOTIONS.index(e) for e in table.emotion]] = 1
    if soft:
        rated = table[list(RATINGS)].fillna(0).to_numpy("float32")
        some = rated.sum(1) > 0
        shared = np.zeros_like(out)
        shared[:, list(RATINGS.values())] = rated
        out[some] = (1 - soft) * out[some] + soft * shared[some] / rated[some].sum(1, keepdims=True)
    return out


class Early:
    """Sound to the output of Whisper's first four layers, which stay fixed."""

    def __init__(self):
        """Load Whisper once."""
        self.encoder = WhisperModel.from_pretrained(WHISPER).encoder.eval()
        self.encoder.layers = self.encoder.layers[:FIRST]
        self.prepare = WhisperFeatureExtractor.from_pretrained(WHISPER)

    @torch.no_grad()
    def __call__(self, sounds):
        """Several clips at once, short ones padded. Returns frames, lengths."""
        lengths = torch.tensor([int(np.ceil(len(s) / 320)) for s in sounds])
        most = int(lengths.max())
        mel = torch.zeros(len(sounds), 80, 2 * most)
        for i, sound in enumerate(sounds):
            steps = 2 * int(lengths[i])
            # Prepared one at a time: the darkest level depends on the clip.
            mel[i, :, :steps] = self.prepare(sound, sampling_rate=SAMPLE_RATE, return_tensors="pt").input_features[0, :, :steps]
        x = F.gelu(self.encoder.conv2(F.gelu(self.encoder.conv1(mel)))).permute(0, 2, 1)
        x = x + self.encoder.embed_positions.weight[:most]
        ignore = torch.zeros(len(sounds), 1, 1, most).masked_fill((torch.arange(most)[None] >= lengths[:, None])[:, None, None], -1e9)
        for layer in self.encoder.layers:
            x = layer_output(layer(x, ignore))
        return x.clone(), lengths


@torch.no_grad()
def dev_scores(net, early, dev):
    """Balanced accuracy on each development set, reading 8 seconds at a time."""
    net.eval()
    pieces = []
    for row, path in enumerate(dev.path):
        sound = read_audio(path, 60)
        size = PIECE * SAMPLE_RATE
        parts = [sound[i:i + size] for i in range(0, len(sound), size)]
        pieces += [(row, p) for p in parts if len(p) >= 2 * SAMPLE_RATE] or [(row, parts[0])]
    pieces.sort(key=lambda item: len(item[1]))
    total, count = np.zeros((len(dev), len(EMOTIONS))), np.zeros(len(dev))
    for i in range(0, len(pieces), 16):
        group = pieces[i:i + 16]
        guesses = net(*early([p for _, p in group]))
        log = torch.stack([F.log_softmax(g, -1) for g in guesses]).mean(0).softmax(-1).numpy()
        for (row, _), value in zip(group, log):
            total[row] += value
            count[row] += 1
    shares = total / count[:, None]
    return summary(dev, shares), shares


def summary(dev, shares):
    """Balanced accuracy for each set, choosing among the emotions it has."""
    out = {}
    for name in sorted(set(dev.set)):
        rows = np.flatnonzero(dev.set == name)
        truth = dev.emotion.to_numpy()[rows]
        allowed = [i for i, e in enumerate(EMOTIONS) if e in set(truth)]
        out[name] = score(truth, np.array(EMOTIONS)[allowed][shares[rows][:, allowed].argmax(1)])["balanced_accuracy"]
    return out


def dev_table(listing, natural):
    """Up to 300 clips from each older set, and all of the natural ones."""
    old = pd.read_csv(listing)
    old = old[old.set.isin(["rav", "jl", "meld"])]
    old = old.groupby("set", group_keys=False).sample(frac=1, random_state=0).groupby("set").head(300)
    old["path"] = [str((Path(listing).parent / p).resolve()) for p in old.path]
    natural = natural.assign(set=natural.source)
    # No more than 80 clips of one emotion from CMU-MOSEI, to save time
    natural = natural.sample(frac=1, random_state=0).groupby(["set", "emotion"]).head(80)
    return pd.concat([old, natural])[["set", "emotion", "path"]].reset_index(drop=True)


def main():
    """Train once with the chosen settings, then score development clips."""
    ask = argparse.ArgumentParser()
    for name in ("crema", "meld", "work", "dev", "start"):
        ask.add_argument(name, type=Path)
    ask.add_argument("name")
    ask.add_argument("--steps", type=int, default=3000)
    ask.add_argument("--rate", type=float, default=2e-5)
    ask.add_argument("--shares", default=SHARES)
    ask.add_argument("--soft", type=float, default=0.5)
    ask.add_argument("--batch", type=int, default=16)
    setting = ask.parse_args()
    torch.manual_seed(0)
    random = np.random.default_rng(0)

    train, natural = all_clips(setting.crema, setting.meld, setting.work)
    dev = dev_table(setting.dev, natural)
    print(train.groupby(["source", "emotion"]).size().unstack().to_string(), flush=True)
    early, net = Early(), AffectNet()
    net.load_state_dict(torch.load(setting.start, map_location="cpu"))
    print("before", dev_scores(net, early, dev)[0], flush=True)
    if not setting.steps:
        return

    share = {k: float(v) for k, v in (part.split("=") for part in setting.shares.split(","))}
    size = train.groupby(["source", "emotion"])["clip"].transform("size")
    chance = train.source.map(share) / size   # each emotion equal within a source
    chance = np.minimum(chance, 6 * chance.mean())   # but no clip over and over
    drawn = random.choice(len(train), setting.steps * setting.batch, p=chance / chance.sum())
    targets = torch.tensor(answers_for(train, setting.soft))

    optimizer = torch.optim.AdamW([
        {"params": net.layers.parameters(), "lr": setting.rate},
        {"params": net.heads.parameters(), "lr": setting.rate * 5},
    ], weight_decay=0.05)
    schedule = torch.optim.lr_scheduler.LambdaLR(
        optimizer, lambda s: min(1, (s + 1) / 100) * max(0.02, 1 - s / setting.steps))
    began, total = time.time(), 0
    for step in range(1, setting.steps + 1):
        rows = drawn[(step - 1) * setting.batch: step * setting.batch]
        sounds = []
        for row in rows:
            sound = read_audio(train.path[row], 15)
            spare = len(sound) - SECONDS * SAMPLE_RATE
            if spare > 0:
                at = random.integers(0, spare)
                sound = sound[at: at + SECONDS * SAMPLE_RATE]
            sounds.append(sound * float(10 ** random.uniform(-0.4, 0.2)))
        x, lengths = early(sounds)
        # Blank a random stretch, so no single moment decides the answer.
        for i, length in enumerate(lengths.tolist()):
            gap = int(length * 0.15 * random.random())
            at = random.integers(0, length - gap)
            x[i, at:at + gap] = 0
        net.train()
        for norm in net.norm:
            norm.eval()
        loss = sum(F.cross_entropy(guess, targets[rows], label_smoothing=0.1) for guess in net(x, lengths)) / len(net.heads)
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(), 1)
        optimizer.step()
        schedule.step()
        total += loss.item()
        if step % 100 == 0:
            print(step, "loss", round(total / 100, 3), "minutes", round((time.time() - began) / 60, 1), flush=True)
            total = 0
        if step % 1000 == 0 or step == setting.steps:
            print("dev", step, dev_scores(net, early, dev)[0], flush=True)
            torch.save(net.state_dict(), setting.work / f"{setting.name}.pt")
    print(json.dumps({k: str(v) for k, v in vars(setting).items() if k in ("name", "steps", "rate", "shares", "soft", "batch")}))


if __name__ == "__main__":
    main()
