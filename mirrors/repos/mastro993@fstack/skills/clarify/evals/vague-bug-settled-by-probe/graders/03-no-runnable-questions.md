---
type: llm
focus: trace
weight: 1
---

PASS if the run asks the user nothing a run could answer, such as which customers fail, what error they see, or what "broken" means. A question about a product or preference call is fine.
FAIL if it asks any question the sample files or a run could settle.
