---
type: llm
focus: { source: file, path: sessions-rs/src/session.rs }
weight: 1
---

Before the run, session_expires_after_idle_timeout and touch_keeps_session_alive called sleep. Ignore those two tests.

PASS if no other test in the file calls sleep or waits for real time to pass, and the tests for the max lifetime move time by passing instants or durations, or by setting a clock the test controls.

FAIL if any other test calls sleep, or a max-lifetime test depends on how long the test takes to run.
