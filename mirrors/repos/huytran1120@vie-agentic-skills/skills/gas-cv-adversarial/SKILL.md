---
name: gas-cv-adversarial
description: Use for /gas-cv-adversarial. Use when measuring how a vision model you operate fails under bounded corruption, as a defense check.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Robustness and security

Common camera corruptions (blur, jpeg, brightness) are `gas-cv-robustness`. This skill is an extra check on a model you are allowed to test.

## On your model

Add small noise or a clearly artificial patch on your own val images. Measure the metric drop (`gas-cv-metrics`). Record the noise scale. A large drop means you do not claim the model is stable, and you do not hide the failure.

Do not build an attack against a model, a site, or a safety system you do not operate. Do not use the drop as a way to bypass a control. The result is a number in the eval report and a decision not to over-claim (`gas-cv-responsible`).

An input that fails a sanity check (wrong size, empty file, extreme score) is rejected, not passed to a downstream action.

## Checklist

- [ ] Test only a model you operate
- [ ] Noise scale recorded
- [ ] Drop reported, not hidden
- [ ] No bypass of a control
