"""Report the accuracy of that first model.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

from ana import *

o = np.load("old_head.npy")
o = np.exp(o - o.max(1, keepdims=True))
o /= o.sum(1, keepdims=True)
P = np.zeros((len(sel), 6))
P[n:] = np.c_[o[:, 0], o[:, 2], o[:, 3], o[:, 4], o[:, 5] + o[:, 1], o[:, 6]]
for k, v in report(P).items():
    print(k, v)
