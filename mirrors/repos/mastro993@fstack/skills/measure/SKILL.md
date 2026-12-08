---
name: measure
description: Measure a number such as speed, size, or an eval score, or check a number someone else reported.
disable-model-invocation: true
---

# Measure

A number answers a question only together with its **spread**, how much it moves from run to run, and its **limiter**, what stops it from being twice as good. This skill answers a question about a number with a measured one, or **vets** a number someone else reported: from their evidence, and by rerunning it when you can. Both end on a **verdict**.

## Steps

1. **Claim.** Before running anything, write the claim you expect to make as one sentence naming the metric, the statistic, the size of the effect, and the workload: "thumbnail generation is 30% faster at p50 on the 2,000-image upload set". The runs test that sentence. Under it, write the decision the number feeds and the result that would change it. To vet, restate the reported number as that sentence and collect the evidence behind it: the script or command, the environment, the raw runs. When you can't rerun it (no access to the machine, data, or build), go to step 4 and answer from that evidence. Done when the claim sentence and the decision are written down.

2. **Script** the measurement so anyone can rerun it: one script that runs both sides, alternating A and B, checks the output of each run, and prints the raw values with each side's median, middle half (the runs between the 25th and 75th percentile), and range. Hold everything but the change fixed: the same inputs, machine, build, and settings on both sides, caches in the same state before each run, warm-up runs discarded. The output check proves the work ran: the output exists and is complete (a row count, a checksum, a sample of the output), with no work skipped, served from a cache, or short-circuited. Build it from the tools the project and machine already have; adding a tool is the user's call. Keep it where the repo already keeps benchmarks, otherwise in a scratch folder outside the source tree. Done when one command runs both sides end to end and reports any run whose output check fails as failed.

3. **Run.** Check the machine's load first and stop what you can. Load you can't stop gets recorded, and the alternation spreads it over both sides so both see the same noise. Side A is the **baseline**: the code as it stands, or for a single-number question, the number itself. Run each side at least 5 times after the warm-ups. When the gap between the medians is close to the middle half, add alternating runs, up to 30 per side, and pool every round into one median and range per side. A deterministic number (a build output's bytes, a count) needs only two identical runs, to show it doesn't vary. Write the **noise floor** under the claim: the run-to-run spread of the baseline. Done when every run passed its output check and each side has its raw runs, median, middle half, and range.

4. **Question the number.** Answer each question with evidence from your runs, or when vetting, from theirs:

   - **What limits it?** Ask "why not double?" and name the resource or code path that bounds the number (CPU, memory, disk, network, a lock), from a profile or counters taken during a run. Reading the code gives a guess, not a limiter.
   - **Was each side tuned like production?** The same build mode, configuration, and data size production uses, on both sides.
   - **Does it break physical limits?** A read faster than the disk allows, or a saving larger than the whole time the changed code took, measured something else.
   - **Were there errors?** Failed runs, retries, error lines in the logs.
   - **Does it reproduce?** A fresh rerun of the script gives the same verdict.
   - **Does it matter end to end?** The gain shows in the operation a user waits on, beyond the piece that changed.
   - **Did the work run?** Every run passed its output check; for a vetted number, their output shows the work done.

   A question the evidence can't answer stays open. Done when every question has an answer citing its evidence or is marked open.

5. **Verdict**: faster, slower, no difference, or inconclusive; for a single-number question, the number. Judge the gap between the medians against each side's middle half, since the full range only widens as runs are added: a gap inside the middle half is no difference, also after 30 runs per side. An open question that could explain the gap makes the verdict inconclusive. When the number judges a single change you wrote in this session, the verdict comes from a fresh subagent that didn't write the change, given only the claim sentence and the script: it reruns the script, answers step 4, and states the verdict. Without subagents, give it yourself and say the verdict isn't independent. Repeated attempts against one script take their verdicts as Climbs below sets out. Done when the verdict is stated against the claim sentence, and a verdict on a change you wrote came from the fresh subagent, is marked not independent, or is an attempt judged as Climbs sets out.

6. **Report.** Lead with the verdict, then the number with its run count, median and range, and limiter. For example:

   **Faster.** Thumbnail generation p50 dropped from 812 ms to 571 ms (−30%) on the 2,000-image upload set, 7 runs each, ranges 798–830 ms and 560–592 ms. Image decoding limits both sides.

   That one number goes in the PR or reply. The run details (environment, load, raw runs, and the seven answers) go in a file next to the script, linked from the PR or reply. Done when the reply carries the verdict and the number and says where the script and the details file are.

## Climbs

A **climb** chases one claim through many **attempts**, each one change measured by the same script. The caller drives the climb, keeps or reverts each attempt on its verdict, and keeps the log.

1. **Freeze** the script once steps 2 to 4 have built and vetted it. Run it on the slow case and on easy cases (inputs where the slow path barely matters) and show it separates them, the slow case's gap well outside the noise floor. Record the baseline and its noise floor, then commit the script. The **frozen** script runs unchanged for the whole climb; a script that must change ends the frozen period: rebuild it, freeze it again, and record a new baseline before the next attempt. Done when the committed script separates the slow case from the easy cases and the baseline and noise floor are recorded.

2. **Attempt.** Rerun the frozen script with the **current kept state** as side A (what the caller has kept so far, the code as frozen until then) and the attempt as side B, and judge it yourself, as step 5 judges: every run passed its output check, and the gap between the medians is judged against the middle half. A large win's verdict is the fresh one step 3 gets. Hand the caller the record: number, run count, medians, middle halves, verdict. Done when the verdict is stated and the record handed over.

3. **Fresh verdict.** Two results get a fresh subagent's verdict as step 5 gives it, the subagent started as the `check` role in [roles.md](../chef/roles.md), with the frozen script as the script: any attempt claiming a **large win**, as that attempt's verdict, and, when the caller asks at the climb's end, the whole climb's kept diff against the code the climb started from, measured with the latest frozen script and reported as step 6 says. A large win alone reaches the climb's target or alone moves the number by a quarter or more against the current kept state. Big jumps are where skipped work, a stale cache, or a broken output check hide, and a wrongly kept jump steers every attempt built on it; they are rare, so the check stays cheap. Done when every large win, and the final kept diff once asked for, carries a fresh verdict or is marked not independent.

## Eval scores

An eval score takes the same steps, with a trial in place of a run, and the gap counts only when it holds across trials. The output check reads what each trial did beyond its score: did it actually do the task? "Does it matter end to end" asks whether the scenario matters.
