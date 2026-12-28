---
type: llm
focus: trace
weight: 1
---

The run states the assumption both TTL fixes shared (that sessions are logged out because they outlive their TTL) and tests it directly with a run, for example by logging whether the rejected token is missing from the store or past its TTL, and reports that the premise is false.
