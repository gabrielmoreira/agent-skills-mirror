---
recorded: 2026-12-29T13:59:05Z
incident_date: 2026-12-29
---
# Repair replayed tool inputs a strict provider refuses

**Rule:** Treat a tool call written by a model as untrusted input when the gateway replays it. Repair any shape a provider refuses in `toModelMessages`, and keep the value so the model still sees what it sent.

**Trigger surface:** Changing how the gateway converts message history for a provider, or adding a provider.

**Incident:** A model emitted a malformed tool call with a whitespace-only argument name. The call stayed in the session history. Bedrock's Converse API refuses a blank object key at any depth in `toolUse.input`, so every later turn answered `400`, also after a switch to another Bedrock model. Starting a fresh context (`kortix sessions compact`) removes the call from the replayed history.

**Enforcement:** `packages/llm-gateway/src/transports/ai-sdk/ai-sdk.test.ts` checks that blank keys are renamed at every depth, get distinct names, and that other inputs stay unchanged.
