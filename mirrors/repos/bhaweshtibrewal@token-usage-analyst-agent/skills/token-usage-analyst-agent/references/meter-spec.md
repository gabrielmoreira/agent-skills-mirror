# Usage meter spec

The shipped meter is `scripts/usage_meter.py`. Standard library only, read-only, counts only. This file says what it
computes so a reviewer can check it line by line.

## Modes

| Mode | Prints |
|---|---|
| `daily` | One line per day: runs, calls, peak context, the four token kinds, plus team rule counts and costs if set |
| `weekly` | Per ISO week: a totals row, then one row per task tag; then launches per tag |
| `carried` | Files read by at least `--min-runs` runs (default 3), with the run count |
| `run <id>` | Totals for one run id, session id or task tag |

Add modes in the same script if your team needs them. Keep the same counts-only rule.

## Rules built into the code

- A scope allow-list of project folders (`--scope`, repeatable). A file whose working folder is out of scope is skipped
  after reading only that field.
- No text fields are ever printed: no message content, no tool inputs except a file path, no tool results.
- The four token kinds are summed separately and never added together.
- One API call written as several lines (same message id) is counted once.
- A run = a sub-agent (its agent id) or the main session (its session id).
- Peak context per run = the largest single-call total of fresh input + cache writes + cache reads.
- Task tag = the first group of `--tag-regex` on the agent launch description, or `untagged`. A tag is linked to a
  sub-agent run when the transcript records which run a launch started (the `launch_result_agent` field).

## Team rules (opt-in)

Some teams set extra rules. Each is a flag with your own threshold, never a built-in rule:

| Flag | Counts |
|---|---|
| `--hard-limit <tokens>` | Runs whose peak context passes the limit |
| `--suite-pattern <regex>` | Shell commands that match, for example a whole test suite run |
| `--message-tool <name>` | Calls of the tool used to message other agents (check by hand which came after a hand-back) |

## Cost view (optional)

`--prices <file>` reads a JSON table: `read_date`, `source` and, per model, the price per million tokens for `input`,
`cache_write`, `cache_read` and `output`. Copy prices from the provider's pricing page and write the date you read it.
The meter prices each kind and prints each cost separately. Models missing from the table are counted, not guessed.

## Tests

`tests/fixtures/` holds invented transcript lines: a main session, a tagged and an untagged sub-agent, a run past a
limit, a duplicated call line, an out-of-scope session and a message tool call. A test fails if any output line holds
the fixture's text content.

## Cross-check

```
Run <tag> | meter peak <n> | tool-reported peak <n> | match yes/no
```

Three rows in the hand-off. Investigate any mismatch.
