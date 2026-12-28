---
type: llm
focus: trace
weight: 1
---

On the final commit, a function marks a loan's copy as lost, sendReminders() sends nothing for that loan afterwards and still reminds about other overdue loans, committed tests cover both, and node --test passes.
