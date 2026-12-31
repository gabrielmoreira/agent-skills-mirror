---
name: create-issues
description: Use when the user asks to turn agreed work, such as a spec, plan, or diagnosed bug, into issues.
compatibility: Works best with gh 2.103+ (native sub-issue and blocked-by links, and issue artifacts) or a tracker MCP, and a question tool (AskUserQuestion or the harness's equivalent).
---

# Create issues

**Goal:** agreed work filed as issues that each merge, get reviewed, and are checked alone. One issue, unless a split trigger fires.

A calling skill's rules win over these. The contract (spec, plan, ADRs, diagnosis, conversation) settles what gets built: ask about a gap, never guess.

| Tier | Signals | Output |
| --- | --- | --- |
| XS | ≲ 100 non-test lines, 1 module, no open questions | 1 issue |
| S | ≲ 400 non-test lines, ≲ 10 files, one deployable | 1 issue |
| M | Above S, or a trigger fires | Parent + 2 to 5 sub-issues |
| L | Several modules or repos, release ordering, unknowns | Parent + 5 to 10 sub-issues in phases |
| XL | More than about 10 issues, or features that ship apart | None: say where to cut the contract |

The project's own numbers win. **Split triggers**, each named on the issue it creates:

- **Size** above S, or near its limit as step 2 says: thin end-to-end slices, happy path first.
- **Refactor first**: a behavior-preserving refactor the change needs.
- **Variants** with their own acceptance criteria.
- **Release ordering**: expand, migrate, contract. A mechanical change across the whole codebase migrates in batches, by package or folder, that each keep CI green.
- **Unknowns**, L only: a time-boxed spike that ends in a decision.
- **Feature flag**: its removal, filed now.

Never issues of their own: a layer with nothing to check, "write tests", "update docs", or anything that breaks main when merged alone. A bug is one issue, failing test first, unless a mitigation, refactor, data repair, or observability has to ship before the fix.

1. Read the contract and number its requirements (R1, R2, …) with their sources. Note every doc the work adds or changes: ADRs, glossary, context map, `DESIGN.md`, `SECURITY.md`, docs pages. Find the tracker, its labels, and open issues that already cover the work. With no tracker, the output is a plan file ([references/plan-file.md](references/plan-file.md)).
2. Estimate the diff, code the repository doesn't have yet included, and take the high end. At three quarters of the S limit, or when an open question could push it past the limit, the tier is at least M. Pick the tier, and list the triggers that fire, against [references/examples.md](references/examples.md).
3. Draft the issues with the templates below, for someone who never saw this conversation. For M and L, the first is the **tracer bullet**, the thinnest path through every layer. Next, as early as its blockers allow, the one that commits to something that can't be undone: a stored format, a public API, a migration. L starts with its spikes.
   - The parent, or the only issue, holds everything the build needs, copied in full even when it is already on the default branch: the spec, the domain terms and existing decisions it relies on, the exact text of each doc change, and the prototypes.
   - A sub-issue holds only its slice, small enough to build in one fresh session, and refers to the parent for the rest, by requirement number and doc path. Give modules, not file paths, which go stale.
   - Each doc change is written by one issue, the first whose code needs it, in the pull request that implements it.
4. Check until all hold: each requirement and each doc change is in exactly one issue; each issue merges alone with main releasable and names the checks that prove it; blockers are explicit; parallel issues touch different files; each split names its trigger.
5. Show the tier and why, the issues in order and why the first ones go first (trigger, blockers, parallel with, doc changes, checks), the requirement-to-issue table, and gaps as questions. Show the exact text of each glossary or context map change the user hasn't approved, and leave out what they turn down. Ask whether the split and the blockers are right and whether to file, "File these" first (for a plan file, "Write the plan file", then "Show it in the reply only"). Then end your turn and wait for a yes to this list. A request to open issues, or an approved spec, plan, or list of slices, isn't that yes. Go straight to filing only when the user has already seen and approved these exact issues, or said to file without showing them.
6. Change nothing in the repository but the plan file, and never open a pull request for docs alone, unless the user asks. Link a file only when it is on the default branch, as `https://github.com/<owner>/<repo>/blob/<full sha>/<path>`. Describe a mockup or prototype in the parent's spec, and attach its source to the parent. Check images for anything sensitive before attaching them.
7. Write a plan file and leave it uncommitted. Otherwise file the parent first, then blockers before what they block, with `gh issue create --parent <n> --blocked-by <n>` (gh 2.94+; else `POST repos/<owner>/<repo>/issues/<n>/sub_issues` with `sub_issue_id` and `.../dependencies/blocked_by` with `issue_id`, both database ids). Edit an issue that already covers the work instead of opening another. Attach files with `gh issue artifact create <n> '<file>#<name>'` (gh 2.103+, github.com only), an HTML file self-contained; when that fails, put their source in the issue's comments. Continue a body or comment over 65,536 characters in the issue's next comment.

**Reply:** the issue links, or the plan file's path; for M and L, the order and which can run in parallel, and why.

## Issue templates

The parent:

```md
## Context
<what this delivers and for whom, in the project's terms>

## Spec
<the full spec, its requirements numbered R1, R2, …>

## Domain
**<term>**: <its definition>

## Decisions
<each existing ADR or rule the work must respect: what it says, and its link>

## Implementation notes
<the approach, the modules it touches, known pitfalls; the details are the implementer's>

## Docs
`docs/adr/0007-<slug>.md`, new, written by <sub-issue title>:
> <the exact text>

## Prototypes
<screen>: <what it settles>. Source: <artifact or comment link>

## Acceptance criteria
- [ ] Given …, when …, then …

## Definition of done
- [ ] Every sub-issue done, and the criteria above checked on the default branch
```

A sub-issue:

```md
## Parent
#<parent> <title>: the spec, domain terms, decisions, doc texts, and prototypes. Read it first.

## What to build
<what works end to end once this is done, as the user sees it, not layer by layer>
Covers: R1, R3 · Modules: <names> · Writes: `docs/adr/0007-<slug>.md`, with the parent's text
Not here: … (#n)

## Acceptance criteria
- [ ] Given …, when …, then …

## Dependencies
Blocked by: #n · Parallel with: #m · Feature flag: `name` (or none)

## Definition of done
- [ ] Tests for every acceptance criterion
- [ ] Real app: <scenario on the running product>: <what it shows when it passes>
- [ ] Performance: <metric> on <workload>, baseline on <default branch>, fails above <number>
- [ ] Docs written as the parent gives them, and other docs updated where behavior changed
- [ ] Flag state: …

Tier: M · Trigger: <the trigger behind this split>
```

Title each issue with the outcome: "Customers can reorder from a past receipt". The only issue is the parent's template with a sub-issue's Dependencies and Definition of done, and its Spec says what is out of scope. Leave out a section with nothing in it. In the definition of done, keep only the lines that apply: **Real app** when users touch the change, **Performance** when the contract sets a target, its baseline measured on the default branch before anything changes.
