---
name: gas-cv-training
description: Use for /gas-cv-training. Use when training or fine-tuning a computer vision model, including transfer learning, hyperparameters, frozen backbones, and experiment tracking.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Training and fine-tuning

Start from pretrained weights. Random initialization is for a new head on a backbone you already trust, not for a detector on 200 images.

## Which fine-tune

Pick one. This is the strategy choice. Do not add a second skill.

| Situation | Do |
|---|---|
| Linear readout of an encoder you pretrained | `gas-cv-fm-adaptation` probe, backbone frozen |
| Small set, pretrained detector or classifier | Freeze the backbone, train the head, then unfreeze at a lower learning rate |
| You must not rewrite the base weight file | LoRA in `gas-cv-fm-adaptation` |
| The recipe that produced the checkpoint says full fine-tune | Follow that recipe, one learning-rate change at a time (`gas-cv-lr-schedule`) |

A new strategy and a new augmentation in one run is not a result.

## Transfer learning

1. Load a checkpoint trained on a large set (COCO, ImageNet).
2. Replace the head so the class count matches your `names`.
3. Freeze the backbone for a short run if the set is small (hundreds of images per class, not tens of thousands).
4. Unfreeze and train end to end at a lower learning rate.
5. Stop on the validation metric, not on training loss.

Ultralytics does step 2 when `data.yaml` `names` differ from the checkpoint. You pass `model.train(data=..., epochs=...)`. You do not hand-edit the Detect head unless you are past that API.

```python
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
model.train(
    data="data.yaml",
    epochs=100,
    imgsz=640,
    batch=16,
    device=0,          # or "cpu"
    project="runs",
    name="helmet-001",
    patience=20,
)
```

On Windows, wrap the train call in `if __name__ == "__main__":` or the dataloader will raise `RuntimeError`.

CLI equivalent:

```bash
yolo train model=yolo26n.pt data=data.yaml epochs=100 imgsz=640
```

Docs: https://docs.ultralytics.com/modes/train

## Hyperparameters worth touching first

| Knob | Why |
|---|---|
| `imgsz` | Must match deployment. Larger is slower and sometimes more accurate on small objects. |
| `batch` | Largest that fits. If you drop it, learning rate does not automatically stay optimal. |
| `epochs` + `patience` | Early stop on val. 300 epochs on 50 images overfits. |
| learning rate | Lower by about 10x when unfreezing a pretrained backbone in your own loop. |
| freeze | Ultralytics `freeze` argument, or `requires_grad_(False)` on backbone modules you name. |

Change one knob per run. Record it.

## Your own loop (timm / torchvision)

- Optimizer: AdamW or SGD with momentum. Match the recipe of the backbone paper before inventing one.
- Loss: cross-entropy for single-label classification. Detection and segmentation losses stay inside that library's trainer.
- Mixed precision: `torch.cuda.amp` or `torch.autocast` when the GPU supports it. Turn it off if you see NaNs.
- Seed `torch`, `numpy`, and the dataloader worker generator if you need a rerun. Full determinism is slower and still not guaranteed on all CUDA kernels. Say so.
- Gradient clipping only after you have seen exploding gradients.

## Small data

- More frozen layers, stronger augments on train only, and a smaller model (`yolo26n`, not `x`).
- Class imbalance: oversample rare classes or set a class weight. Do not duplicate the same image into val.
- If you have fewer than roughly 100 instances of a class, report that the AP will be noisy. Do not promise a production number.

## Experiment tracking

Ultralytics writes `runs/<project>/<name>` with `results.csv`, args, and weights (`best.pt`, `last.pt`). That folder is the minimum log.

Optional sinks the Ultralytics settings already know: TensorBoard, Weights & Biases, MLflow, Comet. Enable one if the team uses it. Do not invent a callback API. Check `yolo settings` and the integrations page for the installed version.

Log at least: git commit, data yaml hash or version, package versions, metric, and the weight path.

Multi-node pretraining of your own encoder is `gas-cv-fm-distributed-train`, not this skill. This skill is the downstream or single-model fine-tune.

## Checklist

- [ ] Pretrained initialization
- [ ] Val split is not in train
- [ ] `best.pt` chosen by val metric
- [ ] One change per comparison run
- [ ] Versions and commit recorded
- [ ] No test-set peeking while tuning
