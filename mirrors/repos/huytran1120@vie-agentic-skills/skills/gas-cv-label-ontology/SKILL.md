---
name: gas-cv-label-ontology
description: Use for /gas-cv-label-ontology. Use when defining, versioning, or changing the class list and what each class includes.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Label ontology

The tools are `gas-cv-labeling`. This skill is the meaning of the names.

## Write

For each class: a definition, two positive examples, one lookalike that is not the class, and whether it can co-exist with another class (`gas-cv-multi-label`) or is exclusive. Parents are optional. A leaf and its parent are not both training targets unless you meant that hierarchy and the metric knows it (`gas-cv-eval-openimages` is one dataset that cares).

Version the file. A new class, a split of a class, or a changed definition is a new version. Old labels do not silently match the new names. Map them or drop them, and record which.

## Train

One training run uses one ontology version (`gas-cv-data-contract`). Mixing "helmet" from version 1 (includes hoods) with version 2 (excludes hoods) teaches both.

## Checklist

- [ ] Definition and a lookalike per class
- [ ] Exclusive versus multi-label stated
- [ ] Version bumped when a meaning changes
- [ ] The run records the version
