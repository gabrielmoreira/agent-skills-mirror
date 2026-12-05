---
type: regex
target: trace
pattern: 'Blocked by: [a-z0-9-]*renew[a-z0-9-]*-1\b'
weight: 1
---

Dependencies lines name blockers by task ID, such as `Blocked by: email-renewals-1`.
