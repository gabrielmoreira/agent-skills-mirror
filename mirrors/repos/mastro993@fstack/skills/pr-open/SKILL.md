---
name: pr-open
description: Use when opening or editing a pull request on GitHub, or writing or rewriting its title or description.
compatibility: Needs git and the gh CLI 2.99.0 or newer (authenticated, for `gh pr create --attach`).
metadata:
  credits: "Adapted from Matt Pocock's pr skill: https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md"
---

# PR open

**Goal:** a pull request whose title and body let a reviewer judge the change quickly.

Open or update one only when the user authorized it. When they asked for the text only, write nothing to git or GitHub and put the title and body in the reply.

1. **Read the change.** The base is the branch the user named, else an open PR's base, else the default. Run `git fetch origin`, then read `git log --format='%h %s%n%b' origin/<base>..HEAD`, `git diff origin/<base>...HEAD`, and `gh pr view --json number,url,state,isDraft,baseRefName,title,body`. On the base branch, or with nothing ahead of it, say so, push nothing, and stop. Leave uncommitted changes alone and mention them.
2. **Read the context:** the issue named by the user, branch, or commits; the repo's PR template; and its title rules (a title lint, commitlint, CONTRIBUTING, recent merged titles).
3. **Write the body** with the **technical-writing** skill, short, with every claim from the diff, a test, or a command you ran. Fill the repo's template in its order, delete its HTML comments, and mark empty required fields `n/a`. Without one, use the default below.
4. **Write the title** in the repo's format, else `<type>(<domain>): [<ticket>] <summary>`: a Conventional Commits type (`!` when breaking), the module most of the diff touches, the ticket when there is one (`[#42]`), and a lowercase imperative summary of about 70 characters with no period: `fix(auth): [#42] reject expired refresh tokens`.
5. **Open it:**

   ```bash
   git push -u origin HEAD
   gh pr create --base <base> --title "<title>" --body-file <scratch dir>/body.md [--draft]
   ```

   Use `--draft` unless the user or caller asks for it ready. For an existing PR, use `gh pr edit`, and `gh pr ready <n>` when they want it ready. Labels and reviewers come from the user or the template.
6. **Stack it** when its base is another open PR's branch: read the stack with `gh api repos/<owner>/<repo>/pulls/<lower> --jq .stack.number`, then add to it, or start one:

   ```bash
   gh api -X POST repos/<owner>/<repo>/stacks/<number>/add -F 'pull_requests[]=<new>'
   gh api -X POST repos/<owner>/<repo>/stacks -F 'pull_requests[]=<lower>' -F 'pull_requests[]=<new>'
   ```

   When GitHub refuses, or it is a fork, keep the base and say they aren't linked.
7. Read it back with `gh pr view --json title,body,url`.

## Default body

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

- **Issue**: `Closes #<n>` when the base is the default branch or the PR's stack lands on it, else `Refs #<n>`, in either template.
- **Summary**: the goal or issue and what changed.
- **Proposed changes**: notable changes only. Name callers, data, or jobs outside the diff that behave differently.
- **Evidence**: only when something visible changed. Read [references/previews.md](references/previews.md) first. Upload it, never commit it.
- **Verification**: the exact input or command, and the result before and after. Say what you couldn't check.
- **Merge danger**: Door is `one-way` when a revert leaves something behind (a migration, deleted data, a published API, sent emails), with why. Blast Radius is `contained`, `moderate`, or `wide`, then what outside the diff is affected.

**Reply:** the title and link, whether it is a draft, what the reviewer should know, and what is left to the user.
