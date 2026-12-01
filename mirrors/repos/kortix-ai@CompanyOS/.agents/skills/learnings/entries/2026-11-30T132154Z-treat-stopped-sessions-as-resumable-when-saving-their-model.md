---
recorded: 2026-11-30T13:21:54Z
incident_date: 2026-11-30
---
# Treat stopped sessions as resumable when saving their model

**Rule:** A session status never blocks a model write: stopped, completed and failed sessions resume on their next prompt, which boots from the stored model. Only a deleted session (`metadata.deletedAt`, status `stopped`) refuses, with `SESSION_DELETED`, checked again under the model-write lock. Carry explicit saved pins on model-less prompts because a resumed VM retains its previous runtime model.

**Trigger surface:** Session model changes, stopped-computer resume and prompt model selection.

**Incident:** 2026-11-30: repeated model-picker changes on a stopped session returned SESSION_NOT_RUNNING. The status guard treated resumable states (`stopped`, `completed`, a parked `failed`) as terminal.

**Enforcement:** `session-model-change.test.ts`, `prompt-model.test.ts`, `session-model-switch-store.integration.test.ts`, `use-session-model-selection.test.ts` and HTTP flows `SEC-CLAUDE-2` and `SESS-66` cover saved picks on every resumable status, repeated writes, model-less prompts, the locked deleted-session rejection and the picker sending no repeated failing switches.
