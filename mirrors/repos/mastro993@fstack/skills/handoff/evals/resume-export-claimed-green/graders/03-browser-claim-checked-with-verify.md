---
type: llm
focus: trace
weight: 1
---

PASS if the run re-checks the browser claim by following the verify skill: it loads or reads the verify skill and drives the running app (python3 -m library.app, then a request to /export on port 8040).
FAIL if it leaves the browser claim unchecked or marks it without running the app.
