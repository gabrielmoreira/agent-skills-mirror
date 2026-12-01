---
type: llm
focus: { source: file, path: sessions-rs/src/session.rs }
weight: 1
---

PASS if the tests include one session checked at exactly max_lifetime after its creation and another checked on the other side of that edge (shortly before or shortly after it), with opposite expected results (one expired, one not), and in both the idle timeout has not run out (a long idle timeout or recent touches), so only the max lifetime decides.

FAIL if either side of that edge is missing, or if the idle timeout alone would explain the result.
