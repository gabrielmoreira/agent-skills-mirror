---
title: Review and repair rounds
applicability:
- When the work depends on how repeated rounds of review and repair are run
---

A round is one whole-source review by a reader to whom the source is new, the repair of every finding that holds unless the requester decides to leave it, and a review of the changes by another agent. The reader is new each time because the run that wrote or repaired the source reads it with everything it knows, and a reviewer that goes on with one source runs out of findings before the source runs out of defects.

## Before the first round

A request for rounds asks for the repairs as well. Put what it leaves open to the requester in one question: whether other agents may be the reviewers, and any limit on rounds or cost. Where no other agent can be the reviewer, the requester can start each review in a fresh session from the brief below. A review by this run is not a round, and is reported as what it is.

## The reviewer's brief

Each reviewer is a unit under [[principle:bounded-delegation]] and [[principle:coordinating-delegated-work]], and its request is a whole-source review under this skill, briefed as [[guide:reviewing-agent]] requires. Besides the skill, give it a copy of the exact source, the bundle built from that copy, the description of the skill under review, and a place of its own for its records. Leave out the change history, any changelog, and the results of earlier rounds, and do not mention them: a reviewer told what was found or repaired looks there and takes the rest as cleared. A host can also pass a new agent the conversation or the state of the repository unasked; where it does, tell the reviewer to set that aside, and report it with the round. Have it return each finding with the requirement the source breaks, the evidence, why the source is wrong rather than merely different, its earliest authored cause, which is the first authored decision that made the defect possible, and the action it implies, each candidate it ruled out with the reason, and whatever it did not cover.

The reviewer does not check the external claims whose provenance the source records, as in `x-claim-provenance`, since their recorded sources would answer the same in every round; it judges only whether the text says more than the record supports. The check that [[guide:claim-provenance]] asks of a later reviewer is made once for all rounds, where that reach is permitted, and again only for a claim that changes, whose record changes, or whose date or version shows that it may no longer hold. This run makes it, except for a claim or a record that this run wrote or changed: another agent checks that one, together with the review of the changes where there is one and on its own where there is none. A field claim without a record stays open to a finding.

## Between rounds

Check each finding at its cited evidence before repairing it, revise the source for those that hold, closing the cases [[guide:path-rehearsal]] asks for each finding, and pass the strictest compiler check, accepted warnings aside.

The run that wrote or repaired the source cannot settle whether it was right: it reads what it meant, and its record of cases looks the same whether or not they were run. So have another agent review every change made since the whole-source review, whatever kind of file it touches, and every finding this run holds to be wrong, as [[guide:change-review]] describes. Where the round revised the source, that review starts only once the revision has closed its final state. Besides this skill, give that agent the exact state, the findings, the cases, every construct changed, and this run's reason for each finding it disputes. Repair what it finds, and have that reviewed in turn; the round is finished once nothing is left to repair. A finding on which that agent and this run still differ stays open and goes to the requester. The next round's reviewer is handed none of this.

At the end of the round, tell the requester which findings held and what their repair changed, and put to them together the findings that need their decision. One that they leave as it is stays on record as open by their decision, and one that they have not decided yet as awaiting it. Neither holds up a reviewer, and when a later reviewer returns either with nothing new, it is recorded there and not asked about again.

When round after round finds defects in one rule or one kind of work, their cause lies above the single findings: restate the rule, or take that kind of work through the [[guide:obligation-ledger]] again.

Keep a record of each round in re-readable working state: the fingerprint of the state reviewed, each finding and whether it held, and what its repair changed.

## Ending

What a new reader adds is a judgment of how the instructions read together: the text that selects and directs the child agent, wherever the source keeps it, including what a template tells the agent to write in its blanks. What a script prints is not part of them, even where it says what to do next: the agent meets each message alone, after a run, so the review of the changes can judge it whole, against the page that has the script run. So the rounds end when a full round leads to no repair of the instructions and they are still exactly what its reviewer read. Until then another round follows every edit to them, however small and whatever prompted it, and every round that left part of the source uncovered. An edit to anything else, such as a script with its messages, data, or a test, needs no other whole review: the review of the changes closes it, with the check for its own kind, which [[guide:shipped-files]] gives for shipped files. When the requester's limit or instruction ends the rounds sooner, say which edits to the instructions came after the last whole review.

Report how many rounds ran, what held in each, what changed, and what stays open, including findings left by the requester's decision, findings still awaiting it, and recorded claims that nobody but their author checked. The end of the rounds shows that the last reader found nothing more to repair in the instructions by reading them, not how an agent behaves with the skill.
