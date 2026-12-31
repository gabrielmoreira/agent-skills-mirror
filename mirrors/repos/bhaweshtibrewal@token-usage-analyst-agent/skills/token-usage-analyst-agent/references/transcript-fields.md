# Transcript fields the meter reads

Most agent tools write one JSON object per line per event. Field names vary by tool and version, so confirm them on
your own files first. These are the usual ones.

## Per event

| Field | Use |
|---|---|
| `sessionId` | Groups events into a session |
| `cwd` | Working folder, for the scope check |
| `timestamp` | Week and day bucketing |
| `type` | Separates assistant turns from user and tool events |
| `message.model` | Model routing checks |
| `isSidechain` or an agent id | Separates sub-agent runs from the main session |

## Usage block (on assistant turns)

| Field | Token type |
|---|---|
| `input_tokens` | Fresh input |
| `cache_creation_input_tokens` | Cache writes |
| `cache_read_input_tokens` | Cache reads |
| `output_tokens` | Output |

## Fields to count, never print

| Field | Count |
|---|---|
| Tool use name | Calls per tool |
| Tool use input file path | Files read in full (path only) |
| Agent launch description | The task tag prefix only |

## Never read into output

Message text, tool inputs beyond the path, tool results and anything that may hold a secret.

## Other tools' formats

Field names differ between tools and versions. The meter's `FIELD_MAP` is the extension point: write a small JSON file
with only the keys that differ and pass it with `--field-map`.

| Meter key | Default (Claude Code style) | What to look for in another tool |
|---|---|---|
| `session` | `sessionId` | A conversation or thread id |
| `agent` | `agentId` | A sub-agent or worker id, if any |
| `cwd` | `cwd` | The working folder or project path |
| `timestamp` | `timestamp` | An ISO date and time |
| `type` / `assistant_type` | `type` / `assistant` | How model turns are marked |
| `message_id` | `message.id` | The id of one API call |
| `usage_input` and the other usage keys | `message.usage.*` | Token counts per call |
| `launch_result_agent` | `toolUseResult.agentId` | Where a launch records the run it started |

Confirm each on your own files before trusting a report. If a field is missing, that table reads "no data".
