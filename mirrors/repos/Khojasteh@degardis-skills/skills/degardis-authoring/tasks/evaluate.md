---
title: Evaluate observed skill behavior
cues:
- the requester asks to obtain behavioral evidence by running a skill with an agent
- the requester supplies completed interactions and asks what the observed agent behavior establishes about the skill
goal: Return a behavior claim no broader than the supplied or freshly obtained evidence supports, with this task itself changing neither source nor evaluated artifacts.
knowledge:
- working-accounts
- evidence-bounds
- child-skill-and-agent
- compiler-evidence
- compiler-integrity
- earliest-authored-cause
guides:
- effective-compiler
- fresh-subject-protocol
- supplied-artifact
handoffs:
- task: review
  applicability:
  - When the question needs no observed behavior, only a judgment of supplied Degardis source as written, and has neither an unfinished review responsible for it nor a review outcome on this route
- task: revise
  applicability:
  - When the evidence establishes a defect in Degardis source, the requester asked to fix it or it lies in what this route wrote or changed, changing that source is authorized and permitted by the host, and no work on this route that is unfinished or was completed after that evidence is responsible for correcting it
- task: plan
  applicability:
  - When the evidence establishes a defect in supplied Degardis source, the requester asked to fix it, the host does not permit changing the source, and no unfinished plan or planning outcome on this route covers the defect
---

The evaluated artifact is the one loaded by the **subject**, the agent whose conduct is observed. For a run this task launches on a Degardis source, that is the bundle the effective compiler builds from the exact source, so establish first that it builds; a source that cannot be built gives a subject nothing to load, so report the structural blocker and launch nothing. Interactions that already happened belong to the artifact their agent had loaded, which can be older or newer than the supplied source: establish which one it was from the interactions, the requester, or a supplied copy, and place a cause in the supplied source only where the responsible provision still stands there. Where that artifact cannot be established, say so and claim no more than the interactions themselves show. A skill supplied without its Degardis source, whether a Degardis bundle or a skill authored another way, is a built artifact evaluated under its own identity; do not reconstruct or validate source that was not supplied.

Before choosing evidence, name every question the request needs answered. Whether a request routes, whether the child agent can recover what it needs from the bundle, whether a changed instruction moves behavior, whether an end-to-end case succeeds, and whether the guidance holds at a stated capability floor are different questions needing different evidence, and one request can raise several.

Then take, for each, the least demanding class that can settle it, and the fewest instances of that class. One observation closes a question whose answer is visible in a single return; replication is for a question whose answer varies from one subject to the next, and every instance beyond the first is spend earned by that variance rather than by wanting a firmer number. Interactions the requester already supplied are cheapest, because the behavior has already happened; judge them in their own context and do not rerun a case merely to produce tidier evidence. A question that reading settles, such as a contradiction, a missing branch, an unreachable instruction, or an incompatible limit, needs no run: its answer is what the skill prescribes, not what an agent did. A fresh instance is for the case where the unknown genuinely depends on what a fresh subject does. Of its two kinds, a comprehension case puts the situation to the subject and asks for its decision without doing the work, so it settles what the subject recovers from the bundle at a fraction of an execution's cost; keep execution for what only doing the work shows, such as whether the subject notices a condition as it arises.

Plan fresh instances around all the questions that need one rather than one instance per question: an instance settles every question whose decisions it puts in front of the subject, so the fewest instances come from a setup that leaves the most of those decisions open. A setup may depart from ordinary use to save cost, such as a smaller task or a tighter limit that brings a condition within reach sooner, as long as the subject still meets each decision a planned question turns on and makes it itself. A setup that makes such a decision for the subject, as a session where nobody can answer settles whether it asks, leaves that question unanswered and costs another instance, so establish before launching what the setup will show and allow the subject at each of those decisions. Where no single setup leaves them all open, put the plan, with the questions each instance will answer, to the requester before spending on it.

Classify an unsuccessful observation before attributing it. A guidance failure is one where the child agent had to supply something the guidance owed it — a routing decision, discriminator, authority, fallback, or completion test. Subject capability, host behavior, tool availability, permission, fixture quality, and infrastructure are different causes with different repairs.

When an observed guidance failure is evidence of a source defect, attribute it to its earliest authored cause and return that attribution: the provision, the failure mode, and the reach evidence. Choosing the repair belongs to the task that changes the source.

Raising capability answers a different question than the one asked. A run that succeeds only after a more capable subject was substituted is attribution evidence for the weaker one's failure: it points to capability, though one run of each leaves chance open. It is never evidence that the claimed floor can be met. Where the evidence cannot distinguish guidance from another cause, keep the attribution inconclusive and name the observation that would distinguish them.

Close every started case as supported, failed, blocked, or inconclusive rather than smoothing a gap into a general judgment.
