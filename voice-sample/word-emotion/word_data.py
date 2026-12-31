"""Gather the text used to train and test the words model.

    python3 word_data.py WORK_FOLDER

Needs: pip install pandas pyarrow requests audb

Writes WORK_FOLDER/texts.csv: text, emotion, source, split, group. Keep that
folder outside this repository; several sources forbid sharing copies.
WORK_FOLDER/tested.txt must list the CMU-MOSEI videos used in earlier tests.
They are left out everywhere.

Splits
    train   used for training
    dev     used to choose settings; held-out parts of the training sources
    test    scored once, at the end

group says which texts belong together (one writer, video, or conversation), so
no group is in two splits, and intervals can resample whole groups.
"""
import io
import sys
import tarfile
import zipfile
from pathlib import Path

import audb
import numpy as np
import pandas as pd
import requests

HUB = "https://huggingface.co/api/datasets/"
MELD = "https://raw.githubusercontent.com/declare-lab/MELD/master/data/MELD/"
EMPATHETIC = "https://dl.fbaipublicfiles.com/parlai/empatheticdialogues/empatheticdialogues.tar.gz"
ENVENT = "https://www.romanklinger.de/data-sets/crowd-enVent2023.zip"

# Each source has its own names. Anything not listed is left out as unclear.
EMPATHETIC_NAMES = {
    "anger": "angry annoyed furious", "disgust": "disgusted", "fear": "afraid terrified anxious apprehensive",
    "happiness": "joyful excited grateful content proud", "surprise": "surprised",
    "sadness": "sad devastated lonely disappointed ashamed embarrassed guilty",
}
ENVENT_NAMES = {
    "anger": "anger", "disgust": "disgust", "fear": "fear", "happiness": "joy pride relief",
    "sadness": "sadness guilt shame", "surprise": "surprise", "neutral": "no-emotion",
}
# The grouping published with GoEmotions, also used by the first version
GO_NAMES = {
    "anger": "anger annoyance disapproval", "disgust": "disgust", "fear": "fear nervousness",
    "happiness": "joy amusement approval excitement gratitude love optimism relief pride admiration desire caring",
    "sadness": "sadness disappointment embarrassment grief remorse",
    "surprise": "surprise realization confusion curiosity", "neutral": "neutral",
}
GO_ORDER = ("admiration amusement anger annoyance approval caring confusion curiosity desire disappointment "
            "disapproval disgust embarrassment excitement fear gratitude grief joy love nervousness optimism "
            "pride realization relief remorse sadness surprise neutral").split()


def flip(names):
    """From {emotion: "a b"} to {"a": emotion, "b": emotion}."""
    return {word: emotion for emotion, words in names.items() for word in words.split()}


def download(url):
    """The bytes at an address."""
    reply = requests.get(url, timeout=300)
    reply.raise_for_status()
    return io.BytesIO(reply.content)


def empathetic():
    """EmpatheticDialogues: the description that opened each conversation."""
    parts = []
    with tarfile.open(fileobj=download(EMPATHETIC)) as archive:
        for name, split in {"train": "train", "valid": "dev"}.items():
            table = pd.read_csv(archive.extractfile(f"empatheticdialogues/{name}.csv"), on_bad_lines="skip")
            table = table.drop_duplicates("conv_id")
            parts.append(pd.DataFrame({
                "text": table.prompt.str.replace("_comma_", ","), "emotion": table.context.map(flip(EMPATHETIC_NAMES)),
                "source": "empathetic", "split": split, "group": table.speaker_idx.astype(str)}))
    return pd.concat(parts)


def envent():
    """crowd-enVENT: 20% of writers for the final test, 10% for choices."""
    archive = zipfile.ZipFile(download(ENVENT))
    name = next(n for n in archive.namelist() if n.endswith("generation.tsv") and "MACOSX" not in n)
    table = pd.read_csv(archive.open(name), sep="\t")
    writers = np.random.default_rng(0).permutation(np.sort(table.prolific_id.unique()))
    fifth, tenth = len(writers) // 5, len(writers) // 10
    split = {w: "test" if i < fifth else "dev" if i < fifth + tenth else "train" for i, w in enumerate(writers)}
    out = pd.DataFrame({"text": table.generated_text, "emotion": table.emotion.map(flip(ENVENT_NAMES)),
                        "source": "envent", "split": table.prolific_id.map(split), "group": table.prolific_id,
                        "asked": table.emotion, "hidden": table.hidden_emo_text})
    # Shame and guilt train sadness, but are not tested: the website does not
    # report them. ISEAR was treated the same way before.
    return out[~((out.split != "train") & out.asked.isin(["shame", "guilt"]))]


def goemotions():
    """GoEmotions: Reddit comments given one feeling."""
    parts = []
    for name, split in {"train": "train", "validation": "dev"}.items():
        table = pd.read_parquet(download(HUB + f"google-research-datasets/go_emotions/parquet/simplified/{name}/0.parquet"))
        table = table[table.labels.str.len() == 1]
        names = table.labels.str[0].map(lambda i: GO_ORDER[i])
        parts.append(pd.DataFrame({"text": table.text, "emotion": names.map(flip(GO_NAMES)), "source": "goemotions",
                                   "split": split, "group": table.id}))
    return pd.concat(parts)


def mosei(tested):
    """CMU-MOSEI: what people said in YouTube videos.

    One in ten training videos is kept out for choices.
    """
    database = audb.load("cmu-mosei", version="1.2.4", only_metadata=True, full_path=False, verbose=False)
    table = database["emotion"].get()
    words = database["transcription"].get()
    table["text"] = words.reindex(table.index).iloc[:, 0].astype(str)
    table = table.reset_index()
    split = {file: name for name in ("train", "test") for file in database[name].files}
    table["group"] = table.file.str.split("/").str[-1].str[:-4]
    table["split"] = table.file.map(split)
    table = table[table.split.notna() & ~table.group.isin(tested)]
    names = ["anger", "disgust", "fear", "happiness", "sadness", "surprise"]
    ratings = table[names].to_numpy(float)
    top = ratings.max(1)
    one = (ratings == top[:, None]).sum(1) == 1
    table["emotion"] = np.where(top == 0, "neutral", np.where(one, np.array(names)[ratings.argmax(1)], ""))
    videos = np.sort(table.group[table.split == "train"].unique())
    held = set(np.random.default_rng(0).permutation(videos)[: len(videos) // 10])
    table.loc[table.group.isin(held), "split"] = "dev"
    return table[table.emotion != ""][["text", "emotion", "split", "group"]].assign(source="mosei")


def meld():
    """MELD: lines from the TV show Friends."""
    parts = []
    for name, split in {"train": "train", "dev": "dev", "test": "check"}.items():
        table = pd.read_csv(MELD + f"{name}_sent_emo.csv")
        parts.append(pd.DataFrame({"text": table.Utterance.str.replace("\u2019", "'").str.replace("\x92", "'"),
                                   "emotion": table.Emotion.replace("joy", "happiness"), "source": "meld",
                                   "split": split, "group": table.Dialogue_ID.astype(str)}))
    return pd.concat(parts)


def brighter():
    """BRIGHTER, English: a new test. Texts with one emotion or none."""
    table = pd.read_parquet(download(HUB + "brighter-dataset/BRIGHTER-emotion-categories/parquet/eng/test/0.parquet"))
    names = ["anger", "fear", "joy", "sadness", "surprise"]
    count = table[names].sum(axis=1)
    table["emotion"] = np.where(count == 0, "neutral", table[names].idxmax(axis=1))
    table = table[count <= 1]
    return pd.DataFrame({"text": table.text, "emotion": table.emotion.replace("joy", "happiness"),
                         "source": "brighter", "split": "test", "group": table.id})


def isear():
    """ISEAR: times people felt an emotion. Used before, so only a check."""
    table = pd.read_csv(download("https://huggingface.co/datasets/gsri-18/ISEAR-dataset-complete/resolve/main/ISEAR_dataset_complete.csv"))
    table = table.dropna(subset=["content"])
    table["text"] = table.content.str.split().str.join(" ")
    table["emotion"] = table.emotion.str.strip().replace("joy", "happiness")
    table = table[table.emotion.isin(["anger", "disgust", "fear", "happiness", "sadness"])]
    table = table[table.text.str.split().str.len() >= 5].drop_duplicates("text")
    return table[["text", "emotion"]].assign(source="isear", split="check", group=np.arange(len(table)).astype(str))


def main():
    """Join the sources, remove test texts from training, and count."""
    work = Path(sys.argv[1])
    tested = set((work / "tested.txt").read_text().split())
    table = pd.concat([empathetic(), envent(), goemotions(), mosei(tested), meld(), brighter(), isear()])
    table = table.dropna(subset=["text", "emotion"])
    table["text"] = table.text.str.split().str.join(" ")
    table = table[table.text.str.contains("[A-Za-z]")]
    plain = table.text.str.lower().str.replace("[^a-z0-9]", "", regex=True)
    # A text in a test set must not also be in training or used for choices.
    late = table.split.isin(["test", "check"])
    table = table[late | ~plain.isin(set(plain[late & (plain.str.len() > 15)]))]
    table = table[~((table.split != "check") & table.duplicated(["text", "source", "split"]))]
    table.to_csv(work / "texts.csv", index=False)
    print(table.groupby(["split", "source", "emotion"]).size().unstack(fill_value=0).to_string())


if __name__ == "__main__":
    main()
