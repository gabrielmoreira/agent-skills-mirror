---
name: create-issues
description: Use when the user asks to turn agreed work, such as a spec, plan, or diagnosed bug, into issues.
compatibility: Works best with gh 2.94+ (native sub-issue and blocked-by links) or a tracker MCP, and a question tool (AskUserQuestion or the harness's equivalent).
---

# Create issues

**Goal:** agreed work filed as issues that each merge, get reviewed, and are checked alone. One issue, unless a split trigger fires.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these. The contract (spec, plan, ADRs, diagnosis, conversation) settles what gets built: ask about a gap, never guess.

| Tier | Signals | Output |
| --- | --- | --- |
| XS | ≲ 100 non-test lines, 1 module, no open questions | 1 issue, minimal template |
| S | ≲ 400 non-test lines, ≲ 10 files, one deployable | 1 issue |
| M | Above S, or a trigger fires | Parent + 2 to 5 sub-issues |
| L | Several modules or repos, release ordering, unknowns | Parent + 5 to 10 sub-issues in phases |
| XL | More than about 10 issues, or features that ship apart | None: say where to cut the contract |

The project's own numbers win. **Split triggers**, each named on the issue it creates:

- **Size** above S, or near its limit as step 2 says: thin end-to-end slices, happy path first.
- **Refactor first**: a behavior-preserving refactor the change needs.
- **Variants** with their own acceptance criteria.
- **Release ordering**: expand, migrate, contract.
- **Unknowns**, L only: a time-boxed spike that ends in a decision.
- **Feature flag**: its removal, filed now.

Never issues of their own: a layer with nothing to check, "write tests", "update docs", or anything that breaks main when merged alone. A bug is one issue, failing test first, unless a mitigation, refactor, data repair, or observability has to ship before the fix.

1. Read the contract and number its requirements (R1, R2, …) with their sources. Note every doc the work adds or changes: ADRs, glossary, context map, `DESIGN.md`, `SECURITY.md`, docs pages. Find the tracker, its labels, and open issues that already cover the work. With no tracker, or when the user asks, the output is a plan file ([references/plan-file.md](references/plan-file.md)).
2. Estimate the diff, code the repository doesn't have yet included, and take the high end. At three quarters of the S limit, or when an open question could push it past the limit, the tier is at least M. Pick the tier, and list the triggers that fire, against [references/examples.md](references/examples.md).
3. Draft the issues with the template below, for someone who never saw this conversation. For M and L, the first is the **tracer bullet**, the thinnest path through every layer. Next, as early as its blockers allow, the one that commits to something that can't be undone: a stored format, a public API, a migration. L starts with its spikes.
   - The parent, or the only issue, holds the full spec. Link it instead when it is already on the default branch.
   - Each doc change goes in one issue, the first whose code needs it, with the exact text of an ADR, glossary, context map, `DESIGN.md`, or `SECURITY.md` change. The pull request that implements the issue writes it.
4. Check until all hold: each requirement and each doc change is in exactly one issue; each issue merges alone with main releasable and names the checks that prove it; blockers are explicit; parallel issues touch different files; each split names its trigger.
5. Show the tier and why, the issues in order and why the first ones go first (trigger, blockers, parallel with, doc changes, checks), the requirement-to-issue table, and gaps as questions. Show the exact text of each glossary or context map change the user hasn't approved, and leave out what they turn down. Ask whether to file, "File these" first (for a plan file, "Write the plan file", then "Show it in the reply only"). Then end your turn and wait for a yes to this list. A request to open issues, or an approved spec, plan, or list of slices, isn't that yes. Go straight to filing only when the user has already seen and approved these exact issues, or said to file without showing them.
6. Never commit or open a pull request for docs alone, unless the user asks. Link a file only when it is on the default branch, as `https://github.com/<owner>/<repo>/blob/<full sha>/<path>`. Put the text of any other file in the issue that needs it, and describe a mockup or prototype. Check images for anything sensitive before attaching them.
7. Write a plan file and leave it uncommitted. Otherwise file the parent first, then blockers before what they block, with `gh issue create --parent <n> --blocked-by <n>` (gh 2.94+; else `POST repos/<owner>/<repo>/issues/<n>/sub_issues` with `sub_issue_id` and `.../dependencies/blocked_by` with `issue_id`, both database ids). Edit an issue that already covers the work instead of opening another. Continue a body over 65,536 characters in the issue's first comment. Once done, remove from the checkout the uncommitted spec and docs whose full text the issues or the plan file hold.

**Reply:** the issue links, or the plan file's path; for M and L, the order and which can run in parallel, and why.

## Issue template

```md
## Context
<what this delivers, in the project's terms>
> <the contract excerpt it implements, quoted>
Spec: #<parent> · ADRs: <links> · Prototype: <link or description>

## Spec
<the full spec; parent or only issue>

## Scope
In: …
Out: … (covered by #n)

## Acceptance criteria
- [ ] Given …, when …, then …

## Implementation notes
Likely touched: `src/…`. The approach, the decisions that constrain it, known pitfalls; the details are the implementer's.

## Docs
`docs/adr/0007-<slug>.md`, new:
> <the exact text>

## Dependencies
Blocked by: #n · Parallel with: #m · Feature flag: `name` (or none)

## Definition of done
- [ ] Tests for every acceptance criterion
- [ ] Real app: <scenario on the running product>: <what it shows when it passes>
- [ ] Performance: <metric> on <workload>, baseline on <default branch>, fails above <number>
- [ ] Docs above written as given, and other docs updated where behavior changed
- [ ] Flag state: …

Tier: M · Trigger: <the trigger behind this split>
```

Title each issue with the outcome: "Customers can reorder from a past receipt". A parent is Context, Spec, and the acceptance criteria checked once every sub-issue is done; its spec leaves the slices and doc texts to the sub-issues. An only issue leaves out of Spec what its other sections hold. XS keeps Context, Acceptance criteria, Definition of done, and Docs when it has any. In the definition of done, keep only the lines that apply: **Real app** when users touch the change, **Performance** when the contract sets a target, its baseline measured on the default branch before anything changes.
