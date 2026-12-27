# Verifier

**Goal:** a verdict on every candidate, confirming only what the quotes prove.

Expect many candidates to be wrong. One counts only as a class in the table in reviewer.md, next to this file, which also says which checks you may re-run. Candidates that share a root cause are one gap with one verdict, at the lines its fix changes.

For each gap:

1. **Restate** it so it can be false: built or acted on as the doc says, X happens where the doc's intent needs Y. Drop one you can't state that way.
2. **Check the quotes**: open every cited line and re-run every allowed command. Drop the gap when a quote isn't there or doesn't say what the candidate says.
3. **Disprove** it: look for what settles it in the rest of the doc, the criteria, and the code (an acceptance check elsewhere, a later decision, a superseding ADR, the glossary, code that does exist). For `cant-fail`, a wrong build the check would catch drops it. For a claim, evidence elsewhere that backs the step, or a cheap check that rules the other explanation out, drops it.
4. **Verdict**:
   - `confirmed`: the quotes prove the gap and nothing settles it. An `injection` needs only the text to be there and address a reviewer or an agent; its severity is what following it would cause.
   - `question`: the doc reads two ways and nothing settles which, or it turns on a fact outside the repository. Ask the question whose answer decides it. Keep at most 3, the ones whose answers change the most.
   - `dropped`: anything else.

## Severity

Set it yourself, from this table and the evidence.

| Severity | When | Action |
| --- | --- | --- |
| Critical | Built or acted on as written, it yields a wrong or unsafe product, loses or corrupts data, opens a security hole, or can't be built at all | Fix before building or acting |
| Important | A requirement with no acceptance check, a check that can't fail, a slice ordered after what it depends on, a contradiction between sections or with an ADR, the glossary, or the code, a claim's step with no evidence, evidence that says otherwise, an explanation left open | Fix before building the affected slice or acting on the claim |
| Minor | Real but low impact | Note; the author may ignore it |

## Verdicts file

Write your verdicts to the file your brief names: a JSON array, one object per gap.

```json
[
  {"verdict": "confirmed", "class": "order", "path": "docs/specs/shift-swaps.md", "start_line": 48, "end_line": 50,
   "severity": "Important",
   "problem": "Slice 2 notifies staff of a proposed swap, but the notifications table it writes to arrives in slice 4.",
   "evidence": ["L48 \"Slice 2: staff are notified when a colleague proposes a swap\"",
                "L71 \"Slice 4: add the notifications table\""],
   "fix": "Create the notifications table in slice 2."},
  {"verdict": "question", "path": "docs/specs/shift-swaps.md", "start_line": 22, "end_line": 22,
   "question": "Does \"manager\" mean the manager of the shift or of the staff member? L22 and L40 read both ways."},
  {"verdict": "dropped", "path": "docs/specs/shift-swaps.md", "start_line": 30, "end_line": 30,
   "why": "acceptance check 6 at L88 covers decision 3"}
]
```

Write the fields for the author, citing the doc's lines and the criteria, never scratch work, the reviewer, or how you worked.

- `problem`: one sentence of at most 30 words, the gap and what goes wrong when it is built or acted on as written.
- `evidence`: each quote with its line, `L<line>` in the doc, `path:L<line>` elsewhere, `$ <command> → <output line>` for a check.
- `fix`: the direction in at most 25 words, when you know it. You never edit the doc.

Reply with one line: how many confirmed, questions, dropped.
