# The decisions log

`.100x/decisions.tsv` is the owner's window into the night. Six tab separated columns, append only, one row per decision. `100x claude log` writes it.

| Column | Holds |
|---|---|
| ts | added for you |
| phase | `start`, `frame`, `core`, `pivot`, `build`, `depth`, `polish`, `round`, `must-not-break`, `review`, `ship`, `ops`, `resume`, `cut`, `done` |
| decision | what you chose, in one sentence |
| why | the reasoning, in one sentence |
| evidence | how you know. A command, a count, a screenshot path, or the word `guess`. Start with `measured.`, `inferred.` or `guess.` |
| result | what happened. `keep`, `revert`, `open`, `done`, or the number |

`100x claude log <phase> "<decision>" "<why>" "<evidence>" "<result>"`. `100x claude log` stores missing evidence as `guess, no evidence yet`, so supply real evidence whenever it exists. `100x claude log --tail 10` shows the latest rows.

## Write a row when

Someone could reasonably have chosen differently. A reading of the brief, a taste fork, a pivot, a cut. A rejected finding, a deferral, a skipped stage. A failure and what you did about it. Leave out routine edits and sensitive values.

## Weak and strong

Weak. `build | Added the shop | Needed | | done`

Strong. `depth | Built a theme switch with dark as default, behind features/theme | The owner asks for options at taste forks and dark makes the bloom colors pop | measured. shots pass-2 dark vs light, weak 4 vs 9 | keep`

Strong. `review | Rejected F4, "pause button too small" | The button is 48 px at every phone size | measured. shots pass-3 phone-se, tapTargets 0 weak | keep`

Strong. `ops | Checked prices against a local fixture | No live service was requested | measured. 4 prices matched and 1 expired offer was rejected | open`

## The last rows

The log ends with a `done` row written after `100x claude finish` succeeds. A log whose last row is not `done` tells the owner the run did not end cleanly.
