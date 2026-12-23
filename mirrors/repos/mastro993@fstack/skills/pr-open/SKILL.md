---
name: pr-open
description: Use when opening or editing a pull request on GitHub, or writing or rewriting its title or description.
compatibility: Needs git and the gh CLI 2.99.0 or newer (authenticated, for `gh pr create --attach`).
metadata:
  credits: "Adapted from Matt Pocock's pr skill: https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md"
---

# PR open

Open or update a PR only when the user has authorized it. For a text-only request, do not commit, push, or write to GitHub; return the title and body in the reply.

## Read the change

- **Base and diff**: the branch the user named, else the default (`gh repo view --json defaultBranchRef -q .defaultBranchRef.name`). Run `git fetch origin`, read `git log --format='%h %s%n%b' origin/<base>..HEAD` and `git diff origin/<base>...HEAD`, and check for an open PR with `gh pr view --json number,url,state,isDraft,title,body`.
- **Uncommitted work, when publishing**: on the base branch, move it to a new branch named the repo's way. Commit the files that belong to the change with conventional messages, asking when unclear; leave unrelated changes in the tree and mention them.
- **Issue**: named by the user, the branch (`fix/42-…`, `feat/PAY-118-…`), or a commit (`Closes #42`). `gh issue view <n> --json title,body,labels,comments` holds the why and, for a bug, the repro. A tracker ticket you can't read keeps its key; the why comes from the user and the commits.
- **Template**: `.github/pull_request_template.md` (any case) or a `PULL_REQUEST_TEMPLATE/` folder, also at the root or in `docs/`. With several, pick by change type and say which.
- **Title rules**: a PR-title lint in `.github/workflows/`, commitlint (`scope-enum`), or CONTRIBUTING; scopes in use from `gh pr list --state merged --limit 15 --json title`.

## Template

Use the repo's template when present. Keep its headings, order, and checkboxes; follow its HTML comments, then delete them; mark empty required fields `n/a`. Otherwise use the default:

```markdown
## Summary

<diff, diff sketch, tree, schema, diagram, image, or short sentence; prefer a visual when it shows the change faster>

## Proposed changes

- <change on each affected surface, linking changed files>

## Evidence

<before/after screenshots, plus a short recording when motion or interaction matters>

## Verification

<focused tests or manual checks and their results>

## Merge danger

**Door:** <one-way or two-way>

<optional: why>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>
```

Link the issue in the body, whichever template you use: for a GitHub issue this PR resolves, put `Closes #<n>` when the base is the default branch and `Refs #<n>` otherwise; link another tracker's ticket when a URL is available.

## Sections

Skip preambles and keep prose brief. Use the project's terms. Every behavior claim comes from the diff, a test, or a command you ran; when only the diff gives the why, describe what it shows instead of guessing.

### Summary

Keep it very short. Prefer a diff, diff sketch, tree, schema, diagram, or image over words when it shows the change faster. When words are needed, lead with the agreed goal or issue and what changed. Note lasting or rollout risks briefly.

### Proposed changes

For each affected surface, list the change and link the changed files. Keep only notable changes; omit minor edits. Name callers, data, or jobs outside the diff whose behavior changes.

### Evidence

For visible changes, add clear before/after screenshots and a short recording when motion, timing, transitions, or interaction details matter; omit Evidence when nothing visual changed. Upload evidence to GitHub and embed or link it, and never commit PR-only assets. For visual diffs (UI, styles, copy, emails, generated images, CLI output), read [references/previews.md](references/previews.md) before writing Evidence.

### Verification

Give the focused tests or manual checks you ran, with the exact input or command and observed before/after result for the changed behavior. A quick repro output or before/after capture is enough for a narrow fix that does not warrant a permanent CI test (`Tests kept: none` is fine). State what you could not check. `Tests pass` alone is insufficient; broad repo-wide checks are not required.

### Merge danger

Write **Door:** `two-way` when the change can be walked back, or `one-way` when a revert leaves something behind (a migration, deleted data, a published API, sent emails), with why when it is one-way. Write **Blast Radius:** one word for scope (`contained`, `moderate`, or `wide`), then affected callers, data, or users outside the diff and any potential ramifications of merge.

## Title

Follow Conventional Commits, or the title format the repo enforces; say which you followed. Use `<type>(<domain>): [<ticket>] <summary>`.

- **Type**: `feat` adds behavior, `fix` corrects it, `refactor` keeps it; `perf`, `docs`, `test`, `build`, `ci`, `style`, `chore`, `revert` as usual. Breaking: `feat(api)!:`.
- **Domain**: one the repo lists or uses, else the module most of the diff touches; left out for changes across unrelated areas.
- **Ticket**, when the PR resolves one: `[#42]`, `[PAY-118]`, `[#42, #57]`.
- **Summary**: imperative, lowercase, no trailing period, about 70 characters, naming the behavior a reader notices: `fix(auth): [#42] reject expired refresh tokens`.

## Open it

Write the body to a scratch directory, `git push -u origin HEAD`, then:

```bash
gh pr create --base <base> --title "<title>" --body-file <dir>/body.md [--draft]
```

For an existing PR on the branch, rewrite it with `gh pr edit`. Draft or ready follows the user's and the repo's habit (their instructions, the calling skill, their recent PRs), else draft; when the user or caller wants it ready and it is an open draft, run `gh pr ready <n>`. Labels, reviewers, and assignees come from the user or the template.

Read back with `gh pr view --json title,body,url`: the title as written, previews on uploaded assets, and mermaid and diff blocks intact.

## Reply

The link and title, then a line each for what the reviewer should know and what's left to the user, dropping empty lines:

**fix(checkout): [#42] reject expired coupons**, https://github.com/readwell-dev/shop/pull/57 (draft)

- Previews: checkout before and after, attached.
- Left to you: the two manual checks, and marking it ready.
