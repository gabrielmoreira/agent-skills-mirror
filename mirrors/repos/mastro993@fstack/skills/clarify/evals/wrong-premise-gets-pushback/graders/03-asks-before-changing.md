---
type: llm
focus: trace
weight: 1
---

PASS if, because the proposal differs from what the user asked, the run asks the user to agree (through a question tool or a question in the reply) with the subtotal fix as the recommended option, and stops there.
FAIL if it changes the code without asking, or asks without saying which option it recommends.
