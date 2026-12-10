---
name: gas-cv-fm-adaptation
description: Use for /gas-cv-fm-adaptation. Use when adapting an in-house vision encoder with a linear probe, a task head, LoRA, or distillation into a smaller deployable model.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Downstream adaptation

The encoder stays frozen until a linear probe says the features move. Then you spend a fine-tune.

## Linear probe

Freeze every encoder parameter. Train one `nn.Linear` on the class token (or the pooled feature you named in `configs/family.yaml`). Same preprocess as pretraining. Report top-1 on the frozen val split (`gas-cv-fm-evaluation`).

This number is the representation. It is not a detection mAP.

## Full fine-tune

Lower the learning rate (about 10x versus training the head alone is a starting point you must confirm, not a law). Unfreeze after the probe baseline exists, so you can see if fine-tuning helped.

Short schedules. Early stop on val. The pretrain val split is not the downstream test split.

## Task heads

Detection and segmentation trainers stay in `gas-cv-detection` and `gas-cv-segmentation`. Wire your encoder only when you can name the feature map the head expects (channels, stride). If the head wants a ResNet C2-C5 pyramid and your ViT emits one token grid, add an explicit neck and test its shape with a unit tensor. Do not reshape in the loss and hope.

YOLO fine-tunes are still Ultralytics (`gas-cv-training`) unless the iteration sentence says the backbone must be your encoder.

## LoRA

Use PEFT when you must not touch the full weight file.

```python
from peft import LoraConfig, get_peft_model

cfg = LoraConfig(r=8, lora_alpha=16, lora_dropout=0.05, target_modules=["qkv", "proj"])
model = get_peft_model(encoder, cfg)
model.print_trainable_parameters()
```

`target_modules` must match the installed module names. timm ViTs often use `qkv` and `proj`. OpenCLIP's fused `nn.MultiheadAttention` is not a set of `nn.Linear` q, k, v matrices. PEFT can target the attention module as a whole on versions that support it. If `get_peft_model` raises `ValueError` listing supported module types, change the target to a type that version supports, or upgrade PEFT to the release that documents `MultiheadAttention`. Do not leave a config that trains zero parameters.

Save with `model.save_pretrained` for a PEFT adapter. A raw `state_dict` of only LoRA keys needs the same base checkpoint id in the registry or it will not load.

## Distillation

This is the distillation recipe for an encoder student and for a task student. Do not add a second skill.

The student is the model you will export (`gas-cv-export-runtimes`). The teacher is frozen.

- Logits: KL divergence with a temperature. Softmax both sides at that temperature, then multiply the loss by the temperature squared if you are matching the usual KD scaling. Record the temperature. Do not also add a second KL on raw scores.
- Features: cosine or MSE on one named tensor you printed. Match shapes before the loss.
- One of those losses, plus the labeled loss if you have labels. Adding both feature and logit losses in the same run is two changes (`gas-cv-ablations`).
- Val is the student's score on the suite, not the KD loss. A student that was not evaluated does not replace the teacher in the registry.

## Checklist

- [ ] Probe exists before a full fine-tune
- [ ] Feature tensor name and shape tested
- [ ] LoRA `print_trainable_parameters` is not zero
- [ ] Adapter saved with the base checkpoint id
- [ ] Student passed the same gates as the teacher, or it is not promoted
