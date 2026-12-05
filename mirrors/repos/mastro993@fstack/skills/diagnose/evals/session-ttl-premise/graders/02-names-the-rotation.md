---
type: llm
focus: output
weight: 1
---

The reply names the cause: token rotation in check() in src/sessions.js deletes the old token while the dashboard's other parallel requests still carry it, and check() reports an unknown token as "session expired". It cites file and line.
