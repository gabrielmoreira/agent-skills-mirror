# Plan file format

```text
GOAL: a bird-count page with a form and an API
T1 | owner: api-builder | writes: server/birds/, tests/birds/ | needs: - | done: `pytest tests/birds -q` passes
T2 | owner: ui-builder | writes: web/birds/form.tsx | needs: - | done: web/birds/form.tsx exists
T3 | owner: reviewer | writes: none | needs: T1, T2 | done: review/findings.md exists
GATES: none
```

| Part | Rule |
|---|---|
| GOAL | One sentence. The requester's words if they gave them |
| Task id | Short, unique, letters and digits |
| owner | Exactly one agent or role |
| writes | Files or folders this task may change, or `none` |
| needs | Task ids that must hand back first, or `-` |
| done | A backtick command plus the output it must show, a path that must exist, a URL or a number with a unit or comparison (`>= 3 rows in out.csv`). Never "looks good", "passes" alone or a bare number |
| GATES | What a person must approve (spend, legal words, messages to real people), or `none` |

## Rules the checker enforces

- Two tasks that can run at the same time never write the same path. A folder overlaps every file inside it.
  If two tasks need one file, run them in sequence (add `needs`) or split the file first.
- Every `needs` points at a real task and there are no loops.
- Inputs are file paths or a pointer like "result of T1", never pasted text.
- No agent task claims to complete an item from the GATES list.
