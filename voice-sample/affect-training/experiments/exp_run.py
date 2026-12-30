"""Write that file, then make it smaller.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import sys
from net_export import *
import soundfile as sf
from onnxruntime.quantization import quantize_dynamic, QuantType

pt, out = sys.argv[1:]
sd = torch.load(pt, map_location="cpu")
enc = WhisperModel.from_pretrained("openai/whisper-small.en").encoder.eval()
fe = WhisperFeatureExtractor.from_pretrained("openai/whisper-small.en")
for i in range(4):
    enc.layers[4 + i].load_state_dict(
        {
            k[len(f"layers.{i}.") :]: v
            for k, v in sd.items()
            if k.startswith(f"layers.{i}.")
        }
    )
g = lambda f: np.stack([sd[f(i)].double().numpy() for i in range(5)])
m = Full(
    enc,
    fe,
    g(lambda i: f"norm.{i}.running_mean"),
    np.sqrt(g(lambda i: f"norm.{i}.running_var") + 1e-5),
    g(lambda i: f"heads.{i}.weight"),
    g(lambda i: f"heads.{i}.bias"),
    4,
).eval()
x = torch.randn(1, 40000) * 0.1
# mel check
torch.onnx.export(
    m,
    (x,),
    out + "_fp32.onnx",
    input_names=["input_values"],
    output_names=["logits"],
    dynamic_axes={"input_values": {0: "b", 1: "t"}, "logits": {0: "b"}},
    opset_version=17,
    dynamo=False,
)
quantize_dynamic(
    out + "_fp32.onnx",
    out + "_q8.onnx",
    op_types_to_quantize=["MatMul"],
    weight_type=QuantType.QInt8,
    per_channel=False,
)
