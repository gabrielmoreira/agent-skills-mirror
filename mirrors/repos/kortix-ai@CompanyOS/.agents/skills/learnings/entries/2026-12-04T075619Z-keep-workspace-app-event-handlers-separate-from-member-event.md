---
recorded: 2026-12-04T07:56:19Z
incident_date: 2026-12-03
---
# Keep workspace App-event handlers separate from member event readers

**Rule:** Allow workspace-declared handlers to consume their own Apps' emitted events without changing member visibility or runtime-owner authorization.

**Trigger surface:** Evaluating audience grants before firing an App-event handler.

**Incident:** 2026-12-03, KRTX-5419. Workspace App-event triggers were skipped because a private App audience was evaluated as an ordinary member read.

**Enforcement:** apps/api/src/events/integration-event-visibility.test.ts covers same-workspace App-token ingress and fired runs, private member data, runtime-owner visibility, forged provenance and cross-workspace refusal.
