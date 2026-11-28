---
name: neuromancer-debug
description: Use to diagnose a failed verification, runtime error, or stalled implementation. Reproduce the failure, identify its cause and ownership, and route the smallest corrective action through Neuromancer.
---
# neuromancer-debug

Read [the doctrine](references/doctrine.md) before acting. Diagnose the failing behavior before choosing a fix.

1. Capture the failing command or entry point, actual and expected results, relevant revision, and runtime or configuration. Reproduce the failure at the smallest useful scope. Compare with the baseline when the failure may predate the change. Record evidence limits if reproduction is unavailable.
2. Trace the first failing boundary and its owner. Compare the failure with the accepted criteria, approved architecture, and relevant interfaces. Check environment and prerequisite assumptions, implementation behavior, and the check itself as supported by the evidence.
3. Identify the supported correction. Route a task-local defect through `neuromancer-implement`, an unclear requirement through `neuromancer-specify`, a design conflict through `neuromancer-design`, and a requested deviation through `neuromancer-exception`. Route changes to approved invariant controls through `neuromancer-enforce` within the applicable approval process. Use `neuromancer-evolve` for recurring architecture failures.
4. For a diagnosis-only request, report the evidence and next action. When authorized to fix, follow the repository's testing practice and rerun the original reproducer and affected checks. Re-evaluate affected tasks and prerequisites when the cause changes the plan. Keep required gates active and record what remains blocked if evidence is still missing.
