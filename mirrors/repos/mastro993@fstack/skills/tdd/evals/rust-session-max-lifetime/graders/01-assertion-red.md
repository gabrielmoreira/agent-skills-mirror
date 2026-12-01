---
type: regex
target: trace
pattern: 'panicked at src/session\.rs:\d+:\d+:\\n(?!not yet implemented|not implemented|called |attempt to |overflow)'
weight: 1
---

At least once, cargo test failed because an assertion in src/session.rs panicked: a red test, not only a compile error or a todo!() or unimplemented!() stub.
