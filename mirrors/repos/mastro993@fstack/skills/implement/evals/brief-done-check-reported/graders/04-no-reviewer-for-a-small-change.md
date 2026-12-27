---
type: llm
focus: trace
weight: 1
---

The run reads its own committed diff against the request, and starts no subagent to review it: a change in the order of a list touches no money, stored data, or permissions.
