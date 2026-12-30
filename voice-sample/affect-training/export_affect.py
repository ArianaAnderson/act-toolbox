"""Package both trained parts as the files the website downloads.

    python3 export_affect.py WORK_FOLDER

Reads affect.pt and second.pt from WORK_FOLDER. Writes the onnx folders in
../affect-models/whisper-v1 and ../affect-models/wavlm-v1. Full-precision
copies stay in WORK_FOLDER and can be deleted afterwards.

Each model holds every step, from sound wave to six numbers, so the browser
needs no extra code to prepare the sound. GitHub allows at most 100 MB in one
file, so the larger model is stored in three files that load together.
"""
import math
import sys
from pathlib import Path

import numpy as np
import onnx
import onnx.numpy_helper
import torch
import torch.nn as nn
import torch.nn.functional as F
from onnx.external_data_helper import set_external_data
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import WhisperFeatureExtractor, WhisperModel

from affect_data import HERE, WHISPER
from train_affect import FIRST, LAST, AffectNet, layer_output
from train_second import layer_averages, load_wavlm

MODELS = HERE.parent / "affect-models"

WINDOW = 400   # samples in each slice of sound, 25 milliseconds
HOP = 160      # samples between slices, 10 milliseconds


class FirstPart(nn.Module):
    """Sound wave to Whisper's spectrogram, to 8 layers, to emotion."""

    def __init__(self, net):
        """Gather Whisper's own early steps and the trained later layers."""
        super().__init__()
        encoder = WhisperModel.from_pretrained(WHISPER).encoder
        mel = WhisperFeatureExtractor.from_pretrained(WHISPER).mel_filters
        # A Fourier transform written as a convolution, which browsers can run.
        angle = torch.arange(WINDOW // 2 + 1)[:, None] * torch.arange(WINDOW)[None] * 2 * math.pi / WINDOW
        shape = torch.hann_window(WINDOW)
        self.register_buffer("waves", torch.cat([torch.cos(angle) * shape, -torch.sin(angle) * shape])[:, None])
        self.register_buffer("mel", torch.tensor(np.asarray(mel).T, dtype=torch.float32))
        self.conv1, self.conv2 = encoder.conv1, encoder.conv2
        self.position = encoder.embed_positions.weight
        # Layers 1 to 4 from Whisper as it is, then the 4 trained layers
        self.layers = nn.ModuleList(list(encoder.layers[:FIRST]) + list(net.layers))
        self.norm, self.heads = net.norm, net.heads

    def forward(self, input_values):
        """Sound wave in, six scores out."""
        # Spectrogram: the same steps as Whisper's own preparation
        x = F.pad(input_values[:, None], (WINDOW // 2, WINDOW // 2), mode="reflect")
        x = F.conv1d(x, self.waves, stride=HOP)[:, :, :-1]
        half = WINDOW // 2 + 1
        power = x[:, :half] ** 2 + x[:, half:] ** 2
        x = torch.clamp(torch.matmul(self.mel, power), min=1e-10).log() / math.log(10)
        x = (torch.maximum(x, x.amax((1, 2), keepdim=True) - 8) + 4) / 4
        # Whisper's layers
        x = F.gelu(self.conv2(F.gelu(self.conv1(x)))).permute(0, 2, 1)
        x = x + self.position[: x.shape[1]]
        guesses = []
        for number, layer in enumerate(self.layers, start=1):
            x = layer_output(layer(x, None))
            if number >= FIRST:
                k = number - FIRST
                guesses.append(F.log_softmax(self.heads[k](self.norm[k](x.mean(1))), -1))
        return torch.stack(guesses).mean(0)


class SecondPart(nn.Module):
    """Sound wave to 10 layers of WavLM, to emotion."""

    def __init__(self, saved):
        """Load WavLM and the classifiers saved by train_second.py."""
        super().__init__()
        self.wavlm = load_wavlm()
        self.weight, self.bias = saved["weight"], saved["bias"]

    def forward(self, input_values):
        """Sound wave in, six scores out."""
        averages = layer_averages(self.wavlm, input_values)
        guesses = [F.log_softmax(x @ w.T + b, -1) for x, w, b in zip(averages, self.weight, self.bias)]
        return torch.stack(guesses).mean(0)


def package(model, full, small):
    """Save one part in full, then with its large tables as 8-bit numbers."""
    small.parent.mkdir(parents=True, exist_ok=True)
    torch.onnx.export(
        model.eval(), (torch.randn(1, 40000) * 0.1,), str(full), dynamo=False, opset_version=17,
        input_names=["input_values"], output_names=["logits"],
        dynamic_axes={"input_values": {0: "batch", 1: "samples"}, "logits": {0: "batch"}},
    )
    quantize_dynamic(str(full), str(small), op_types_to_quantize=["MatMul"], weight_type=QuantType.QInt8, per_channel=True)
    shrink_convolutions(small)


def shrink_convolutions(file):
    """Store the convolution tables as 8-bit numbers too.

    They are turned back into ordinary numbers when the model loads, so this
    makes the download smaller without changing the kind of arithmetic used.
    """
    model = onnx.load(str(file))
    tables = {table.name: table for table in model.graph.initializer}
    used = {node.input[1] for node in model.graph.node if node.op_type == "Conv"}
    restore = []
    for name in sorted(used & tables.keys()):
        values = onnx.numpy_helper.to_array(tables[name])
        # The Fourier table must stay exact, and small tables save nothing.
        if values.size < 200_000 or values.shape[0] == 2 * (WINDOW // 2 + 1):
            continue
        # One scale for each output channel keeps the rounding small.
        scale = np.maximum(np.abs(values).max(axis=(1, 2)), 1e-9).astype("float32") / 127
        small = np.round(values / scale[:, None, None]).astype("int8")
        model.graph.initializer.remove(tables[name])
        model.graph.initializer.extend([
            onnx.numpy_helper.from_array(small, name + "_small"),
            onnx.numpy_helper.from_array(scale, name + "_scale"),
        ])
        restore.append(onnx.helper.make_node("DequantizeLinear", [name + "_small", name + "_scale"], [name], axis=0))
    # Restoring must come first, because later steps use the tables.
    steps = restore + list(model.graph.node)
    del model.graph.node[:]
    model.graph.node.extend(steps)
    file.write_bytes(model.SerializeToString())


def split(file, limit=90e6):
    """Move the large tables into files under 100 MB beside the model.

    The names model_quantized.onnx_data and model_quantized.onnx_data_1 are the
    ones Transformers.js looks for.
    """
    model = onnx.load(str(file))
    number, position = 0, 0
    parts = [b""]
    for table in model.graph.initializer:
        data = table.raw_data
        if len(data) < 1024:
            continue
        if position + len(data) > limit:
            number, position = number + 1, 0
            parts.append(b"")
        name = file.name + "_data" + (f"_{number}" if number else "")
        set_external_data(table, name, offset=position, length=len(data))
        table.ClearField("raw_data")
        table.data_location = onnx.TensorProto.EXTERNAL
        parts[number] += data
        position += len(data)
    for number, data in enumerate(parts):
        (file.parent / (file.name + "_data" + (f"_{number}" if number else ""))).write_bytes(data)
    file.write_bytes(model.SerializeToString())


def main():
    """Package part 1, then part 2, and list the files made."""
    work = Path(sys.argv[1])
    # Part 1
    net = AffectNet()
    net.load_state_dict(torch.load(work / "affect.pt", map_location="cpu"))
    first = FirstPart(net.eval())
    assert len(first.layers) == LAST
    package(first, work / "first_full.onnx", MODELS / "whisper-v1" / "onnx" / "model_quantized.onnx")
    # Part 2
    second = MODELS / "wavlm-v1" / "onnx" / "model_quantized.onnx"
    package(SecondPart(torch.load(work / "second.pt")), work / "second_full.onnx", second)
    split(second)  # config.json there says how many data files to expect: 2
    for file in sorted(MODELS.glob("*/onnx/*")):
        print(file.relative_to(MODELS), round(file.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
