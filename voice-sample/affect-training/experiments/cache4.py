"""Save Whisper's sound after layer 4, so fine-tuning in ft.py need not repeat it.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# cache whisper layer-4 frames (every clip, unpadded) for quick fine-tuning
import sys, numpy as np, torch, torch.nn.functional as F, soundfile as sf
from math import gcd
from scipy.signal import resample_poly
from transformers import WhisperModel, WhisperFeatureExtractor

torch.set_num_threads(2)
w = WhisperModel.from_pretrained("openai/whisper-small.en").encoder.eval()
fe = WhisperFeatureExtractor.from_pretrained("openai/whisper-small.en")
out = open(sys.argv[2] + ".bin", "wb")
lens = []
with torch.no_grad():
    for i, f in enumerate(l.strip() for l in open(sys.argv[1])):
        x, sr = sf.read(f, dtype="float32")
        x = x.mean(1) if x.ndim > 1 else x
        if sr != 16000:
            g = gcd(sr, 16000)
            x = resample_poly(x, 16000 // g, sr // g).astype("float32")
        x = x[: 16000 * 8]
        T = 2 * int(np.ceil(len(x) / 320))
        mel = fe(x, sampling_rate=16000, return_tensors="pt").input_features[:, :, :T]
        z = F.gelu(w.conv2(F.gelu(w.conv1(mel)))).permute(0, 2, 1)
        z = z + w.embed_positions.weight[: z.shape[1]]
        for l in w.layers[:4]:
            z = l(z, None)
            z = z[0] if isinstance(z, tuple) else z
        a = z[0].numpy().astype("float16")
        out.write(a.tobytes())
        lens.append(len(a))
        if i % 500 == 0:
            print(i, flush=True)
np.save(sys.argv[2] + "_len.npy", lens)
