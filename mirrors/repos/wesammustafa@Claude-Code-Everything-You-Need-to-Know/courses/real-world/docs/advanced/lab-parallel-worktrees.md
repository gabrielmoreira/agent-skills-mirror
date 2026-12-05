# Parallel worktrees and real merges

<sub>**Advanced** · Optional lab · about 25 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the hands-on side of Advanced lesson 1, Choose how to split the work, which decides whether two jobs are independent enough to run at once. Here you run two such jobs in two Claude Code sessions at the same time and merge the result. No core lesson or capstone depends on it, so you can skip it. It asks you to use Git commands in the shell and read short lists of changed files, and explains each one as you meet it.

## Goal

By the end of this lab you can run two Claude Code sessions at once, each in its own Git worktree; brief each with only its job; review both changes before either session commits; and merge both branches into `main`, settle the conflict and remove the worktrees.

## The job

> **Nadia:** The kitchen wants the list one slot to a printed page, and Sam wants an endpoint that lists the gift boxes.

Online ordering opened on Friday 4 December, and your `project/` folder holds the bakery's repository as it stood that day. `npm run kitchen` builds the kitchen list, `kitchen/index.html`, from `kitchen/list.js`, and `kitchen/style.css` styles it; printed, the slots run on from one page to the next. The request handlers are in `api/`, routed by `api/index.js`, and `lib/menu.js` works out a gift box's price and allergens from what is in it. `npm test` runs the tests. This lab starts from its own copy of the repository, so your files from earlier lessons don't carry over.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- Git and Node.js, and two terminals in the lesson's folder. Its remote is a practice one, `.practice/origin.git` in the same folder, so a push never leaves your machine.

## The idea

Two sessions in one folder edit the same files, and each can undo the other's work. A **worktree** gives each session a folder of its own: a second checkout of the same repository, on a branch of its own. A **branch** is a line of commits you can later bring into `main` with a **merge**. `claude --worktree <name>` makes the worktree at `.claude/worktrees/<name>`, on a new branch called `worktree-<name>`, and starts the session there.

A worktree keeps the sessions apart while they work, not what one needs from another, and not when you merge. So pick jobs that change different files and don't wait on each other's work. And a fresh checkout has only what Git tracks: `.env` and the other files Git ignores don't come along.

Each session's change is still yours to review. Ask each one to wait for you before it commits, look at both changes, and only then let them commit. When two branches change the same lines, Git stops the merge on a **conflict** and marks both versions in the file for you, or Claude, to settle. Run only as many sessions as you can review this way.

The project's `CLAUDE.md` asks every change to add a line at the end of `README.md`, so two sessions often both change it. Whether Git stops on it depends on where each line went.

## Worked example

1. **Decide first, then open the repository.** A worktree is a fresh checkout of the repository. Before you start, decide what it won't have that your folder has. Then start Claude Code at the repository's root, the folder the terminal starts in, and trust the folder when it asks. Git keeps the whole repository there, and that's where `claude --worktree` makes the worktrees:

   ```bash
   claude
   ```

   A fresh checkout has only what Git tracks: `.env`, which holds the till's key, and the other files Git ignores don't come along. Tell a session that needs one, or list the file in `.worktreeinclude`.

2. **Keep worktrees out of Git.** Ask Claude to ignore the folder the worktrees will live in, and commit the rule:

   ```text
   Add .claude/worktrees/ to the .gitignore at the repository root and commit it.
   ```

   Without the rule, the worktrees show up as untracked files in your main checkout. In a terminal, push the commit, since a new worktree branches from the remote's default branch ([Worktrees](https://code.claude.com/docs/en/worktrees)):

   ```bash
   git push
   ```

3. **Pick two jobs that won't collide.** Ask Claude which files each of Nadia's two changes would touch, and whether two sessions can make them at once:

   ```text
   The kitchen wants its list one slot to a printed page, and Sam wants GET /api/gift-boxes. Which files would each change touch, and can two sessions make them at once?
   ```

   Two sessions can work at once only on jobs that change different files and don't need each other's work: otherwise one waits on the other, or undoes it when you merge. Suppose you also wanted the order page to show the gift boxes, in a third session. The print view changes `kitchen/` and the endpoint `api/`, and neither needs the other, so they can run at once. The order page would call `GET /api/gift-boxes`, which the other session is still writing, so it has to wait for it. Then leave this session with `/exit`, so terminal 1 is free for the first worktree.

## Your turn

1. **Start the first session and brief it.** In terminal 1, start a session in a new worktree named `print-view`. In your own words, give it its one job, the kitchen list printed one slot to a page, and ask it to wait for you before it commits. Claude Code makes `.claude/worktrees/print-view/` on a new branch, `worktree-print-view`, and works there.
2. **Start the second session beside it.** While the first session works, start the endpoint's session in terminal 2, in a worktree named `gift-boxes`, with `claude -w gift-boxes`. Brief it the same way: only its job, `GET /api/gift-boxes` with each box's contents, price and allergens, and the wait before it commits.
3. **Compare both changes before either commits.** In a terminal, list what each session changed in its worktree, then decide whether either changed a file the other one changed:

   ```bash
   git -C .claude/worktrees/print-view status --short
   ```

   Your main checkout's `git status` shows neither session's edits: they happen in other folders. If both lists name the same file, such as `README.md`, Git may stop on it when the second branch merges: it stops where both changed the same lines. If a session already committed, `git -C <folder> log --stat main..HEAD` shows what it changed. Then tell each session to commit, on its own branch.
4. **Merge both into main and run the tests.** In a terminal, in your main checkout, merge both branches into `main`:

   ```bash
   git merge worktree-print-view
   git merge --no-edit worktree-gift-boxes
   ```

   The first merge moves `main` forward, since it hasn't moved since both worktrees started. If both branches added a line in the same place in `README.md`, the second stops there, and Git won't choose between them. Otherwise it finishes on its own. The print view's session is done now, so leave it with `/exit` and remove its worktree when Claude Code asks. Removing a worktree deletes its folder and its branch, with any commit on it that `main` doesn't have, so remove one only once its branch is merged. Start Claude Code again in terminal 1, in your main checkout, since a session in a worktree can't change files there, and if the merge stopped, ask it in your own words to settle the conflict in `README.md` and finish the merge. Then run `npm test` on `main` and press Check.
5. **Remove the last worktree.** The endpoint's branch is merged too, so leave the second session with `/exit` and choose to remove its worktree. If you kept one, run `git worktree remove <path>` from your main checkout. If Git refuses because the worktree is locked, run `git worktree unlock <path>` first ([Worktrees](https://code.claude.com/docs/en/worktrees#worktree-locks-and-manual-removal)).

## Check

The lab's check reads two things:

- both changes are merged into `main`: the kitchen list prints one slot to a page, `GET /api/gift-boxes` lists each box with its contents, price and allergens, `README.md` keeps both branches' lines, and `npm test` passes
- both worktrees are removed once their branches are merged

What the check can't see: that each worktree was a Claude Code session's. The steps see each worktree at `.claude/worktrees/<name>`, on its branch `worktree-<name>`, while the sessions run. Once a worktree is removed, Git keeps no trace of its session, so the check reads what the sessions left in Git instead.

What only you can judge: how many sessions could you really review at once?

## Try it elsewhere

- **Software:** two bug fixes in different modules of your own project, two worktrees, one merge, and the one file both of them touched.
- **Workplace:** two people editing different sections of a proposal. What would make their edits collide, and how would you tell before you put them together?
- **Student:** splitting a group report. Which sections can be written at the same time, and which depend on another's results?

<a id="on-your-own-computer"></a>
## On your own project

The same moves work in any Git repository with at least one commit:

1. Add `.claude/worktrees/` to the repository's `.gitignore`, commit it, and push it.
2. Run `claude --worktree <name>`, or `claude -w <name>`, once for each job, each in a terminal of its own. If you haven't run `claude` in that repository before, run it there once and trust the folder first.
3. List gitignored files a fresh checkout needs, such as `.env`, in a `.worktreeinclude` file at the repository root, so Claude Code copies them into each new worktree. Dependencies still need installing.
4. Merge each branch from your main checkout. When a merge stops on a conflict, open the file, keep what each branch meant to add, and commit. When you leave a session, Claude Code asks whether to keep or remove a worktree with changes or new commits; a clean one it removes by itself, unless you named the session.

The Desktop app can also run a session in its own worktree, and cloud sessions on the web run in parallel without local worktrees.

## Technical detail

| Command | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `claude --worktree <name>` | makes `.claude/worktrees/<name>` on the new branch `worktree-<name>`, from the remote's default branch, and starts the session there | `git worktree list` | an untrusted folder: no worktree is made | [Worktrees](https://code.claude.com/docs/en/worktrees) |
| `.worktreeinclude` | gitignored files to copy into each new worktree | the file is there in the worktree | dependencies still need installing | [Worktrees](https://code.claude.com/docs/en/worktrees) |
| `git -C <folder> status --short` | lists the changes in another worktree | each line names one changed file | your main checkout's own `git status` lists none of them | [git status](https://git-scm.com/docs/git-status) |
| `git merge <branch>` | brings a branch's commits into the branch you are on | `git log --oneline --graph` | both branches changed the same lines: the merge stops on a conflict, marked in the file, until you settle it and commit | [git merge](https://git-scm.com/docs/git-merge) |
| A session in a worktree | edits and runs commands in its own worktree only | its changes show in `git -C <worktree> status --short` | an edit, a command or a `git -C` aimed at the main checkout is refused: change the main checkout yourself, or in a session started there | [Worktrees](https://code.claude.com/docs/en/worktrees#how-claude-code-enforces-isolation) |
| Leaving a session | a worktree with changes or new commits asks keep or remove; a clean one is removed, unless the session is named | `git worktree list` | another session still open in it keeps the worktree | [Worktrees](https://code.claude.com/docs/en/worktrees) |

## Go further

- [Run parallel sessions with Git worktrees](https://code.claude.com/docs/en/worktrees): how `--worktree` makes a checkout and a branch for each session, and how they are cleaned up.
