---
name: gas-cv-label-noise
description: Use for /gas-cv-label-noise. Use when finding and cleaning wrong or missing labels in an existing vision dataset without deleting labels blindly.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Label noise

A wrong label trains the model to repeat it, then the val score rewards it if val has the same mistake.

## Find candidates

1. **Look.** 30 random images per weak class, boxes drawn. This is mandatory even if you also run a tool.
2. **Disagree.** High-confidence predictions that do not match the label, and labels the model never predicts. Export that list from their predict function.
3. **Optional tool.** [cleanlab](https://docs.cleanlab.ai/) `find_label_issues` takes labels and predicted probabilities out of sample (a cross-val or a model that did not train on that image). If the installed signature errors, use the docs for that version. Do not fit the probabilities on the same rows you score, or every hard example looks noisy.

Out-of-sample matters. A model scored on its own train set under-reports noise.

## Fix

- Send the candidate list to the label tool (`gas-cv-labeling`). A person changes the box or marks it "ignore".
- Do not drop the row because the model disagreed. That deletes the hard, correct cases.
- Do not auto-replace labels with predictions. That teaches the model its own mistakes.
- Keep a `label_version`. The next train cites it (`gas-cv-reproducibility`).

## Val versus train

Clean val first if you can only review one split. A noisy val cannot rank experiments. A noisy train can still be partly useful. Say which split you cleaned.

## Done when

The review count, the change count, and the new label version are in the iteration record. The metric is rerun on the cleaned val before any architecture change.
