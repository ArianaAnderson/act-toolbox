#!/bin/bash
# Train both final models, one after the other.
# Exploratory: kept as a record of how the final models were chosen, not needed
# to use or retrain them. See README.md in this folder.

while [ ! -e c13done ]; do sleep 3; done
python3 - <<'P'
import numpy as np
from dev import rest,n
A=np.load('cat_mean.npy',mmap_mode='r');R=np.load('catR_mean.npy',mmap_mode='r');M=np.load('catM_mean.npy',mmap_mode='r')
np.save('final/second_features.npy',np.stack([np.r_[A[:n,l],R[:,l],M[:,l]].astype('float32') for l in(7,10)]))
P
python3 ../train_second.py ../crema/wav meldtr/train final && echo second ok
python3 ../train_affect.py ../crema/wav meldtr/train final && echo first ok
touch findone
