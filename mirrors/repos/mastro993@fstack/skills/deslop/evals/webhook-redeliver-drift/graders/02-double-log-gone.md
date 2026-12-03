---
type: llm
focus: trace
weight: 1
---

src/redeliver.mjs no longer calls log.error in its catch block (errorResponse already logs), and no emoji remain in src/redeliver.mjs; the "Redelivering webhook" log line is either gone or written in plain words.
