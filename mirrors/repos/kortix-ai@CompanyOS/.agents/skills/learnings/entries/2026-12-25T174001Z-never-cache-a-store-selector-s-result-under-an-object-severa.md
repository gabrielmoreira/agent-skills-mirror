---
recorded: 2026-12-25T17:40:01Z
incident_date: 2026-12-25
---
# Never cache a store selector's result under an object several items share

**Rule:** Key the cache behind a store selector by the item it answers for. A shared empty constant (`const NONE = []`) is one object for every empty item, so it is never a cache key.

**Trigger surface:** Any `WeakMap` or single-slot memo that keeps a selector's result stable for `useSyncStore` or `useSyncExternalStore`, above all one keyed by a list that can be empty.

**Incident:** 2026-12-25. `sessionLogRowsFor` cached its rows by the thread's message list, and every thread with no messages shared one empty array. A saved chat names its sub-agents before their messages load. With two sub-agent rows on screen each read evicted the other's entry and returned a new array, so both rows rendered again until React threw "Maximum update depth exceeded" and the mobile app showed its error screen. A size-bounded cache in the same path did this once before (#9910).

**Enforcement:** `packages/sdk/src/core/session-log/v1-view.test.ts` ("threads the log names but has not loaded keep their own rows") and `apps/mobile/components/session/tool/tools/sub-agent-saved-copy.test.tsx` (the real rows over the real store).
