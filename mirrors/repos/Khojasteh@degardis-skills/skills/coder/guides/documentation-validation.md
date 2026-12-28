---
title: Documentation validation and reader safety
applicability:
- When project documentation, including a source comment or docstring, is among what the work produces or assesses
---

For a README, tutorial, or how-to whose outcome is not otherwise obvious, use one smallest verified first-success example. State its working context and prerequisites, use conspicuously safe placeholders, disclose mutation or external effects, and show only enough output or state to recognize success. Keep exhaustive variants in tests or reference material. Do not add a decorative example, a long capture, or an example for coverage, and do not call an executable example copyable unless the repository's adopted command exercised it.

Keep prerequisites, warnings, failure recovery, version bounds, and mutating effects beside the instruction they qualify. For a destructive, irreversible, privileged, paid, or externally visible action, state the bounded target, required permissions, resources affected, expected effect and output, safe precondition, verification, and verified recovery or non-recoverability before the reader acts. Mark every mutating or externally visible command, use safe placeholders rather than real accounts or identifiers, and never execute a dangerous documented command against a live target merely to validate the page.

Plan validation before editing, and introduce no unadopted checker. Validate in reader-cost order: a command or code example the reader will run; a destructive, privileged, or paid action; a copied name, flag, default, or configuration key; a changed link or anchor; then explanatory prose. Read declarations or tool help for names and defaults, exercise reader-facing generated text through its supported interface, resolve changed links against their targets, run an adopted generator or markup check once on its narrowest relevant target, and follow the documented path from the stated prerequisites.

Tests may provide behavioral evidence, but running a unit, integration, end-to-end, or broad build does not validate documentation, links, navigation, or reader success. A repository-mandated project check remains task-level verification and does not replace documentation checks. Do not pin prose wording unless the test has independent behavioral value, present unrun expected output as observed, or call formatting alone validation.
