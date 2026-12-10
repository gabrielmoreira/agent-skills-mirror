---
name: gas-cv-labeler-qa
description: Use for /gas-cv-labeler-qa. Use when measuring whether two labelers agree, before you add more labels.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Labeler agreement

`gas-cv-labeling` says to do a second pass. This skill is the number.

## Measure

Give the same images to two people, using the same ontology version (`gas-cv-label-ontology`).

- Boxes or masks: mean IoU of matched objects, and the count of objects only one person marked.
- Classes: the fraction of those matched objects with the same class.
- A gold set scored by someone who wrote the guide, if you have one. New labelers meet that set before they label the pool.

Do not use classification accuracy on the whole image as agreement for a detection task.

## Act

If agreement is below the bar you wrote down, fix the guide (examples of the lookalike) before more labeling. A third person adjudicates disagreements. Do not average two conflicting boxes into a new box no one drew.

`gas-cv-label-noise` is for a model that disagrees with labels you already accepted. This skill is for people disagreeing with each other.

## Checklist

- [ ] Same images, same ontology version
- [ ] IoU and class agreement recorded
- [ ] The bar was set before you looked at the score
- [ ] The guide changes when agreement fails
