"""Train the emotion model by fine-tuning the listening half of Whisper.

    python3 train_affect.py CREMA_FOLDER MELD_FOLDER WORK_FOLDER

CREMA_FOLDER holds the CREMA-D .wav files. MELD_FOLDER holds the MELD training
.flac files. WORK_FOLDER receives large working files and the trained model,
affect.pt. Keep it outside this repository. Allow about 2 hours on 2 processor
cores; no graphics card is needed.

How it works
  1. Whisper turns sound into 12 layers of numbers. The early layers describe
     sound, and the later ones describe words. Emotion is clearest in the
     middle, so only the first 8 layers are used.
  2. Layers 1 to 4 stay as they are. Their output is saved once, for speed.
  3. Five small classifiers, one after each of layers 4 to 8, guess the
     emotion. Their average is the answer, which is steadier than any one.
  4. Layers 5 to 8 and the classifiers are then trained together.

The 19 CREMA-D test speakers are not in training_clips.csv.
"""
import csv
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from sklearn.linear_model import LogisticRegression
from transformers import WhisperFeatureExtractor, WhisperModel

from affect_data import EMOTIONS, HERE, MAX_SECONDS, SAMPLE_RATE, WHISPER, read_audio

FIRST = 4               # first layer with a classifier
LAST = 8                # last layer used
EPOCHS = 3              # times through the training clips
LEARNING_RATE = 2e-5    # small, so Whisper's knowledge is adjusted, not erased
BATCH = 16              # clips per training step
WIDTH = 768             # numbers per moment of sound in this size of Whisper


def layer_output(result):
    """Some versions of the library return a layer's output inside a tuple."""
    return result[0] if isinstance(result, tuple) else result


def save_early_layers(files, folder):
    """Run layers 1 to 4 once for every clip. Skipped if already done.

    Clips have different lengths, so they are stored end to end in one file,
    with the lengths in another.
    """
    data, sizes = folder / "frames.bin", folder / "lengths.npy"
    if not sizes.exists():
        encoder = WhisperModel.from_pretrained(WHISPER).encoder.eval()
        prepare = WhisperFeatureExtractor.from_pretrained(WHISPER)
        lengths = []
        with open(data, "wb") as out, torch.no_grad():
            for number, file in enumerate(files):
                audio = read_audio(file)
                # Whisper normally pads to 30 seconds. Keep only the real sound.
                steps = 2 * int(np.ceil(len(audio) / 320))
                mel = prepare(audio, sampling_rate=SAMPLE_RATE, return_tensors="pt").input_features[:, :, :steps]
                x = F.gelu(encoder.conv2(F.gelu(encoder.conv1(mel)))).permute(0, 2, 1)
                x = x + encoder.embed_positions.weight[: x.shape[1]]
                for layer in encoder.layers[:FIRST]:
                    x = layer_output(layer(x, None))
                out.write(x[0].numpy().astype("float16").tobytes())
                lengths.append(x.shape[1])
                if number % 500 == 0:
                    print("early layers", number, "of", len(files), flush=True)
        np.save(sizes, lengths)
    ends = np.r_[0, np.cumsum(np.load(sizes))]
    return np.memmap(data, "float16", "r", shape=(int(ends[-1]), WIDTH)), ends


class AffectNet(nn.Module):
    """Whisper layers 5 to 8, with a classifier before the first and after each."""

    def __init__(self):
        """Copy Whisper's layers 5 to 8 and add new, untrained classifiers."""
        super().__init__()
        count = LAST - FIRST + 1
        self.layers = nn.ModuleList(WhisperModel.from_pretrained(WHISPER).encoder.layers[FIRST:LAST])
        # Puts every number on the same scale. Set once, then left alone.
        self.norm = nn.ModuleList(nn.BatchNorm1d(WIDTH, affine=False, momentum=None) for _ in range(count))
        self.heads = nn.ModuleList(nn.Linear(WIDTH, len(EMOTIONS)) for _ in range(count))
        self.drop = nn.Dropout(0.2)

    def averages(self, x, lengths):
        """Average over time after each layer, ignoring padding."""
        steps = x.shape[1]
        real = torch.arange(steps)[None] < lengths[:, None]
        ignore = torch.zeros(len(lengths), 1, 1, steps).masked_fill(~real[:, None, None], -1e9)
        average = lambda value: (value * real[..., None]).sum(1) / lengths[:, None]
        results = [average(x)]
        for layer in self.layers:
            x = layer_output(layer(x, ignore))
            results.append(average(x))
        return results

    def forward(self, x, lengths):
        """One set of six scores from each classifier."""
        return [head(self.drop(norm(value))) for head, norm, value in zip(self.heads, self.norm, self.averages(x, lengths))]


def clip_weights(emotions, sources):
    """Give each emotion in each data set the same total say.

    Without this, common emotions and the larger data set would dominate.
    """
    weights = np.zeros(len(emotions))
    for source in set(sources):
        for emotion in EMOTIONS:
            rows = (sources == source) & (emotions == emotion)
            weights[rows] = 1 / max(1, rows.sum())
    return weights * len(weights) / weights.sum()


def main():
    """Load the clips, start the classifiers, train, and save affect.pt."""
    crema, meld, work = map(Path, sys.argv[1:4])
    work.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(0)
    random = np.random.default_rng(0)

    clips = list(csv.DictReader(open(HERE / "training_clips.csv")))
    files = [(crema / (c["clip"] + ".wav")) if c["source"] == "crema" else (meld / (c["clip"] + ".flac")) for c in clips]
    emotions = np.array([c["emotion"] for c in clips])
    weights = clip_weights(emotions, np.array([c["source"] for c in clips]))
    answers = np.array([EMOTIONS.index(e) for e in emotions])
    frames, ends = save_early_layers(files, work)
    lengths = np.diff(ends)

    def batch(rows):
        """Clips side by side, with short ones padded to the longest."""
        parts = [torch.from_numpy(np.asarray(frames[ends[i]:ends[i + 1]], "float32")) for i in rows]
        return nn.utils.rnn.pad_sequence(parts, batch_first=True), torch.tensor(lengths[rows])

    net = AffectNet()

    # Start the classifiers from a good answer: a logistic regression on
    # Whisper as it is, before any fine-tuning.
    net.eval()
    order = np.argsort(lengths)  # similar lengths together, so less padding
    features = np.zeros((LAST - FIRST + 1, len(clips), WIDTH), "float32")
    with torch.no_grad():
        for i in range(0, len(order), 24):
            rows = order[i:i + 24]
            for k, value in enumerate(net.averages(*batch(rows))):
                features[k, rows] = value.numpy()
        for k, x in enumerate(features):
            middle, spread = x.mean(0), x.std(0) + 1e-6
            start = LogisticRegression(C=3e-4, max_iter=250).fit((x - middle) / spread, answers, sample_weight=weights)
            net.norm[k].running_mean[:] = torch.tensor(middle)
            net.norm[k].running_var[:] = torch.tensor(spread ** 2)
            net.heads[k].weight[:] = torch.tensor(start.coef_)
            net.heads[k].bias[:] = torch.tensor(start.intercept_)
    del features
    print("classifiers started", flush=True)

    # No single clip may count more than 4 times the average.
    weights = np.clip(weights, 0, 4)
    total = EPOCHS * int(np.ceil(len(clips) / BATCH))
    optimizer = torch.optim.AdamW([
        {"params": net.layers.parameters(), "lr": LEARNING_RATE},
        {"params": net.heads.parameters(), "lr": LEARNING_RATE * 5},
    ], weight_decay=0.05)
    # Warm up over 100 steps, then slow down steadily.
    schedule = torch.optim.lr_scheduler.LambdaLR(optimizer, lambda s: min(1, (s + 1) / 100) * max(0.02, 1 - s / total))

    step, began = 0, time.time()
    for epoch in range(EPOCHS):
        # Shuffle, then group clips of similar length to save time.
        mixed, batches = random.permutation(len(clips)), []
        for i in range(0, len(mixed), BATCH * 20):
            group = mixed[i:i + BATCH * 20]
            group = group[np.argsort(lengths[group])]
            parts = [group[j:j + BATCH] for j in range(0, len(group), BATCH)]
            random.shuffle(parts)
            batches += parts
        net.train()
        for norm in net.norm:
            norm.eval()
        for rows in batches:
            x, sizes = batch(rows)
            # Blank a random stretch, so no single moment decides the answer.
            for i, size in enumerate(sizes.tolist()):
                gap = int(size * 0.15 * random.random())
                at = random.integers(0, size - gap)
                x[i, at:at + gap] = 0
            target = torch.tensor(answers[rows])
            say = torch.tensor(weights[rows], dtype=torch.float32)
            # Label smoothing keeps the model from becoming overconfident.
            loss = sum((F.cross_entropy(guess, target, reduction="none", label_smoothing=0.1) * say).mean() for guess in net(x, sizes))
            optimizer.zero_grad()
            (loss / len(net.heads)).backward()
            nn.utils.clip_grad_norm_(net.parameters(), 1)
            optimizer.step()
            schedule.step()
            step += 1
            if step % 100 == 0:
                print(f"step {step} of {total}, {time.time() - began:.0f} s", flush=True)
        torch.save(net.state_dict(), work / "affect.pt")
        print("finished pass", epoch + 1, flush=True)


if __name__ == "__main__":
    main()
