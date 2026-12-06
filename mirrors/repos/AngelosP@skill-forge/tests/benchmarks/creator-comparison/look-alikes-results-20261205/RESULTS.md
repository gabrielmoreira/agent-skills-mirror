# Look-alike follow-up results

Published 2026-12-05. This is the result record for the sealed [look-alikes-retry-20261203 study](../look-alikes-retry-20261203/protocol.md), not a new run. Earlier studies, their registrations and their recorded bytes remain unchanged.

## Verdict and execution status

**BETTER under the registered decision rule, over 31 complete tasks. Execution status: incomplete.** These are different results: all 6,080 planned ledger units settled, but an interrupted correctness trial left one of the 32 tasks incomplete. The unchanged analysis permits BETTER with at least 24 complete tasks. The missing task was excluded automatically under the frozen rule, not selected after seeing its answers.

Skillforge had fewer false loads, and both the matching-request and correctness guards passed. This is evidence about these single, instructions-only first drafts used in GitHub Copilot, not a general claim about all skills or hosts.

| Pooled over the 31 complete tasks | Skillforge | Archived Anthropic drafts |
| --- | --- | --- |
| False loads on look-alike requests | 3/1,116 (0.3%) | 68/1,115 (6.1%) |
| Loads on matching requests | 717/743 (96.5%) | 709/744 (95.3%) |
| Correct outputs | 90/93 (96.8%) | 90/93 (96.8%) |
| Strictly correct outputs | 90/93 | 90/93 |
| Matching requests loaded at any time | 740/743 | 737/744 |
| Look-alike requests loaded at any time | 25/1,116 | 95/1,115 |

The pooled counts are descriptive. The decision uses equally weighted task differences and one-sided 95% paired t bounds:

| Test | Mean difference, points | Lower bound | Upper bound | Registered requirement | Result |
| --- | --- | --- | --- | --- | --- |
| False loads, Anthropic minus Skillforge | +5.8 | +4.0 | +7.6 | Lower bound above 0 | Pass |
| Matching loads, Skillforge minus Anthropic | +1.2 | -1.1 | +3.5 | Lower bound above -5 | Pass |
| Correctness, Skillforge minus Anthropic | 0.0 | 0.0 | 0.0 | Lower bound above -10 | Pass |

There were no failed drafts, so leaving failed drafts out gives the same primary result and bounds. Among complete tasks, the ideal skill was correct and strict in 30/31 controls; no skill was correct in 0/31. Across all 32 tasks, those figures were 31/32 and 0/32.

## What was compared

- Development compared old and current Skillforge guidance on eight new tasks. Its gate was **ADVANCE**: false loads fell from 12/128 to 1/128; six tasks improved. Matching loads were 64/64 for both versions and correctness was 16/16 for both. No further guidance revision was permitted or made.
- Final authoring produced 96 fresh Skillforge drafts with the selected current guidance at `9f08aed2e3bb95884c20a618fb2a78ad89c0082e`. All 96 were frozen successfully. Drafting used Copilot `claude-sonnet-5.5`, cost $4.220789, and averaged $0.04397 and 17.55 seconds per draft.
- The comparator reused all 96 archived Anthropic drafts unchanged. No Anthropic draft was newly written, and no trial ran in Claude Code.
- Both creators' drafts were used by Copilot `claude-haiku-5.5`, with one skill available per fresh session and the original first-tool loading rule.
- The 32 final tasks were reused from the earlier study. Their requests were newly written and sealed before development. All 32 published [request files](final-requests/) match the [holdout hashes](../look-alikes-retry-20261203/holdout.json) byte-for-byte.
- The final plan contained 6,112 sessions: 96 drafts, 256 correctness/control trials, 3,840 primary skill-choice trials and 1,920 calibration trials. There are 6,080 ledger units because each of the 32 control units contains two sessions.

## Missing scores, interruptions and retries

The process ended with exit code 1 because the execution status is `incomplete`; it did not report a successful 32-task completion. There is no durable stop marker and no unsettled reservation.

| Unscored unit | What happened | Treatment |
| --- | --- | --- |
| `regatta-series`, Skillforge draft 1, correctness | Process interruption | Charged the $0.03 reservation, never replayed; the entire task is excluded from the paired analysis |
| `backup-retention`, Anthropic draft 1, look-alike `n07` | Started trial failed | Charged the $0.02 reservation; the draft still has the required minimum of 10/12 scored look-alikes |
| `tool-return-fees`, Skillforge draft 2, matching `p07` | Started trial failed | Charged the $0.02 reservation; the draft still has the required minimum of 7/8 scored matching trials |
| `fuel-log-economy`, archived Skillforge draft 2, calibration look-alike `n11` | Second process interruption | Charged the $0.02 reservation, never replayed; calibration is excluded from the verdict |

After each process interruption, the original run directory, ledger, cap and sealed inputs were retained. The old launcher and its children were verified gone before the stale lock was removed. The sealed runner refused an existing `plan.json` with `EEXIST`; the plan was independently regenerated from sealed inputs and checked byte-for-byte, then preserved and recreated without changing its bytes. No paid unit was replayed.

The first interruption's cause was not established. Before the second resumption, a machine restart was verified at 22:18 local on 4 December; the previous ledger's last write was at 21:02. That does not establish exactly why progress stopped earlier. The old process ID had been reused by an unrelated Windows process; monitoring was corrected to verify process identity, not just its ID.

Three trigger units needed retries of launches that stopped at the permitted pre-flight check:

| Unit | Total launches | Never-started launches before the scored trial |
| --- | --- | --- |
| `backup-retention`, Skillforge draft 2, look-alike `n07` | 2 | 1 |
| `tool-return-fees`, Anthropic draft 3, matching `p07` | 3 | 2 |
| `excess-baggage`, Skillforge draft 3, matching `p05` | 3 | 2 |

That is **five never-started launches across three units**, not ten retries. The ten diagnostic files are the stdout/stderr pairs for those five launches. All three units eventually scored; no unit exhausted its three pre-flight attempts.

## Calibration: reported separately

The 96 archived old-guidance Skillforge drafts were used on the same new requests, after the primary comparison. These trials never enter the verdict.

| Calibration measure | Result |
| --- | --- |
| Scored trials | 1,919/1,920 |
| Matching loads, first tool | 743/768 (96.7%) |
| Look-alike loads, first tool | 111/1,151 (9.6%) |
| Matching loads, any time | 765/768 |
| Look-alike loads, any time | 174/1,151 |
| Never-started units after all permitted attempts | 0 |
| Interrupted units | 1 |

The runner records `startedTrials: 1920`, counting the interrupted reservation as started. That is its accounting convention, not independent proof that the interrupted launch sent a prompt. Its score is absent and was not filled in.

## Costs and earlier stopped runs

The final run recorded **$13.884346** against its original cumulative $30 cap. Of that, $13.794346 is reported cost and $0.09 is reservation charges for the four units without reported cost. There was no cap overrun. The first reservation was at `2026-12-04T00:31:16.403Z`; the last settlement was at `2026-12-05T08:21:04.886Z`, about 31 hours 50 minutes later, including interruptions.

These are separate runs, not a pooled result or pooled budget:

| Run | Outcome | Recorded charges |
| --- | --- | --- |
| `look-alikes-followup-20261202`, development | Stopped on the too-long task ID; 3/8 tasks complete | $0.979537 |
| `look-alikes-restart-20261203`, development | Stopped on the pre-flight network failure; 5/8 tasks complete | $1.479559 |
| `look-alikes-retry-20261203`, development | ADVANCE; 8/8 tasks complete | $1.901922 |
| `look-alikes-retry-20261203`, final | All units settled; execution incomplete; BETTER over 31/32 tasks | $13.884346 |

Partial results from the complete tasks of each stopped development run are disclosed below. They were not used to choose the restarts, are not development-gate successes, and are not combined with the retry:

| Stopped run's complete-task subset | False loads, old/current | Matching loads, old/current | Correct outputs, old/current |
| --- | --- | --- | --- |
| Follow-up: 3 tasks | 3/48 and 0/48 | 24/24 and 23/24 | 6/6 and 6/6 |
| Restart: 5 tasks | 1/80 and 0/80 | 40/40 and 39/40 | 9/10 and 10/10 |

[Stopped-development records](stopped-development.json) also retain each partially attempted task's counts and the original stop reasons, separately.

## Evidence and limits

- [Original final result](final-result.json) and [development gate](development-gate.json): byte-for-byte copies.
- [Tables](TABLES.md): exact bounds, every task and every draft, including the excluded task.
- [Analysis input](analysis-input.json): the per-draft observations used to reproduce the unchanged analysis.
- [Audit](audit.json): cost sources, counts, retries, unscored units, calibration, source fingerprints and published request hashes.
- [Protocol](../look-alikes-retry-20261203/protocol.md) and [holdout seal](../look-alikes-retry-20261203/holdout.json): unchanged.

Before publication, the analysis and calibration summary were reproduced from the original ledger, all 96 new frozen drafts were checked against their recorded digests, the development gate was recomputed, and all 32 released request files were checked against their holdout hashes. Raw ledgers, run plans, drafts, transcripts and interruption backups remain in local evidence storage; they are not committed.

This study reuses tasks and archived comparator drafts. New requests and a new run can change absolute rates, so do not subtract the earlier study's percentages and attribute the whole change to guidance. Calibration is descriptive, not another hypothesis test. The verdict does not cover other hosts, skill competition, repairs, broader skill quality, or a fully complete 32-task run.
