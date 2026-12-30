"""Run the emotion model this website used first, for comparison.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import numpy as np, onnxruntime as ort, time
from huggingface_hub import hf_hub_download
import soundfile as sf, json
from scipy.signal import resample_poly
from math import gcd

r = "onnx-community/Speech-Emotion-Classification-ONNX"
s = ort.InferenceSession(hf_hub_download(r, "onnx/model_quantized.onnx"))
cfg = json.load(open(hf_hub_download(r, "config.json")))
pre = json.load(open(hf_hub_download(r, "preprocessor_config.json")))
print(cfg["id2label"], pre)
held = set(
    map(str, json.load(open("../../arousal-model/results.json"))["test_actor_ids"])
)
fs = [l.strip() for l in open("held.txt")]
out = []
for i, f in enumerate(fs):
    x, sr = sf.read(f, dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    if sr != 16000:
        g = gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype("float32")
    x = x[:240000]
    if pre.get("do_normalize"):
        x = (x - x.mean()) / np.sqrt(x.var() + 1e-7)
    if len(x) < 1600:
        x = np.pad(x, (0, 1600 - len(x)))
    out.append(s.run(None, {"input_values": x[None].astype("float32")})[0][0])
    if i % 300 == 0:
        print(i, flush=True)
np.save("old_head.npy", np.array(out))
open("old.txt", "w").write("\n".join(fs))
json.dump(cfg["id2label"], open("old_labels.json", "w"))
