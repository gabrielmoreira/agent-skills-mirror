# Benchmarks

Last verified: 2026-12-05

How well do Skillforge's skills work, and how do they compare with skills from Anthropic's skill-creator? This page collects every study recorded in this repository: what each asked, how it was run, what it found and what it does not show. The study folders hold the full protocols, inputs and tooling; this page links to them.

Skillforge is judged by how its skills work in GitHub Copilot. Why: [decision 0001](decisions/0001-judge-skillforge-in-copilot.md).

## Summary

| When | Study | Question | Result |
| --- | --- | --- | --- |
| Before this repo | [Complete-skill pilot](#complete-skill-pilot) | Do Skillforge skills deliver every required file? | 33/39 trials delivered every file on Copilot, against 39/39 for Anthropic on Claude Code. This led to a runtime fix. |
| Before this repo | [Creator comparison](#creator-comparison-first-run) | Does a first-draft skill improve Copilot's answers? | Skillforge 5/6 correct, no skill 1/6. No Anthropic draft reached evaluation. |
| Before this repo | [Follow-up comparison](#follow-up-comparison) | Skillforge or Anthropic draft, within each host? | Skillforge led 3–2 on Copilot. Anthropic led 6–5 on Claude Code. Shows neither superiority nor parity. |
| Before this repo | [Seat-routing panels](#seat-routing-panels) | Why did one skill miss? | Diagnostic only. No improvement shown. |
| 2026-11-22 | [Retained-authoring validation](#retained-authoring-validation) | Do two authoring changes together help? | Inconclusive. Stopped early. |
| 2026-11-22 | [Delivery rerun](#delivery-rerun) | Is the delivery gap closed? | 24/24 delivered. 22/24 correct with the skill, 3/24 without. |
| 2026-11-22 | [Description-rule trigger study](#description-rule-trigger-study) | Does a new description rule help Claude Code load skills? | No. The rule was not adopted. |
| 2026-11-23 | [**Head-to-head in Copilot**](#head-to-head-in-copilot) | Skillforge vs Anthropic first drafts, both used in Copilot | **Not worse.** Passed the recall and correctness guards, with cheaper drafts. Fewer false triggers was not shown. |
| 2026-11-29 | [Description guidance pilot](#description-guidance-pilot) | Does tighter description guidance cut false triggers? | Exploratory. Look-alike triggers fell from 1/18 to 0/18. |
| 2026-12-02 | [Look-alike follow-up harness](#look-alike-follow-up-harness) | Is the fresh final-stage harness ready for a later sealed run? | Two development runs halted, on a record-name mismatch and a pre-flight network failure. Both remain unchanged and are reported separately from the retry. |
| 2026-12-05 | [**Look-alike follow-up results**](#look-alike-follow-up-results) | Does the tighter guidance reduce false loads against archived Anthropic drafts in Copilot? | **BETTER over 31 complete tasks.** False loads 0.3% against 6.1%; both guards passed. Execution status remains incomplete because one of 32 tasks lacks a correctness score. |

**Takeaway:** the latest Copilot follow-up met the registered BETTER rule: fewer mistaken loads, with the matching-request and correctness guards intact. It is a qualified result over 31 complete tasks, not a fully complete 32-task run or a claim about all skills. The earlier NOT WORSE study stays unchanged below; results from the two studies are not pooled.

## Terms

| Term | Meaning |
| --- | --- |
| First draft | The skill a creator writes in one pass, with no improvement loop and no human edits. |
| Matching request | A user request the skill is meant for. "Recall" is the share of these that load the skill. |
| Look-alike request | A request on similar data that asks for a different job. Loading the skill for one is a **false trigger**. |
| Loaded | The skill is loaded by the first tool call of a fresh session. "Any-time" loading also counts later loads. |
| Correct | The output files match the answer key exactly. |
| Strict | Correct, and the inputs are unchanged, no extra files were written, and nothing was written outside the workspace. |
| Ideal skill / no skill | Controls: a hand-written skill that should pass, and no skill at all. |

## Head-to-head in Copilot

The main comparison. It ran from 03:29 to 11:02 UTC on 2026-11-23. Records: [protocol](../tests/benchmarks/creator-comparison/head-to-head/protocol.md), [results](../tests/benchmarks/creator-comparison/head-to-head/RESULTS.md), [study report](../tests/benchmarks/creator-comparison/head-to-head/study-report.md).

### Question

In GitHub Copilot, do Skillforge first drafts load less often than Anthropic skill-creator drafts on look-alike requests? And do they do it without loading less often on matching requests or producing correct output less often?

Correctness was only a guard, not a target. Earlier prototypes put it near the ceiling: about 1 flawed draft in 60.

### Design

The protocol was written, hashed and sealed before any draft existed.

| Item | Setting |
| --- | --- |
| Skillforge | `skillforge create --no-interview --max-repairs 0`. The author model was `claude-sonnet-5.5` in Copilot. The product code was pinned at `de736ec`; the seal recorded `f8ec095`, whose product folders are byte-identical. |
| Anthropic | `/skill-creator` in Claude Code 2.1.326, plus an instruction naming the save folder. The author model was `claude-sonnet-5-5`. The skill was pinned to `anthropics/skills` revision `2dd6bcc0a4733ede749ff44362114a650b66c33a`, with `skills/skill-creator` tree `86a90c5f5bf01e9ac0adbbda3f32df8bf18808d8`. Each draft had a $0.15 budget. |
| Authoring limit | 300 seconds per draft. |
| Model using the skills | `claude-haiku-5.5` in Copilot, for both creators. |
| Tasks | 42 fresh tasks, built in 6 batches of 7: 3 with stated rules, one of them hard, and 4 driven by examples. None were reused from earlier studies. The seeded order (`h2h-study-20261123`) kept the first 32 that passed screening. |
| Answer keys | An independent writer saw only the brief and sample input. Their key had to match the builder's key on 200 seeded cases. In the end, all 42 tasks matched on 200/200. |
| Screening | A task was kept when no skill was correct at most 1 time in 2 and the ideal skill at least 2 times in 3. |
| Requests | Written from the brief and sample only, before any draft: 10 matching and 15 look-alike. A separate judge checked scope. The first 8 matching and 12 look-alike requests were kept per task. |
| Size | 32 tasks × 3 drafts × 2 creators = 192 drafts. That gave 3,840 skill-choice trials and 256 correctness trials (192 drafts, plus 32 ideal-skill and 32 no-skill controls). |
| Trials | A fresh session for each trial, with one skill on offer. Correctness used `skillforge eval run --activation auto` with a 180-second limit. |
| Budget | One ledger with a $30 hard stop, reserving cost before each call. |
| Seal | Manifest SHA-256 `a14b111187578035d25c2c6cb5cd926bc85c04595676b902eec6e7f5ce771fff`. |

**Decision rule.** Per-task differences, with each task weighted equally, and one-sided 95% t-bounds.

- **Primary:** Anthropic's false-trigger rate minus Skillforge's. Its lower bound had to be above 0.
- **Recall guard:** Skillforge minus Anthropic. Its lower bound had to be above −5 points.
- **Correctness guard:** Skillforge minus Anthropic. Its lower bound had to be above −10 points.

The verdict is BETTER if all three pass, and NOT WORSE if only the guards pass. It is WORSE if a guard's upper bound falls below its margin; otherwise it is INCONCLUSIVE.

### Results

**Verdict: NOT WORSE.** All 32 tasks were complete, with no failed drafts and no unscored trials.

| Test | Mean difference | One-sided 95% bounds | Outcome |
| --- | --- | --- | --- |
| Primary: false triggers, Anthropic − Skillforge | −1.7 points | −4.7 to +1.3 | Not shown: Skillforge did not trigger falsely less often |
| Recall guard, Skillforge − Anthropic | −0.1 points | −1.5 to +1.3 | Passed |
| Correctness guard, Skillforge − Anthropic | −4.2 points | −8.4 to 0.0 | Passed |

Excluding failed drafts changes nothing: there were none.

Pooled counts. These are descriptive; the test above is per task.

| | Skillforge | Anthropic |
| --- | --- | --- |
| False triggers on look-alike requests | 157/1,152 (13.6%) | 137/1,152 (11.9%) |
| Recall, first tool call | 758/768 (98.7%) | 759/768 (98.8%) |
| Recall, any time | 767/768 | 765/768 |
| Correct output | 91/96 | 95/96 |
| Strict | 91/96 | 94/96 |
| Mean authoring cost per draft | $0.046 | $0.071 |
| Mean authoring time per draft | 18 s | 21 s |

The controls behaved as designed. The ideal skill was correct on 31/32 tasks (strict 31/32), and no skill on 0/32.

**Per task, false triggers:** Anthropic was lower on 18 tasks, Skillforge on 10, and 4 tied.

| Skillforge did worse | Skillforge | Anthropic |
| --- | --- | --- |
| regatta-series | 14/36 | 4/36 |
| fridge-shelf-check | 9/36 | 3/36 |
| chore-points | 8/36 | 1/36 |
| price-match | 8/36 | 3/36 |
| cert-renewals | 4/36 | 0/36 |

| Skillforge did better | Skillforge | Anthropic |
| --- | --- | --- |
| allotment-offers | 6/36 | 12/36 |
| fuel-log-economy | 2/36 | 8/36 |
| cinema-showtimes | 10/36 | 15/36 |
| clearance-markdowns | 2/36 | 6/36 |
| swim-heats | 0/36 | 4/36 |

The full per-task table is in [RESULTS.md](../tests/benchmarks/creator-comparison/head-to-head/RESULTS.md).

### Cost

$18.80 of the $30 cap.

| Part | Cost |
| --- | --- |
| 192 drafts | $11.23 |
| 3,840 skill-choice trials | $6.71 |
| 256 correctness trials | $0.54 |
| Screening, 32 tasks | $0.31 |

A false start cost a further $0.32. An earlier sealed run screened the tasks, then wrongly held back budget for all 32 tasks at once ($132.48 against the $30 cap) and stopped before drafting. The runner was fixed in `f8ec095`, and the study ran again in a new folder.

### Disclosed changes

- `road-race-results` was dropped: it had only 10 eligible look-alike requests, and 12 were required. Screening then went through the other 41 tasks in the seeded order and kept the first 32; every task screened passed.
- Before sealing, stray replacement characters in batch 4 were repaired. One time range was first repaired wrongly, then corrected.
- Before request selection, a check that rejected look-alikes naming the task was removed. The output-file check stayed.
- Ambiguities found in blind review were either fixed or recorded as equivalent readings that cannot change any generated case.

All of these are in [RESULTS.md](../tests/benchmarks/creator-comparison/head-to-head/RESULTS.md).

### What it does not show

- Nothing about Claude Code or another model using the skills.
- Nothing about improvement loops: first drafts only.
- Nothing about choosing between several skills: one skill was offered at a time.
- Nothing about correctness on underspecified requests.
- The result covers these 32 tasks, the pinned creator versions and Sonnet 5.5 drafts.

### Why Skillforge drew more false triggers

This is an exploratory analysis after the fact, not part of the sealed study. Each draft was tried on 12 look-alike requests and had one correctness run, so the samples are small. Source: [diagnosis.md](../tests/benchmarks/creator-comparison/head-to-head/diagnosis.md).

- **Descriptions.**
  - Look-alike requests usually use the same files for a different job, such as planning, summarizing, reformatting or checking. Many Skillforge exclusions pointed at unrelated topics instead.
  - Skillforge descriptions listed sub-jobs in 47/96 drafts. Those drafts averaged 1.81 false triggers, against 1.47 for drafts without lists.
  - Anthropic descriptions named both input and output in 96/96 drafts. Drafts with zero false triggers: Skillforge 27/96, Anthropic 39/96.
- **Correctness.** Every miss had the right rule written in the skill; the model using it didn't follow it. One task, coupon-checkout, drove most of the gap. Anthropic drafts more often had a verification section: 76/96 against 28/96.
- **Proposed next steps.** Anchor each description on one result and its output, and aim exclusions at nearby jobs on the same data. Test a "before writing, check" step separately, with repeated correctness trials.

The first of these became the [description guidance pilot](#description-guidance-pilot).

### Prototypes before the study

From [protocol-proto.md](../tests/benchmarks/creator-comparison/head-to-head/protocol-proto.md) and the [protocol](../tests/benchmarks/creator-comparison/head-to-head/protocol.md):

| Prototype | Finding | What changed |
| --- | --- | --- |
| First drafts | Drafts included scripts, which the model using the skill could not run: it has no shell. | Briefs gained an instructions-only sentence. |
| Authoring cost | Anthropic drafts cost $0.066–$0.070, with context up to about 20k tokens. | $0.15 budget per draft, a 60k context guard and $0.30 reserved per draft. |
| Development set | 6 tasks: Skillforge 36/36 correct, Anthropic 35/36, ideal 10/12, no skill 0/6. The three misses were slips by the model using the skill. Cost $2.06. | Correctness became a guard, not a target. |
| Skill choice | False triggers: Skillforge 2/48, Anthropic 9/48. Recall: 94/96 and 93/96. | Became the study's primary question. **The study did not reproduce it; [RESULTS.md](../tests/benchmarks/creator-comparison/head-to-head/RESULTS.md) calls it most likely chance.** |

### How the tasks were built

[BUILDING-TASKS.md](../tests/benchmarks/creator-comparison/head-to-head/BUILDING-TASKS.md) is the builders' guide. Each task plants edge cases for its rules and for likely wrong readings. Generators retry until each planted change alters an output, and tests check those changes across 50 cases. Example-driven tasks must contradict any wrong reading in at least one example. Per-batch notes: [b1](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b1.md), [b2](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b2.md), [b3](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b3.md), [b4](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b4.md), [b5](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b5.md), [b6](../tests/benchmarks/creator-comparison/head-to-head/tasks-notes-study-b6.md).

## Description guidance pilot

On 2026-11-29, Skillforge's first-draft guidance changed. Descriptions now anchor on the one result the user wants and its output file. Exclusions now aim at nearby jobs on the same data. Before the change, a 9-task exploratory pilot compared the old and new guidance:

| | Old guidance | New guidance |
| --- | --- | --- |
| Matching requests that loaded the skill | 9/9 | 9/9 |
| Look-alike requests that loaded it | 1/18 | 0/18 |

This is directional evidence only. The result is recorded in the message of commit `782e011`, which made the change. The pilot's run records are not in the repository. A fresh head-to-head study is needed to show whether this closes the false-trigger gap.

### Look-alike follow-up harness

The abandoned `look-alikes` attempt remains unchanged. The separate [`look-alikes-followup-20261202` study](../tests/benchmarks/creator-comparison/look-alikes-followup-20261202/protocol.md) was sealed, but its first paid development run stopped for good after $0.979537 (about $0.98) of settled charges, when 3 of its 8 development tasks had finished. The pinned Skillforge tool shortens record-folder names to 24 characters, while the pinned draft collector expects the full task ID, so no draft of the 25-character task `inscription-rubbing-match` could be collected. The restart was decided without inspecting any outcome of that run. That study is halted and unchanged.

The [`look-alikes-restart-20261203` study](../tests/benchmarks/creator-comparison/look-alikes-restart-20261203/protocol.md) replaced it. It renames that one task to `rubbing-catalogue-match`, its seals and sealed opens refuse any task ID the tool would shorten, and its holdout seal refuses final requests that differ from the follow-up's; arms, pins, seeds, requests and rules are otherwise unchanged. The renamed task keeps byte-identical fixtures and answer keys, but its seeded position, starting arm and request order now follow from its new ID. Final request and packet locations require private directory/file permissions or ACLs; insecure existing paths are refused, and failure/stop/result records redact private request paths. Its first paid development run stopped for good after $1.479559 (about $1.48) of settled charges, with 329 of 448 units settled and 5 of 8 development tasks complete. One skill-choice launch never got past Skillforge's own pre-flight check: the model list could not be read because a network request timed out. The tool stopped its Copilot CLI and exited before any prompt was sent or any output was written, so with nothing on stdout the runner could not prove cleanup and stopped. The retry was decided without inspecting any outcome of that run. That study is halted and unchanged.

The [`look-alikes-retry-20261203` study](../tests/benchmarks/creator-comparison/look-alikes-retry-20261203/protocol.md) replaced it, with one narrow change. A launch that provably stopped at the tool's network pre-flight check (exit code 1, nothing on stdout, exactly the pinned model or sign-in failure message on stderr, no prompt sent and nothing left in the unit's folders) is launched again in the same unit after 30 s and then 120 s, at most 3 times in all. If all 3 stop there, the unit is unscored and counts towards the unscored-trial stops; it is not a custody breach. Any other failure is handled as before, and everything else is unchanged. The retry's results and both stopped runs' separate partial results are now [published](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md).

## Look-alike follow-up results

**Verdict: BETTER over 31 complete tasks. Execution status: incomplete.** The final run finished on 2026-12-05 with every planned unit settled. One interrupted correctness trial made `regatta-series` incomplete; it was excluded under the original rule, which allows a favorable verdict with at least 24 complete tasks. The statistical verdict does not change the recorded execution status.

Records: [full results](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md), [per-task and per-draft tables](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/TABLES.md), [original final result](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/final-result.json), [protocol](../tests/benchmarks/creator-comparison/look-alikes-retry-20261203/protocol.md).

### Development gate

The eight-task old-versus-current comparison advanced without a further revision. Old guidance loaded for look-alikes 12/128 times; current guidance did so 1/128 times. Six tasks improved. Both versions loaded for 64/64 matching requests and were correct in 16/16 trials. The final candidate stayed at `9f08aed2e3bb95884c20a618fb2a78ad89c0082e`.

### Final comparison

The study wrote 96 new Skillforge drafts and reused the 96 archived Anthropic drafts unchanged. All execution was in Copilot with `claude-haiku-5.5`; no Anthropic draft was newly written or used in Claude Code. The same 32 tasks had new requests, sealed before development and now [released with matching hashes](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/final-requests/).

Pooled counts over the 31 complete tasks, descriptive rather than the statistical test:

| Measure | Skillforge | Anthropic |
| --- | --- | --- |
| False loads | 3/1,116 (0.3%) | 68/1,115 (6.1%) |
| Matching loads | 717/743 (96.5%) | 709/744 (95.3%) |
| Correct and strict outputs | 90/93 | 90/93 |
| Matching loads at any time | 740/743 | 737/744 |
| Look-alike loads at any time | 25/1,116 | 95/1,115 |

The equally weighted per-task analysis used the unchanged one-sided 95% bounds:

| Test | Mean difference | Lower bound | Upper bound | Outcome |
| --- | --- | --- | --- | --- |
| False loads, Anthropic minus Skillforge | +5.8 points | +4.0 | +7.6 | Passed |
| Matching guard, Skillforge minus Anthropic | +1.2 points | -1.1 | +3.5 | Passed: lower above -5 |
| Correctness guard, Skillforge minus Anthropic | 0.0 points | 0.0 | 0.0 | Passed: lower above -10 |

There were no failed drafts; the failed-draft sensitivity is unchanged. Complete-task controls were 30/31 correct with the ideal skill and 0/31 without a skill.

### Interruptions, calibration and cost

Two process interruptions left one correctness trial and one calibration trial unscored. Both were charged at their reservations and never replayed. Two other started skill-choice trials failed; the affected drafts still met the registered minimum scored-trial counts. Three units needed five never-started pre-flight launches in total, then scored successfully. The ten diagnostic files were not ten retries.

Calibration used the 96 archived old-guidance Skillforge drafts and is excluded from the verdict: 1,919/1,920 trials scored, matching loads 743/768 (96.7%), and false loads 111/1,151 (9.6%). One calibration reservation was interrupted; no unit exhausted all three pre-flight attempts. The [full report](../tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md#calibration-reported-separately) distinguishes recorded started trials from proof that a prompt was sent.

| Separate run | Recorded charges |
| --- | --- |
| Halted follow-up development | $0.979537 |
| Halted restart development | $1.479559 |
| Retry development, ADVANCE | $1.901922 |
| Retry final, BETTER over 31 complete tasks | $13.884346 |

The final charge includes $0.09 in reservations where actual cost was unavailable and stayed below its original cumulative $30 cap. Its 6,080 ledger units represent 6,112 planned sessions, since each of 32 control units contains two sessions.

The tasks and comparator drafts were reused, and the new requests differ from the earlier study's. Do not compare absolute percentages across studies as though guidance were the only thing that changed. The result applies to these instructions-only first drafts used individually in Copilot, not other hosts, competing skills, repairs or overall skill quality.

## Earlier studies

These ran in the original `AngelosP/my-copilot-config` repository, or shortly after the move. Their registrations pin commits and paths there; see [decision 0003](decisions/0003-own-repository-keeping-the-layout.md). Results from different studies are never pooled.

### Complete-skill pilot

In Copilot, trials run with a Skillforge skill delivered every required file in 33 of 39 trials. In Claude Code, trials with an Anthropic skill did so in 39 of 39. The gap was traced to missing environment context in Skillforge's Copilot runtime. The hosts differed, so this is not a head-to-head comparison. The original record is not in this repository; the numbers come from the [delivery rerun protocol](../tests/benchmarks/creator-comparison/delivery/protocol.md).

### Creator comparison (first run)

Records: [README](../tests/benchmarks/creator-comparison/README.md), [RESULTS](../tests/benchmarks/creator-comparison/RESULTS.md). Registration: AngelosP/my-copilot-config#16.

- **Design:** three briefs with two cases each. Skillforge 0.2.0 skills, Anthropic skills and no skill, on Copilot and Claude Code. The models were Haiku 4.5 on both hosts.
- **Result:** in Copilot, Skillforge was correct on 5/6 and no skill on 1/6, a lift of +66.7 points. The interval, −90.2 to +100 points, is too wide to rely on.
- **Anthropic arm:** no Anthropic-authored skill reached evaluation. One authoring attempt stopped on a stream frame that could not be attributed and was classed as contamination. The remaining Claude Code runs were not started.
- **Cost:** 35.51 Copilot AI credits. The Claude charge is unknown.

### Follow-up comparison

Records: [protocol](../tests/benchmarks/creator-comparison/followup/protocol.md), [RESULTS](../tests/benchmarks/creator-comparison/followup/RESULTS.md).

- **Design:** three new briefs (`signal-debounce`, `seat-rotation`, `folder-rollup`), with Skillforge, Anthropic and no skill on each host. Haiku 4.5 everywhere.
- **Result:** "Skillforge led 3–2 on Copilot; Anthropic's skill-creator led 6–5 on Claude Code." No skill scored 2/6 on Copilot and 5/6 on Claude Code. The record says this establishes neither superiority nor parity. The interval spans −100 to +100 points.
- **Cost:** 46.70 Copilot AI credits, plus $0.52 API-equivalent on Claude Code.

### Seat-routing panels

Records: [seat-routing/RESULTS.md](../tests/benchmarks/creator-comparison/seat-routing/RESULTS.md). These were small diagnostic panels on the follow-up's seat-rotation miss, run in Claude Code 2.1.326 with Haiku 4.5. They tried intent-first wording, extra state checks, exact formulas, description-only variants and concrete cues.

- An intent-first draft scored 5/6 once, then 3/6 on confirmation.
- Once the skill was loaded, exact formulas scored 8/8, against 7/8 for intent-first. That fell short of the registered +2 bar, so no improvement was shown.
- One panel stopped early.

Panels are not pooled, and no causal claim is made.

### Retained-authoring validation

Records: [protocol](../tests/benchmarks/creator-validation/protocol.md), [RESULTS](../tests/benchmarks/creator-validation/RESULTS.md).

- **Question:** did the intent-first and exact-formula changes, together, improve exact answers when the skill is chosen automatically?
- **Verdict:** inconclusive. On 2026-11-22, the first no-skill control was rejected as contamination, and the study stopped as its rules required. 24 sessions started: 18 authoring, 3 development and 3 final. 340 sessions never started.
- **Cost:** 3.96 Copilot premium requests, plus at least $0.41 API-equivalent on Claude Code. That is a known subtotal, because one report is missing.
- **Do not rerun this registration or reuse its held-out cases.**

### Delivery rerun

Protocol: [delivery/protocol.md](../tests/benchmarks/creator-comparison/delivery/protocol.md). This Copilot-only rerun followed the runtime fix: 12 fresh tasks, with Sonnet 5.5 writing the skills and Haiku 5.5 using them. The bar for "gap closed" was at least 22 of 24 Skillforge trials.

| | With the Skillforge draft | Without a skill |
| --- | --- | --- |
| Delivered every required file | 24/24 | Not recorded |
| Correct | 22/24 | 3/24 |

The outcome is recorded in the message of commit `1bbb445`. The result files, strict counts and actual cost are not in the repository; the protocol estimated $0.86, with a $2.83 maximum. It makes no claim about a same-task Anthropic comparison.

### Description-rule trigger study

Protocol: [trigger/protocol.md](../tests/benchmarks/creator-comparison/trigger/protocol.md). The question was whether a changed description rule would make Claude Code load Skillforge skills more often without hurting Copilot. It used Claude Code 2.1.326 with Haiku 4.5, and Copilot for the regression check.

The candidate missed its preregistered bar: −1.7 points, against the +15 needed. Skillforge's authoring prompt stayed unchanged. The outcome is recorded in the message of commit `1bbb445`; the result files are not in the repository.

## Testing your own skills

Skillforge's evaluation commands measure your skill against no skill, or against an earlier version. They also measure skill choice separately from correctness. How they work, and what the live runs of the evaluation commands showed: [evaluation-methodology.md](../tools/copilot-skill-creator/docs/evaluation-methodology.md#what-the-live-runs-showed). For fair comparisons between skill creators, see [Comparing skill creators on fresh tasks](../tools/copilot-skill-creator/docs/evaluation-methodology.md#comparing-skill-creators-on-fresh-tasks).

## Reproducing

### Offline checks (free)

From the repository root:

```powershell
node --test tests/benchmarks
```

This makes no model calls. On 2026-11-29 it ran 1,458 tests: 1,455 passed and 3 were skipped, in about 3½ minutes. On 2026-12-05 it ran 2,721 tests: 2,714 passed, 6 were skipped and 1 failed as expected.

**One known failure.** In `look-alikes-followup-20261202/packets.test.mjs`, the test "final packet refusal output never reveals an explicit request path" fails. It was written to expect an unsealed study, but that study's `holdout.json` is now committed. The study is a halted, frozen record, so the test stays as it is. Treat any other failure as a real problem.

### A new head-to-head run (spends money)

The runner is [run.mjs](../tests/benchmarks/creator-comparison/head-to-head/run.mjs). A study folder is sealed first, then each paid phase runs against the seal:

```powershell
node tests/benchmarks/creator-comparison/head-to-head/run.mjs seal --study <DIR>
node tests/benchmarks/creator-comparison/head-to-head/run.mjs study-dry-run --study <DIR>
node tests/benchmarks/creator-comparison/head-to-head/run.mjs screen --study <DIR> --max-usd 30 --authorize-ai-use
node tests/benchmarks/creator-comparison/head-to-head/run.mjs run-all --study <DIR> --max-usd 30 --authorize-ai-use
node tests/benchmarks/creator-comparison/head-to-head/run.mjs analyse --study <DIR>
```

- `study-dry-run` starts no model session. Every paid phase needs `--authorize-ai-use` and shares one ledger capped by `--max-usd`. The phases are `screen`, `draft`, `correct` and `trigger`. `run-all` refuses to start until `screen` has finished, then runs `draft`, `correct` and `trigger` in order.
- Every run re-checks the sealed inputs: the protocol, tasks, requests, ideal skills, creator pins and product folders. **Editing any of them, or any repo change that alters them, ends the study.** So does a `stop.json` in the study folder. A stopped study cannot resume; seal a new one.
- The completed study's drafts, transcripts and receipts stay in a local run folder. They are not committed.
- Anthropic drafting needs Claude Code at the pinned version.

## Records and integrity

- Files under `tests/benchmarks/creator-comparison/` are kept byte for byte: recorded hashes depend on the exact bytes written on Windows. `tests/benchmarks/creator-validation/` fixes its own line endings for the same reason. Don't reformat them or normalize their line endings. See [decision 0004](decisions/0004-byte-exact-benchmark-records.md).
- Each record states its own rules. Keep failed and unstarted arms visible. Don't rerun or tune on scored held-out cases. Don't pool panels. Don't change a registration after launch.
- Historical registrations point at commits in `AngelosP/my-copilot-config`. Use that repository when a historical tool needs those exact commits, and don't rewrite the recorded pins.
