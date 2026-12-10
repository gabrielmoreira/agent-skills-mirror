---
name: gas-cv-adapter-tensorflow
description: Use for /gas-cv-adapter-tensorflow. Use when the existing vision model is TensorFlow or Keras and the improve skills need boxes or logits.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# TensorFlow adapter

Do not port the model to PyTorch. Implement `predict` from `gas-cv-adapter-template`.

## Find the tensors

A Keras model:

```python
import tensorflow as tf
model = tf.keras.models.load_model(path)
out = model.predict(batch)
```

A SavedModel:

```python
loaded = tf.saved_model.load(path)
print(list(loaded.signatures))
infer = loaded.signatures["serving_default"]
print(infer.structured_input_signature)
```

The output is whatever that signature returns. Map it into `xyxy`, `score`, and `class_id` in the adapter. If you cannot name the tensors after printing the signature, stop and read the export code. Do not guess a dict key.

Preprocess (resize, RGB vs BGR, scale to `[-1, 1]` or `[0, 1]`) must be the serving preprocess, copied into the adapter, not a new one.

## Checklist

- [ ] Signature printed
- [ ] `predict` matches `gas-cv-adapter-template`
- [ ] No second preprocess
- [ ] Improve skills call the adapter (`gas-cv-framework-map`)
