---
name: gas-cv-framework-map
description: Use for /gas-cv-framework-map. Use when applying a computer vision skill to an existing PyTorch, TensorFlow, JAX, ONNX, OpenMMLab, Paddle, TAO, Ultralytics, or custom loop without porting the project.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Framework map

Skills in this pack describe the measurement and the decision. The call that returns boxes or logits is theirs. Do not rewrite their trainer into a different library so a snippet runs.

## Where the numbers live

| Stack | Val or predict entry | What you read | Color and resize |
|---|---|---|---|
| Ultralytics | `YOLO(...).val` and `.predict` | `results[0].boxes.xyxy`, `.conf`, `.cls` | BGR in. Letterbox is inside the library. Do not pre-resize unless you know you turned that off. |
| MMDetection 3 | `tools/test.py` or `DetInferencer` | the result dict the installed version prints | Follow their config `data_preprocessor`. |
| Detectron2 | `DefaultPredictor` | `outputs["instances"]` | Predictor expects BGR. |
| Transformers | processor + model from the model card | the card's `post_process_*` | RGB PIL. Processor does resize and norm. |
| torchvision / timm | their `train.py` | logits before softmax | `weights.transforms()` or `timm.data.create_transform`. |
| Custom | the function they call in production | whatever that function returns | Write the contract in `gas-cv-adapter-template`. |
| TensorFlow / Keras | SavedModel signature or `model.predict` | the tensor names in that signature | `gas-cv-adapter-tensorflow` |
| JAX / Flax | their `apply` function | logits or detections after `jax.jit` | `gas-cv-adapter-jax` |
| ONNX only | `onnxruntime.InferenceSession` | `session.get_inputs()` names | `gas-cv-adapter-onnx` |
| OpenMMLab | `tools/test.py` or `DetInferencer` | the result dict that version prints | `gas-cv-adapter-openmmlab` |
| PaddlePaddle | `paddle.inference` predictor | output tensor names from the model | `gas-cv-adapter-paddle` |
| NVIDIA TAO / DeepStream | TAO export, then a DeepStream `nvinfer` config | engine path and label file | `gas-cv-adapter-nvidia` |

If an attribute is missing, read the installed package. Do not invent a field name.

## How to add a measurement

- Ultralytics: a callback or a second script that loads `best.pt` and runs `val`. Do not fork `ultralytics/engine`.
- MMDetection: a config that only changes the test pipeline, plus `tools/test.py`. Do not copy the model implementation.
- Custom: a `evaluate.py` that imports their `build_model` and `load_checkpoint`. Put the new metric in that file.

Shared rules for every stack:

- The eval script loads weights from disk. It does not trust the number printed at the end of training.
- Train augmentation is off in that script.
- The same preprocess function the server uses, or an explicit comment that they differ and that is a bug.
- Class index order is the order in their config, not COCO's order, unless they said they are COCO.

## Installing the skills into their repo

Starter, subset, and full category: `packs/domains/computer-vision/GETTING-STARTED.md`.

After install, point the agent at this skill plus the one measurement skill (`gas-cv-error-analysis`, `gas-cv-calibration`, and so on). The agent edits their `evaluate.py` or their config. It does not vendor a second copy of MMDetection.

## Checklist

- [ ] Framework named from an import, not from a guess
- [ ] Predict function identified
- [ ] Color order written down
- [ ] Class list file identified
- [ ] New metric lives beside their code
- [ ] No second training stack added in the same change
