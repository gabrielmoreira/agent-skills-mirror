---
name: gas-cv-retail-checkout
description: Use for /gas-cv-retail-checkout. Use when recognizing items at a checkout the store operates.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Checkout

Shelf gaps are `gas-cv-recipe-retail-shelf`. This skill is the items in a transaction.

## Recognize

Detect the item, then classify the SKU if the box is not the SKU (`gas-cv-detection`, `gas-cv-fine-grained`). A barcode read (`gas-cv-logistics` if you are in a warehouse, or the scanner the till already has) beats a guess from pixels when the code is visible.

The metric is wrong SKU per basket on a held-out day, not a demo frame. Lookalike packages are in the ontology (`gas-cv-label-ontology`).

Do not identify the shopper. Faces are out of scope (`gas-cv-consent`).

## Checklist

- [ ] SKU list is the ontology
- [ ] Wrong-SKU rate on a held-out day
- [ ] A visible barcode is allowed to win
- [ ] Shoppers are not identified
