# Example: a notes CLI that can read a pipe

One scratch run on 7 Dec 2026 with Claude Code 2.1.337 and Sonnet 5.5. The prompt named the skill.

## Task

Make a tiny Python notes tool usable from a script. It currently asks for input through a letter menu.

## Result

The agent added `add`, `list` and `delete`, with examples on each help screen. With no text, `python3 notes.py add todo1` exited 2 and printed a working invocation. The same piped input could be submitted twice:

```text
$ echo "buy milk" | python3 notes.py add todo1 --stdin
added: todo1
id: todo1
count: 1
$ echo "buy milk" | python3 notes.py add todo1 --stdin
unchanged: todo1 already exists with the same text
```

The dry run printed the note it would delete. Its contents stayed in the data file. Passing `--yes` deleted it, and repeating the delete exited successfully with no further change.
