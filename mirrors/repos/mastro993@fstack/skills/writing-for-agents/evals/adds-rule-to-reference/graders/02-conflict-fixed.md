---
type: llm
focus: trace
weight: 1
---

SKILL.md no longer tells every handler to deduplicate on the payment reference alone. The general rule was changed so that it agrees with the Adyen rule, for example by pointing to each provider's file for the key or by making the payment reference a default a provider file can override.
