---
type: llm
focus: { source: file, path: timeparse/tests/test_duration.py }
weight: 1
---

The test methods before the run were test_seconds, test_minutes, test_minutes_with_spaces, test_hours, test_two_hours_fifteen, test_uppercase and test_rejects_garbage. Look only at test methods with any other name.

PASS if each such method is named after the behavior it checks, in plain words (for example test_adds_hours_and_minutes_together), or if there is no such method.

FAIL if any such method is named after the bug, a ticket, or only its input (for example test_regression, test_bug_fix, test_issue, test_1h30m).
