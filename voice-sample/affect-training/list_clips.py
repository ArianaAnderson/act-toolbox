"""List the clips to measure for the second part of the retrained model.

    python3 list_clips.py CREMA_FOLDER MELD_FOLDER WORK_FOLDER DEV_CSV

Writes WORK_FOLDER/second_list.csv: every development clip first, then the new
training clips. choose_second.py relies on that order. The older training clips
are left out, because train_second.py already measured them.
"""
import sys
from pathlib import Path

import pandas as pd

from retrain_affect import all_clips, dev_table


def main():
    """Join the two lists and save them."""
    crema, meld, work, listing = map(Path, sys.argv[1:5])
    train, natural = all_clips(crema, meld, work)
    new = train[train.source.isin(["mosei", "ears"])]
    both = pd.concat([dev_table(listing, natural).assign(k="dev"), new.assign(k="train")])
    both[["path", "k", "emotion", "set", "source", "clip"]].to_csv(work / "second_list.csv", index=False)
    print(both.k.value_counts().to_string())


if __name__ == "__main__":
    main()
