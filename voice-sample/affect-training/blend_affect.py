"""Blend the present and retrained first part, and score development clips.

    python3 blend_affect.py CREMA_FOLDER MELD_FOLDER WORK_FOLDER DEV_CSV OLD.pt NEW.pt SHARE [SHARE ...]

SHARE is how much of the new model to use: 1 is all new, 0.5 is halfway. The two
have the same shape and the new one began as the old one, so their numbers can
simply be averaged. This often keeps more of what the old model knew.

Writes WORK_FOLDER/blend_SHARE.pt and dev_SHARE.npy, the shares given to each
development clip, which choose_second.py uses. Only development clips are read.
"""
import sys
from pathlib import Path

import numpy as np
import torch

from retrain_affect import Early, all_clips, dev_scores, dev_table
from train_affect import AffectNet


def main():
    """Try each share in turn."""
    crema, meld, work, listing, old, new = map(Path, sys.argv[1:7])
    dev = dev_table(listing, all_clips(crema, meld, work)[1])
    old, new = torch.load(old, map_location="cpu"), torch.load(new, map_location="cpu")
    early, net = Early(), AffectNet()
    for word in sys.argv[7:]:
        share = float(word)
        mixed = {k: old[k] + share * (new[k] - old[k]) if old[k].is_floating_point() else new[k] for k in new}
        net.load_state_dict(mixed)
        scores, shares = dev_scores(net, early, dev)
        torch.save(mixed, work / f"blend_{word}.pt")
        np.save(work / f"dev_{word}.npy", shares)
        print(word, scores, "average", round(float(np.mean(list(scores.values()))), 3), flush=True)


if __name__ == "__main__":
    main()
