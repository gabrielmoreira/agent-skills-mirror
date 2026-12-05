---
name: why
description: Use when the user wants to know why code, a value, or a design is the way it is, or when and why it changed.
disable-model-invocation: true
compatibility: Needs git. Works best with the gh CLI or the issue tracker's CLI, where pull requests and issues live.
---

# Why

Code shows what; the **record** shows why: the commits, pull requests, review threads, and issues that introduced a behavior and later changed it. Read the code to find the target, and answer from the record. When another skill calls this one, its rules win for scope and the reply.

## Steps

1. **Trail.** Pin the exact lines, symbol, or value the question is about, then find its **origin**, the commit that introduced the behavior, and every later commit that changed it. The last commit to touch a line is often a move, rename, reformat, or sweeping refactor: dig past it.
   - `git log -L <start>,<end>:<file>` or `git log -L :<function>:<file>` walks a range or function through history.
   - `git log -S'<value>'` or `-G'<regex>'` finds when a value or string appeared or vanished.
   - `git blame -w -C -C` sees through whitespace and moved code; `--ignore-rev <sha>` skips a formatting commit; `git log --follow` crosses renames.

   Done when the trail reaches the origin and lists each later change.

2. **Read** the record for each commit on the trail: its message; its pull request (`gh api repos/{owner}/{repo}/commits/<sha>/pulls`) with the body, reviews, and inline review threads; the issues it links; and the repo's decision records, changelog, and design docs. Tests added in the same change show what it guarded against. When the trail is thin (squashed "wip" commits, no pull request), widen to code comments, tests, docs, and neighboring commits. Done when every commit on the trail has its reason, or a note that the record gives none.

3. **Recheck** each reason against today where you can: the dependency version it worked around, the caller it served, the bug it guarded. People ask why mostly to decide whether they can change it. Done when each checkable reason is marked as still holding or gone.

4. **Answer.** Lead with the answer in a sentence or two, then the evidence. Cite every claim with its source (short SHA, pull request or issue number) and, where it helps, a short quote of what the author wrote. Label anything the record doesn't say as **inference**, and name what the record leaves open. With no record at all, say so plainly and give the best inference from the code, labeled. Done when every claim traces to a cited source or is labeled inference.
