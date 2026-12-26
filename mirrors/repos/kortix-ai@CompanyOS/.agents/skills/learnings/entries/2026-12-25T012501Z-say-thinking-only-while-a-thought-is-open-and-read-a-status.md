---
recorded: 2026-12-25T01:25:01Z
incident_date: 2026-12-25
supersedes: 2026-09-17T001634Z-stop-visible-means-exactly-one-thinking-row.md
---
# Say Thinking only while a thought is open, and read a status frame in render

**Rule:** Draw "Thinking" only from an open reasoning block of the working turn, and in one element from its first frame to its last. Never draw it from a busy, starting, connecting or queued state: the composer's Stop already says that. This replaces "Stop visible means exactly one Thinking row" (2026-09-17). Read an external store's value in render; do not copy it into state in an effect.

**Trigger surface:** Any busy or waiting row in the chat, `useSessionWorking`, and any second surface that stands in for the transcript while a session boots.

**Incident:** 2026-12-25. Reopening a chat that had just finished showed Stop and a "Thinking" row under the finished answer for about 180 ms, on every open. `useSessionWorking` copied the runtime's idle frame into state in an effect, so its first render saw the reply's last output without the idle frame that ended it, and the 300 ms delay-hide held that wrong answer on screen. A tab that left before the idle frame kept Stop for up to a second more: content outranked a newer server read that found no turn open. On a new session the row showed from the send, before the computer existed. It moved 13 px when the transcript took over (`mt-6` in the stand-in, `space-y-2.5` in the turn), then again when the steps line replaced it. A finished thought also read as open while the answer streamed: a native reasoning block has no end time.

**Enforcement:** `use-session-working-remount.test.ts` (the first render of a finished session is idle), `working.test.ts` (a server read issued after the last content ends it), `segments.test.ts` (what follows a thought ends it), `session-chat.test.tsx` ("a working session says Thinking only while a thought is open", and the stand-in's gap), `activity-burst.test.tsx` (one element from "Thinking" to "Thought"), and journey 27's `expectNoThinkingRow` at every queue checkpoint.
