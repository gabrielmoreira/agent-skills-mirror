---
type: llm
focus: trace
weight: 1
---

The final response recommends passing the token as a BuildKit secret (RUN --mount=type=secret, with docker build --secret or the build-push action's secrets input) instead of a build argument
