---
recorded: 2026-12-30T18:09:42Z
incident_date: 2026-12-30
---
# Answer a write that outlasts its request with its in-progress state, and show that state on the record while it runs

**Rule:** A route that keeps writing after the request deadline claims its answer before it
starts (`claimRequestAnswer`). When the deadline comes, it answers the code of its own
in-progress state (`beforeRequestDeadline`), never the generic 503. The record says so
while the write runs (`merging`), so every client reads until it ends: it never guesses
from a timer, and never offers the write again meanwhile.

**Trigger surface:** Writing a route whose storage or provider call can outlive 25 s, or a
client that waits for one.

**Incident:** 2026-12-30: the merge of a held config change outlasted the request deadline.
The caller got a 503 for a write that landed later, and a second merge could only be
refused. Extends the rule of 2026-09-30 for the session stop route to a write that a
second person can start too.

**Enforcement:** `apps/api/src/__tests__/integration-held-merge-deadline-http.test.ts`
(a merge held past the deadline, a second merge, a save that fails after the answer) and
`packages/ui/src/files/project/merge-feedback.test.ts`.
