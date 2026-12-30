"""The same as extract.py, but stops at layer 13 of the large model to save time.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# usage: extract.py MODEL LISTFILE OUTPREFIX ; pooled mean+std of every layer
import sys, time, numpy as np, torch, torch.nn.functional as F, soundfile as sf, os
from scipy.signal import resample_poly

torch.set_num_threads(2)
name, lst, out = sys.argv[1:]
files = [l.strip() for l in open(lst)]
from transformers import (
    AutoModel,
    WavLMModel,
    WavLMConfig,
    WhisperModel,
    WhisperFeatureExtractor,
    Wav2Vec2Model,
    Wav2Vec2Config,
)
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file

head = None


def audio(f):
    x, sr = sf.read(f, dtype="float32")
    if x.ndim > 1:
        x = x.mean(1)
    if sr != 16000:
        from math import gcd

        g = gcd(sr, 16000)
        x = resample_poly(x, 16000 // g, sr // g).astype("float32")
    return x[: 16000 * 15]


if name in ("cat", "att"):
    repo = "3loi/SER-Odyssey-Baseline-WavLM-" + (
        "Categorical" if name == "cat" else "Multi-Attributes"
    )
    sd = load_file(hf_hub_download(repo, "model.safetensors"))
    m = WavLMModel(WavLMConfig.from_pretrained("microsoft/wavlm-large"))
    s = {k[len("ssl_model.") :]: v for k, v in sd.items() if k.startswith("ssl_model.")}
    r = m.load_state_dict(s, strict=False)
    print("load", r, flush=True)
    m.encoder.layers = m.encoder.layers[:13]
    m.encoder.layer_norm = torch.nn.Identity()
    m.eval()
    h = {k: v for k, v in sd.items() if not k.startswith("ssl_model.")}
    print(list(h), flush=True)

    def head(x):
        a = torch.tanh(
            F.linear(
                x, h["pool_model.sap_linear.weight"], h["pool_model.sap_linear.bias"]
            )
        )
        w = F.softmax((a @ h["pool_model.attention"]).squeeze(-1), 0)[:, None]
        mu = (x * w).sum(0)
        rh = ((x * x * w).sum(0) - mu**2).clamp(min=1e-5).sqrt()
        z = torch.cat([mu, rh])
        z = F.linear(z, h["ser_model.fc.0.0.weight"], h["ser_model.fc.0.0.bias"])
        z = F.relu(
            F.layer_norm(
                z,
                (z.shape[0],),
                h["ser_model.fc.0.1.weight"],
                h["ser_model.fc.0.1.bias"],
            )
        )
        return F.linear(z, h["ser_model.out.0.weight"], h["ser_model.out.0.bias"])

    norm = lambda x: (x + 8.278621631819787e-05) / 0.08485510250851999
elif name == "whisper":
    w = WhisperModel.from_pretrained("openai/whisper-small.en").encoder.eval()
    fe = WhisperFeatureExtractor.from_pretrained("openai/whisper-small.en")
else:
    m = AutoModel.from_pretrained(name).eval()
    norm = lambda x: (x - x.mean()) / (x.std() + 1e-5)
M = S = H = None
t = time.time()
with torch.no_grad():
    for i, f in enumerate(files):
        x = audio(f)
        if name == "whisper":
            mel = fe(x, sampling_rate=16000, return_tensors="pt").input_features
            T = min(3000, 2 * int(np.ceil(len(x) / 320)))
            mel = mel[:, :, :T]
            z = F.gelu(w.conv2(F.gelu(w.conv1(mel)))).permute(0, 2, 1)
            z = z + w.embed_positions.weight[: z.shape[1]]
            hs = [z]
            for l in w.layers:
                z = l(z, None)
                z = z[0] if isinstance(z, tuple) else z
                hs.append(z)
            hs[-1] = w.layer_norm(z)
        else:
            hs = m(torch.tensor(norm(x))[None], output_hidden_states=True)
            last = hs.last_hidden_state
            hs = hs.hidden_states
        if M is None:
            shp = (len(files), len(hs), hs[0].shape[-1])
            M = np.lib.format.open_memmap(out + "_mean.npy", "w+", "float16", shp)
            S = np.lib.format.open_memmap(out + "_std.npy", "w+", "float16", shp)
        for j, q in enumerate(hs):
            M[i, j] = q[0].mean(0).numpy()
            S[i, j] = q[0].std(0).numpy()
        if False:
            o = head(last[0]).numpy()
            if H is None:
                H = np.zeros((len(files), len(o)), "float32")
            H[i] = o
        if i % 200 == 0:
            print(i, round(time.time() - t), flush=True)
if H is not None:
    np.save(out + "_head.npy", H)
print("done", time.time() - t)
