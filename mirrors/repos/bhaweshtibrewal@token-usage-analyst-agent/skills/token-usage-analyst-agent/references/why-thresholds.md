# The eight splits of `why`: what each means and what to do

`python3 scripts/usage_meter.py why` prints them. A share is a share of cost: each kind of token weighed by the list price in
`scripts/prices.json` (read 31 Dec 2026 from https://platform.claude.com/docs/en/about-claude/pricing). Raw tokens are never added
up, because a cached token on Opus 5.6 costs 1/20 of a fresh one.

Thresholds are rules of thumb unless a source is named. Yours may differ: look at which line moves, not at one number.

| Split | Look when | It usually means | Change to try first |
|---|---|---|---|
| Helpers against the main session | over 50% | Helpers get wide questions or a top model | One narrow question each. `model: haiku` or `sonnet` for the ones that only read |
| Heaviest tenth of the sessions | over 50%, from 10 sessions | One kind of work never gets cleared | `run <session id>`, then split that work with a saved hand-over |
| Cache writes | over 40% | A break longer than the cache lives, a model switch or many short sessions with a large start | Clear before a break. Choose the model at the start |
| Starting load, median | over 30,000 tokens | Long instruction files, notes or tools loaded up front | `/context`, then move or switch off the largest |
| Calls above the warn line | over 10% above 200,000 (`--warn-line`) | Sessions run past the point where a fresh start is cheaper | Save state in a file, `/clear`, go on from the file |
| Largest tool results | one over 10,000 tokens | Full test logs, whole pages or long lists | Last 100 lines, a filter or a count |
| Files read by many runs | 3 or more runs | The same facts are looked up again and again | One page of facts with line numbers |
| Top effort levels | over 30% of calls | The highest effort is the habit, not the choice | A lower level for simple work, after 10 tasks on both |

Sources, read 31 Dec 2026:

- 10,000 tokens is where Claude Code itself warns about one tool result of a connected server
  (https://code.claude.com/docs/en/mcp).
- Claude Code's own example session starts with 7,850 tokens before the first prompt, our sum of its table
  (https://code.claude.com/docs/en/context-window). 30,000 is about four times that.
- How long the cache lives and what ends it: https://code.claude.com/docs/en/prompt-caching.

Use `why` when there is no earlier period to compare with. With one, `compare` is the better question: a week that is over every
threshold and cheaper than the last needs no change today.

## What it does not see

- Pictures in tool results and work outside these logs. Tool output is estimated at 4 characters per token.
- Whether a run was needed or good. A high share can be the right share.
- Logs that were already cleaned up. Claude Code removes session files after 30 days by default (`cleanupPeriodDays`,
  https://code.claude.com/docs/en/costs, read 31 Dec 2026). Run it before that or raise the setting.
- Several copies of one session: a call that sits in two files is counted once.
