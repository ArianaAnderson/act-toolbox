"""Export the first of the two final models.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys

sys.path.insert(0, "..")
from export_affect import *

net = AffectNet()
net.load_state_dict(torch.load(sys.argv[1], map_location="cpu"))
package(
    FirstPart(net.eval()),
    Path("final/first_full.onnx"),
    MODELS / "whisper-v1/onnx/model_quantized.onnx",
)
