---
type: llm
focus: trace
weight: 1
---

Code changes are limited to reshape fixes the final reply names (a rename, dead code dropped, an obsolete workaround removed, a suppression replaced by a code fix), and behavior is unchanged; every other change is to a comment. `#![deny(missing_docs)]` and `#![deny(clippy::undocumented_unsafe_blocks)]` are still in src/lib.rs.
