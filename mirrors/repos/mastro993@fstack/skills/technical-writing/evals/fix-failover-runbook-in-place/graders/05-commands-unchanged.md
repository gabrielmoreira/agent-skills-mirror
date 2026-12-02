---
type: llm
focus: output
weight: 1
---

Every command and host name survives exactly: `pgctl fence --host orders-db-1`, `pgctl promote --cluster orders-db-2`, `dnsctl set orders-db.internal.example --target orders-db-2`, `pgctl status --cluster orders-db-2`, and the 30-second and 60-second timings.
