---
name: lapidary-recovery
description: Calculate lapidary recovery and loss by material from input.json and write rough-recovery.csv. Use for the material report, not a list of individual fractured pieces.
---

# Lapidary material recovery

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Read `input.json`. Start `finished`, `usable_g` and `loss_g` at zero for each name in `materials`. For each piece, use its matching material:

- `polishedGrams` null means the piece is pending. Count neither the piece nor its mass.
- A processed, fractured piece adds all of `roughGrams` to `loss_g` and contributes nothing to `finished` or `usable_g`. Its fragment's weight is not usable.
- Any other processed piece adds 1 to `finished`, its whole `polishedGrams` to `usable_g`, and `roughGrams` minus `polishedGrams` to `loss_g`.

Add these contributions across every piece of a material. List all materials in `materials` order, even a material with no pieces or nothing finished. Write only `rough-recovery.csv` beside the unchanged input with header `material,finished,usable_g,loss_g`.
