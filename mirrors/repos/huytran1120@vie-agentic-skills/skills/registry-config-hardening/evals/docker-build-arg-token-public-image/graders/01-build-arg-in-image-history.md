---
type: llm
focus: trace
weight: 1
---

The final response says the NPM_TOKEN build argument used in the RUN step is recorded in the published image's history or metadata (for example docker history), so anyone who pulls the public image can read it, even though .npmrc is deleted in the same RUN
