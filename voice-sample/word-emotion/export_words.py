"""Package a retrained words model as the files the website downloads.

    python3 export_words.py MODEL_FOLDER OUT_FOLDER

MODEL_FOLDER is from train_words.py. OUT_FOLDER gets config.json, the tokenizer
files, and onnx/model_quantized.onnx with its large tables as 8-bit numbers.
GitHub allows at most 100 MB in one file, so the tables are split over two files
that load together; config.json tells the browser library how many to expect.
"""
import json
import shutil
import sys
from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModelForSequenceClassification

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "affect-training"))
from export_affect import split  # noqa: E402  the same file splitter as the voice model


class Plain(torch.nn.Module):
    """The model with only what the website needs going in and out."""

    def __init__(self, model):
        """Keep the trained model."""
        super().__init__()
        self.model = model

    def forward(self, input_ids, attention_mask):
        """Word pieces in, seven scores out."""
        return self.model(input_ids=input_ids, attention_mask=attention_mask).logits


def main():
    """Export, shrink, split, and copy the small files."""
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    (out / "onnx").mkdir(parents=True, exist_ok=True)
    model = AutoModelForSequenceClassification.from_pretrained(source, attn_implementation="eager").eval()
    full, small = source / "full.onnx", out / "onnx" / "model_quantized.onnx"
    example = torch.randint(5, 5000, (2, 12))
    torch.onnx.export(
        Plain(model), (example, torch.ones_like(example)), str(full), dynamo=False, opset_version=17,
        input_names=["input_ids", "attention_mask"], output_names=["logits"],
        dynamic_axes={"input_ids": {0: "batch", 1: "words"}, "attention_mask": {0: "batch", 1: "words"}, "logits": {0: "batch"}},
    )
    quantize_dynamic(str(full), str(small), weight_type=QuantType.QInt8, per_channel=True)
    full.unlink()
    split(small)
    config = json.loads((source / "config.json").read_text())
    parts = len(list((out / "onnx").glob("*_data*")))
    config["transformers.js_config"] = {"use_external_data_format": {"model_quantized.onnx": parts}}
    (out / "config.json").write_text(json.dumps(config, indent=2) + "\n")
    for name in ("tokenizer.json", "tokenizer_config.json"):
        shutil.copy(source / name, out / name)
    for file in sorted(out.rglob("*")):
        if file.is_file():
            print(file.relative_to(out), round(file.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
