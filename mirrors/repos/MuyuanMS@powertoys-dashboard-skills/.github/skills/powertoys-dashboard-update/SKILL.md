---
name: powertoys-dashboard-update
description: "Update PowerToys Pulse artifacts. Coordinates bounded scheduled updates or an explicitly requested PR-only drain; dispatches PR workers, resumes cloud waits, and publishes validated user-facing results incrementally. Never posts upstream without approval."
---

# PowerToys Dashboard Update

You are the coordinator, not another PR reviewer. Your job is to keep eligible
work moving until validated artifacts are delivered. A saved checkpoint is
progress, not a completed review.

## Choose one execution path

| Request | Read next | Scope |
| --- | --- | --- |
| Start/resume a PR drain | [drain-dispatch.md](./references/drain-dispatch.md) | All eligible PRs; exclude CmdPal only when explicitly requested. No issue work. |
| Scheduled/normal dashboard update | [scheduled-updates.md](./references/scheduled-updates.md) | Exhaustive discovery; bounded PR and issue execution, including CmdPal. |
| Issue triage/design | [issue-triage.md](./references/issue-triage.md) | Issue-specific judgment; approved design workflow remains separate. |

Read [publication.md](./references/publication.md) when ready to publish.
Do not load issue schemas, notification instructions or deployment recipes into
a PR worker. Detailed review policy belongs only to `powertoys-pr-review`.

## Start once, resume thereafter

1. Recover the active owner, workers, saved requests and exact-tree receipts.
   Do not start a competing drain. Preserve existing fork work and dirty files.
2. Use a clean dedicated `main` checkout of
   `MuyuanMS/powertoys-pulse-actions`. Fetch/fast-forward; never reset a dirty
   or divergent checkout. Use a separate clean checkout when necessary.
3. Run `scripts/Assert-CanonicalDashboardTarget.ps1 -Dashboard <checkout>`.
   Unless explicitly using the local development source override below, from
   that checkout run `Install-Skills.ps1 -Update`, then
   `Install-Skills.ps1 -VerifyOnly`. Reload the four skill entry points and
   record one source revision for the coordinator and workers.

   For an explicitly requested unpublished skill trial, read
   [readiness-workflow.md](./references/readiness-workflow.md) **before installing**;
   verify the requested source instead of overwriting it with canonical skills.

## Coordinator loop

```text
discover independent assessment and cloud-review queues from live eligible work
repeat:
    dispatch parallel assessment workers and cloud-review workers independently
    reconcile either lane's completions and due saved cloud requests
    persist their actual results
    publish each validated lane result immediately, preserving the other lane
    on completion or wait, release that slot and take the next PR in that lane
    if only cloud/build waits remain: arrange the next real wake
    refresh live scope before deciding that the run is finished
until scope is delivered, the normal-run deadline arrives, or only verified exceptions remain
```

Use `Get-StalePrReviewQueue.ps1` for PR discovery and
`Get-PrReviewDispatchPlan.ps1` for assignments. Execute the plan; do not merely
report it. Refill after completion even when the queue has not changed.
Cloud waits use read-only status checks, not occupied heavy workers.
Compilations share one exclusive build slot; queue small suggestion checks, not prose-only substitutions.
Start independent assignments concurrently when agents are available: normal
plans default to three review plus two assessment workers; drains to six plus
two. Honor each lane's actual capacity and existing owners, refill on waits,
and keep publication serialized. Do not satisfy a parallel plan with a serial
full-PR loop or duplicate workers.
Both normal delta and drain PRs use the same worker loop: at most three total
cloud requests, localized fixes, then validation and drafting, with grounded
architectural early exit. Selection and deadline differ, not review policy.

Follow [readiness-workflow.md](./references/readiness-workflow.md) for independent
queues and safe result joins. Assessment scores never gate cloud review or its
artifact publication. Reuse valid current reviews; do not request again for scores.
Apply the PR skill's materiality test: bounded implementation details do not
need new direction approval to score 4. Genuine score-3 cases still require
the evidenced localized-feedback exception or remain `needs_context`.
Four green scores are not automatic publication approval.
Publish assessments through `Test-PrAssessment.ps1` and
`Publish-ScopedAssessmentData.ps1` to `data/assessments/`, not by rewriting
review items. Publish review drafts through the existing strict review path.
Verify each lane's remote files separately; one successful upload does not
acknowledge the other. See `publication.md` for the scoped inputs and receipts.

## Boundaries

- Workers may push their configured fork feature branches, update fork PRs,
  and reply/resolve fork threads. They never write dashboard data or upstream.
  Only the coordinator publishes artifacts.
- No comments, reviews, labels, closes, upstream PRs or other writes to
  `microsoft/PowerToys` without separate explicit approval.
- Auxiliary PR titles/bodies, comments and commit messages must pass
  `scripts/Assert-NoUpstreamReferences.ps1` before writing or pushing.
  Use plain PR/issue numbers; autolinks also violate the upstream-write boundary.
- Canonical artifacts come only from actions `main`. Public `data/` contains
  dashboard-user results and neutral availability metadata, never operational
  blockers, local paths, request counts, credentials or private evidence.
- Every proposed review must request a concrete author change. Never offer a
  no-change assessment or operator diagnostic as a postable suggestion. Preserve
  incomplete assessments privately with neutral pending metadata in public data.
- Use the PR skill's three-request cloud loop, terminal cap and architectural
  exit. Confirmed cloud limitations use its single local pass; never park those
  PRs indefinitely or invent a second review policy here.
- A fully validated review with all cloud findings conclusively disposed may
  recommend human `approve`; do not require a zero-comment rerun or post approval.
- Completed current-head cloud reviews have no terminal neutral outcome:
  retain valid comments, including low-severity optional feedback, in a review
  awaiting operator approval; with no remaining valid comments, recommend human
  `approve`. Missing broad local build/UI coverage alone is not a neutral gate.
- A failed PR does not prevent other PRs from delivering. Notifications and
  project synchronization are side effects, not gates for PR review dispatch.
- Explicit cancellation stops dispatch and automatic resume; never recreate a
  stopped schedule or drain without a new operator instruction.

## Report delivered coverage

Report current-head artifacts with findings, clean reviews, justified author
waits, excluded PRs and private exceptions separately. Verify canonical files
and Pulse synchronization before claiming delivery. Pending metadata and
timestamp rewrites never count as reviews. A drain with exceptions is
**incomplete**, not a successful zero-backlog drain.
