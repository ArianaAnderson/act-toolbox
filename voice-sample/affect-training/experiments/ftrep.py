"""Report the accuracy of a fine-tuned model.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

from ana import *
import sys

P = np.zeros((len(sel), 6))
v = np.load(sys.argv[1])
print(v.shape)
P[n:] = v[: len(sel) - n]
for k, x in report(np.exp(P)).items():
    print(k, x)
