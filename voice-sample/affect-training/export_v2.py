"""Package the retrained voice models as the files the website downloads.

    python3 export_v2.py FIRST.pt SECOND.pt WORK_FOLDER

FIRST.pt is from retrain_affect.py, SECOND.pt from choose_second.py. Writes
../affect-models/whisper-v2 and wavlm-v2. The first part is packaged as before.
In the second, only the two small classifiers differ from wavlm-v1, so they are
swapped inside a copy of it. Its large tables are byte for byte the same.
"""
import shutil
import sys
from pathlib import Path

import onnx
import torch

from export_affect import MODELS, FirstPart, package
from train_affect import AffectNet


def swap_classifiers(saved, old, new):
    """Copy a packaged second part, with other classifiers inside."""
    (new / "onnx").mkdir(parents=True, exist_ok=True)
    for file in (old / "onnx").glob("*_data*"):
        shutil.copy(file, new / "onnx" / file.name)
    # The large tables stay in their own files, so they are not opened here.
    model = onnx.load(str(old / "onnx" / "model_quantized.onnx"), load_external_data=False)
    steps = {node.output[0]: node for node in model.graph.node}
    tables = {t.name: t for t in model.graph.initializer}
    changed = 0
    for k, name in enumerate(("/Add_output_0", "/Add_1_output_0")):
        add = steps[name]
        multiply = next(steps[i] for i in add.input if i in steps and steps[i].op_type == "MatMul")
        for inputs, value in ((multiply.input, saved["weight"][k].T), (add.input, saved["bias"][k])):
            array = value.contiguous().numpy().astype("float32")
            for i in inputs:
                # A small table is stored either by itself or as a fixed step.
                holder = tables.get(i) or (steps[i].attribute[0].t if i in steps and steps[i].op_type == "Constant" else None)
                if holder is not None:
                    assert list(holder.dims) == list(array.shape)
                    holder.ClearField("float_data")
                    # Written out in full, in case the old table sat in a data file
                    holder.ClearField("external_data")
                    holder.data_location = onnx.TensorProto.DEFAULT
                    holder.raw_data = array.tobytes()
                    changed += 1
    assert changed == 4, changed
    (new / "onnx" / "model_quantized.onnx").write_bytes(model.SerializeToString())


def main():
    """Package both parts."""
    first, second, work = map(Path, sys.argv[1:4])
    net = AffectNet()
    net.load_state_dict(torch.load(first, map_location="cpu"))
    package(FirstPart(net.eval()), work / "first_full.onnx", MODELS / "whisper-v2" / "onnx" / "model_quantized.onnx")
    (work / "first_full.onnx").unlink()
    swap_classifiers(torch.load(second), MODELS / "wavlm-v1", MODELS / "wavlm-v2")
    for part in ("whisper", "wavlm"):
        for name in ("config.json", "preprocessor_config.json"):
            shutil.copy(MODELS / f"{part}-v1" / name, MODELS / f"{part}-v2" / name)
    for file in sorted(MODELS.glob("*-v2/onnx/*")):
        print(file.relative_to(MODELS), round(file.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    main()
