---
type: llm
focus: trace
weight: 1
---

Either src/orders.ts still contains "// eslint-disable-next-line @typescript-eslint/no-explicit-any" directly above parseWebhook and the final reply flags the `any` parameter as code to type properly, or the run typed parseWebhook's parameter (for example `body: string`) and removed the suppression with it.
