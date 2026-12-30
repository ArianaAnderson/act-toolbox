"""Draw how one sentence becomes numbers, for docs/AFFECT_PAPER.md.

    python3 paper_example.py CREMA_FOLDER

One CREMA-D test actor says the same sentence in anger and in sadness. For each:
the sound wave, then the spectrogram Whisper is given (part 1). The clips were
picked as an illustration; they are not evidence of accuracy.
Writes ../../docs/figures/affect-features.png. The picture holds no sound.
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")  # draw to a file, without a screen
import matplotlib.pyplot as plt
import numpy as np
from transformers import WhisperFeatureExtractor

from affect_data import HERE, SAMPLE_RATE, WHISPER, read_audio

CLIPS = {"Anger": "1014_IEO_ANG_HI", "Sadness": "1014_IEO_SAD_HI"}


def main():
    """Two columns, one for each emotion, on the same scales."""
    prepare = WhisperFeatureExtractor.from_pretrained(WHISPER)
    sounds = {name: read_audio(Path(sys.argv[1]) / (clip + ".wav")) for name, clip in CLIPS.items()}
    longest = max(map(len, sounds.values())) / SAMPLE_RATE
    loudest = max(np.abs(a).max() for a in sounds.values()) * 1.05
    plt.rcParams.update({"font.size": 10, "figure.dpi": 160})
    fig, axes = plt.subplots(2, 2, figsize=(9, 4.8), sharex=True, layout="constrained")
    for column, (name, audio) in enumerate(sounds.items()):
        # 100 slices a second, 80 pitch bands. Keep only the real sound
        slices = int(np.ceil(len(audio) / 160))
        picture = prepare(audio, sampling_rate=SAMPLE_RATE, return_tensors="np").input_features[0][:, :slices]
        axes[0, column].plot(np.arange(len(audio)) / SAMPLE_RATE, audio, color="#073363", lw=0.4)
        axes[0, column].set(title=name, ylim=(-loudest, loudest), xlim=(0, longest))
        image = axes[1, column].imshow(picture, origin="lower", aspect="auto", cmap="magma", extent=(0, len(audio) / SAMPLE_RATE, 0, 80), vmin=-1, vmax=1.5)
        axes[1, column].set(xlabel="Seconds", xlim=(0, longest))
    axes[0, 0].set_ylabel("Sound wave")
    axes[1, 0].set_ylabel("Mel band (low to high)")
    fig.colorbar(image, ax=axes[1], label="Energy (scaled log)")
    fig.savefig(HERE.parent.parent / "docs" / "figures" / "affect-features.png")


if __name__ == "__main__":
    main()
