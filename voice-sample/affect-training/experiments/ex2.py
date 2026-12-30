"""Export the second final model and check it.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys

sys.path.insert(0, "..")
from export_affect import *

w = Path("final")
s = MODELS / "wavlm-v1/onnx/model_quantized.onnx"
m = SecondPart(torch.load(w / "second.pt")).eval()
package(m, w / "second_full.onnx", s)
split(s)
import onnxruntime as o, time, csv
from affect_data import *

rows = list(csv.DictReader(open("testclips_path.csv")))[:4000:80]
q = o.InferenceSession(str(s))
A = []
C = []
for r in rows:
    x = read_audio(r["path"])
    A.append(m(torch.tensor(x)[None]).detach().numpy()[0])
    C.append(q.run(None, {"input_values": x[None]})[0][0])
A, C = map(np.array, (A, C))
print(
    "q8 diff",
    abs(A - C).mean(),
    abs(A - C).max(),
    "same",
    (A.argmax(1) == C.argmax(1)).mean(),
)
