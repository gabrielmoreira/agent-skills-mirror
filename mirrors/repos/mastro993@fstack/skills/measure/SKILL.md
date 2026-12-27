---
name: measure
description: Measure a number such as speed, size, or an eval score, or check a number someone else reported.
disable-model-invocation: true
---

# Measure

**Goal:** a verdict on a number (faster, slower, no difference, inconclusive, or the number itself) with its spread and what limits it.

1. Write the claim before running anything: metric, statistic, size of the effect, workload. Add the decision it feeds. To check someone else's number, collect their script, environment, and raw runs; when you can't rerun it, go to step 4.
2. Write one script that runs both sides alternately under the same conditions, drops warm-ups, checks that each run's output is complete, and prints raw values, median, middle half (25th to 75th percentile), and range. Use tools the project already has. Keep it where the repo keeps benchmarks, else outside the source tree.
3. Run each side at least 5 times; add rounds, up to 30, while the gap is close to the middle half. A number that can't vary needs two identical runs. Record the machine's load.
4. Answer each from evidence, or mark it open: What limits it (from a profile, not from reading)? Was each side built and configured like production? Is it physically possible? Were there errors? Does it reproduce? Does it show in what a user waits on? Did the work really run?
5. Give the verdict. A gap inside the middle half is no difference. An open question that could explain the gap makes it inconclusive. When you wrote the change, a fresh subagent gives the verdict from the claim and the script alone; without subagents, say it isn't independent.

An eval score works the same way, with a trial in place of a run. Check that each trial did the task.

## Climbs

Many attempts at one claim, each measured by the same script:

1. Show the script tells a slow case from an easy one, record the baseline and its spread, and commit it. If it has to change, start over with a new baseline.
2. Measure each attempt against what has been kept so far, and judge it yourself.
3. Get a fresh REVIEW agent's verdict on any attempt that reaches the target alone or moves the number by a quarter or more, and on the whole kept diff when the caller asks.

**Reply:** the verdict, then the number with its run count, median, range, and limiter, and where the script and the run details are. For example: **Faster.** Thumbnail p50 dropped from 812 ms to 571 ms (−30%) on the 2,000-image set, 7 runs each, ranges 798–830 and 560–592 ms. Image decoding limits both sides.
