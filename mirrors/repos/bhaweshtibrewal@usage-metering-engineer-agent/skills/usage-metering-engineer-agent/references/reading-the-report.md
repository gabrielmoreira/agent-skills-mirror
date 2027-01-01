# Reading the report

Start with the shape, then the outliers.

## Patterns worth a finding

| Pattern | What it suggests | One change to try |
|---|---|---|
| A few runs hold most of the peak | Long runs that never checkpointed | Set a checkpoint: commit, write a hand-off note, start fresh |
| Many runs marked over peak | The warn level is low or briefs are too big | Shorter briefs with paths, not pasted text |
| High cache_write, low cache_read | The cache is rebuilt instead of reused | Keep the stable part of the prompt at the start |
| Many untagged launches | Spend cannot be split by task | Tag every launch at the start of its description |
| One day spikes | A loop, a retry storm or a big research fan-out | Look at that day's runs table |
| Output is tiny next to context | The agent reads far more than it writes | Narrow the read list |

## Choosing --warn-peak

Pick a level well below your model's context window, for example a third to a half of it. Tune it to your setup.
The point is to see which runs got close to the edge, not to hit a magic number.

## Writing the hand-back

- One short table.
- At most three findings, each with the command that shows it.
- One change per finding. Then measure again after the change with the same window length.

## Worked report

See `worked-example.md` for an invented week read end to end, with a price sheet estimate.

## Compaction check per model

Models do not all obey the configured compaction window. Check it from the logs:

`why` prints the number of compactions of a run and the largest size before one. In `--json` every size is listed.

1. Run `why --json --top 50` and take the runs with a size under `compactions`.
2. Compare with the configured window for that model (key `compaction_window`, default 400000 tokens).
3. Flag any model whose compactions land well past the window (default: more than 10 percent over). One model can fire
   far past the setting while others obey it.
4. Report the flagged model, the count and the largest size seen. Suggest a lower checkpoint for runs on it.
