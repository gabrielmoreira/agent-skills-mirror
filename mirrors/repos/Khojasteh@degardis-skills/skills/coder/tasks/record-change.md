---
title: Record or integrate work in version control
cues:
- version-control state should be changed, or a change recorded or described there
goal: The requested version-control outcome holds for exactly the work it was asked for, whether a commit, a rewritten or undone one, a change request, or a merged, rebased, or pushed branch; each record says what its change does and why from evidence that holds; conflicts are resolved with both sides' contracts kept; and nothing is published or rewritten beyond what the request asked.
knowledge:
- authorized-software-surface
guides:
- workspace-integrity
- version-control
- change-descriptions
- test-failures
handoffs:
- task: implement-change
  applicability:
  - When recording or integrating the work needs a change to the software beyond reconciling what the two sides already intended, the requester authorized that change, and it is not yet made
---

This task changes version-control state and the records that describe a change, not what the software does. Each of its effects needs its own ask: recording a commit, rewriting one, pushing, opening or updating a change request, merging, and tagging. A request for one of them, such as to commit, asks for no other, such as to push, except an effect it cannot happen without, as a change request cannot be opened until its branch is published.

Establish the repository's state under [[guide:version-control]] before acting: the branch and its upstream, what is staged, unstaged, and untracked, and any operation in progress. Decide what belongs to the work being recorded under [[guide:workspace-integrity]]: unrelated modifications, generated output, and anything that could hold a secret stay out unless the request names them, and where it is unclear what the request covers, that is the requester's to say.

Record one coherent change in each commit. Where the work mixes independent changes, separate them when the request or the project's conventions call for it, and otherwise say that the commit holds more than one. Write each message, title, and description under [[guide:change-descriptions]], claiming only what the evidence in hand shows: where the work was not verified in this run, its record does not say it was.

To merge or rebase, establish what each side intended and resolve each conflict so that both contracts hold, then verify the result with the project's adopted check for what both sides touched; when [[guide:test-failures]] applies, classify the result under it before changing anything in response. A hook or required check that fails is a result to classify, never to bypass.

Before a step that rewrites history others may hold, or that cannot be undone from this workspace, state what it will discard, and take it only when the request asks for that step.

Report what now exists and where: each commit by hash and subject, the branch and whether it was pushed, and the change request and its target. Say what was left out of the record and why, and name any check that was not run.
