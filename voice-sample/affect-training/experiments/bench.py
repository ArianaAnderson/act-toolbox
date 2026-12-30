"""Time two WavLM models on this computer to see which is practical.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

import torch, time, soundfile as sf, glob
from transformers import AutoModel, WhisperModel

torch.set_num_threads(2)
fs = sorted(glob.glob("../crema/wav/*.wav"))[:12]
for n in ["microsoft/wavlm-base-plus", "microsoft/wavlm-large"]:
    m = AutoModel.from_pretrained(n).eval()
    for dt in [torch.float32, torch.bfloat16]:
        t = time.time()
        with torch.no_grad(), torch.autocast(
            "cpu", dtype=torch.bfloat16, enabled=dt == torch.bfloat16
        ):
            for f in fs:
                x = torch.tensor(sf.read(f, dtype="float32")[0])[None]
                m(x, output_hidden_states=True)
        print(n, dt, (time.time() - t) / 12, flush=True)
