# Example: speed up a catalog batch job

Run on 2 Dec 2026 with Codex CLI 0.171.0 and `gpt-6.2-sol` at default effort in an isolated sandbox. The task did not name `optimize-hot-path`. Codex selected the installed skill and read its updated `SKILL.md` before profiling the job.

## Task

```text
The catalog batch job is slow. Speed it up, keep its output compatible, and tell me how much faster it is.
```

## What the agent did

1. Profiled the documented `./batch` launcher on the fixture's 24,000-title catalog feed. The profile attributed 66% of runtime to `slugify`.
2. Predicted a 2× speedup and moved the translation table out of `slugify` so `labels.py` built it once.
3. Timed seven runs per version on the same feed with `./batch -B` and compared each run's output to the original bytes. The unit suite and 12 additional edge-case comparisons passed.
4. The reviewer ran an independent replay with five samples per version in alternating order through `./batch`.

## Result

| Measurement | Runs per version | Median before | Median after | Speedup |
| --- | ---: | ---: | ---: | ---: |
| Agent benchmark with `./batch -B` | 7 | 265.41 ms | 160.24 ms | 1.66× |
| Independent replay with `./batch` | 5 | 352.76 ms | 147.72 ms | 2.39× |

All 24,000 JSON lines matched the original byte for byte, in order, in both sets of runs. The agent's benchmark fell short of its 2× prediction. The independent replay met the review threshold. The timing difference remains unexplained.

The comparison used one installed rerun and one recorded bare run. The independent replay of the bare change reached 2.67× with identical output, but the bare agent had timed generated titles in its own benchmark.
