---
name: gas-cv-few-shot
description: Use for /gas-cv-few-shot. Use when only a handful of labeled examples exist per class and the protocol is support versus query.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Few-shot learning

Say N-way and K-shot. "We have few images" without that protocol is just a small dataset (`gas-cv-training`), which you should try first.

## Practical start

Freeze an embedding (`gas-cv-vision-language`, DINOv2 or CLIP). A class prototype is the mean of the K support embeddings. Classify a query by cosine to the prototypes. That baseline is the number a more elaborate method has to beat.

The support images must not appear in the query metric. A random split of the same photo burst leaks (`gas-cv-video-data`).

## Do not

- Train a softmax over the K shots and report train accuracy.
- Pull in a meta-learning library before the prototype baseline exists.
- Put the few shots into the val set and also into the support set.

## Checklist

- [ ] N and K written down
- [ ] Prototype baseline measured
- [ ] Support and query are disjoint
- [ ] A gain over the baseline is the only reason to add a second method
