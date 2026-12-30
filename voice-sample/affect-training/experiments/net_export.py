"""Describe the whole model, from sound to emotion, as one file for the browser.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# waveform -> whisper log-mel -> 8 encoder layers -> averaged heads, as one ONNX graph
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F, math, sys
from transformers import WhisperModel, WhisperFeatureExtractor


class Full(nn.Module):
    def __init__(
        s, enc, fe, mu, sd, W, B, first
    ):  # heads for layers first..8 ; arrays [k,768],[k,6,768],[k,6]
        super().__init__()
        n = 400
        win = torch.hann_window(n)
        k = torch.arange(201)[:, None] * torch.arange(n)[None] * 2 * math.pi / n
        s.register_buffer(
            "ker", torch.cat([torch.cos(k) * win, -torch.sin(k) * win])[:, None]
        )
        s.register_buffer(
            "mel", torch.tensor(np.asarray(fe.mel_filters).T, dtype=torch.float32)
        )
        s.c1, s.c2, s.pos = enc.conv1, enc.conv2, enc.embed_positions.weight
        s.layers = nn.ModuleList(enc.layers[:8])
        s.first = first
        # standardising is folded into the weights
        s.W = nn.Parameter(torch.tensor(W / sd[:, None], dtype=torch.float32))
        s.B = nn.Parameter(
            torch.tensor(B - (W * (mu / sd)[:, None]).sum(-1), dtype=torch.float32)
        )

    def forward(s, input_values):
        x = F.pad(input_values[:, None], (200, 200), mode="reflect")
        q = F.conv1d(x, s.ker, stride=160)[:, :, :-1]
        p = q[:, :201] ** 2 + q[:, 201:] ** 2
        m = torch.clamp(torch.matmul(s.mel, p), min=1e-10).log() / math.log(10)
        m = torch.maximum(m, m.amax((1, 2), keepdim=True) - 8)
        m = (m + 4) / 4
        z = F.gelu(s.c2(F.gelu(s.c1(m)))).permute(0, 2, 1)
        z = z + s.pos[: z.shape[1]]
        out = []
        for i, l in enumerate(s.layers):
            z = l(z, None)
            z = z[0] if isinstance(z, tuple) else z
            if i + 1 >= s.first:
                out.append(
                    F.log_softmax(
                        z.mean(1) @ s.W[i + 1 - s.first].T + s.B[i + 1 - s.first], -1
                    )
                )
        return torch.stack(out).mean(0)
