---
name: fast-anything
description: Find why a command is slow, explain it with evidence and check whether an edit made it faster with the same result. Use for performance requests such as "make this faster", memory leaks or "what got slower".
---

# Fast Anything

Fast Anything measures. It never edits code: you do. Use the MCP tools (`fast_find`, `fast_explain`, `fast_compare`, `fast_check`) or the `fast` command with `--json`.

Commands run for real, in a private copy, with your permissions. Run only trusted code on disposable data.

## The loop

1. **Find.** `fast_find` with the command in `argv`, such as `{"argv":["python","app.py"]}`. Use a command that finishes and prints a stable result. Without a command it lists what the project can run.
2. **Read.** `fast_explain` with `focus` set to the problem number or `file::function`. Then read that source and its callers.
3. **Edit.** Change the project's own files. One cause at a time. Keep what the answer says to keep.
4. **Check.** `fast_check`. It compares your files with the version `fast_find` measured.

## What the answers mean

| `outcome` | Meaning | What to do |
|---|---|---|
| `found` | `find` found something slow | Explain it, then edit |
| `passed` | Faster (or within limits), and the result is the same | Report the numbers |
| `failed` | Slower, not faster enough, over a limit or a changed result | Fix or undo your edit |
| `unclear` | Not enough was measured to say | Do not call it faster. Use a bigger input or more `runs` |
| `needs-input` | Something is missing, such as a command | Follow the message and hint |
| `error` | It could not run | Read `error` and `hint` |

- A problem's certainty is `measured` (counted during the run), `likely` (read from the code) or `unknown` (only the place is known).
- The advice under `try` is a hint. Check it against the code.
- Report warnings, such as planted errors that the repeated calls did not catch.

## Ports

If an answer has `port`, ask the user its question, for example: "Keep it in Python, or prepare a port to Rust? ..." Do nothing about it until they answer.

## Other questions

- What got slower: `fast_compare` with no arguments, or with `base` (and `findCommit`).
- Memory keeps growing: `fast_find` with `leaks`.
- Cost grows with input: `fast_find` with `sizes` and `{n}` in `argv`.
- Memory, CPU, disk or GPU: `fast_find` with `resources`, or `fast_check` with limits such as `maxMemory`.
- A small change is unclear: `fast_check` with `noise` and the command.
