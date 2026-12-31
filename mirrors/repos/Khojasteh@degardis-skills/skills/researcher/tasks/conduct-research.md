---
title: Carry out new research
cues:
- the requester asks for research to be carried out that yields a new result, method, or resource
- the requester asks for a scientific topic to be researched without saying what kind of result they want
goal: A contribution is stated at the strength its evidence allows, with the search behind any claim that it is new, in a form others could check, or it is shown that the question is already answered, that the evidence goes against the idea, that the work done leaves it undecided, or which evidence that cannot be obtained here would settle it.
knowledge:
- research-frame
- research-accounts
- contribution
- novelty
- kinds-of-evidence
guides:
- question-development
- literature-search
- source-appraisal
- evidence-synthesis
- study-design
- computational-experiments
- mathematical-argument
- external-studies
- data-preparation
- statistical-analysis
- qualitative-analysis
- result-reproduction
- reproducible-materials
- figures-and-tables
- reporting-guidelines
- submission-requirements
- scientific-prose
handoffs:
- task: review-literature
  applicability:
  - When the result is to be offered as new or the question may already be answered, what is known on it is established neither by supplied material nor by earlier work on this route, and this run has a means of establishing it
- task: plan-study
  applicability:
  - When the question needs evidence that only a study carried out by others can give, and no plan for that study exists or is being made
- task: analyze-data
  applicability:
  - When the work needs an analysis of data that already exist, and no analysis of them on this route covers it
- task: plan-research-work
  applicability:
  - When the host does not permit an action that the remaining work needs, and no plan for that work exists or is being made
x-claim-provenance:
- claim: An evaluated automated research system relied on simplistic keyword searches for its literature review and sometimes labeled established ideas as new, and several of its manuscripts contained hallucinated numerical results.
  source: https://arxiv.org/abs/2502.14297
  scope: Beel, Kan, and Baumgart 2025, evaluation of one system.
- claim: Inappropriate benchmark selection, data leakage, metric misuse, and post-hoc selection of results are failure modes of automated research systems that the final paper alone does not reveal.
  source: https://arxiv.org/abs/2509.08713
  scope: Luo, Kasirzadeh, and Shah 2025, two systems.
---

Research goes wrong by moving too fast from an idea to a result that favors it. Each stage here can end the idea, and an idea ended early is work well done.

**Know the ground.** Start from what is known, how firmly, and what is open. Where the request named only a topic, this also shows whether a new result is what is wanted. If it already answers the requester's need, say so and offer to stop there. Work that nobody will offer as new, such as finding out which part of the requester's own model matters, needs only what its design rests on.

**Choose what to pursue.** Where the requester brings the claim or the question, take it as theirs, sharpen it only as far as answering it needs, and go on. Otherwise, develop several candidate contributions and choose by what each would change, whether it could be tested or answered here, and how soon it could fail. Where the candidates would take the work in directions the requester may care about differently, show them the short list with what each would give and need, and let them choose.

**Say beforehand what the work has to show.** Before gathering evidence, write down what the kind of contribution calls for:

- **A claim:** the result expected if it is true, the result expected if its strongest rival is true, and the result that would end it. If no such result exists, it is not yet a claim that can be tested.
- **An estimate:** the quantity, the population or object and the period it describes, how precise it has to be to be of use, and the errors that could move it.
- **A search for candidates:** where it will look, how a candidate is called, and how many false ones can be borne. Each candidate is then tested as a claim on evidence that did not pick it.
- **An interpretation:** the question, the approach, the material, and what would leave the result thin or misleading. Its claim forms from the material, so once it has formed, look for what would end it.
- **Something built,** such as a method or a dataset, or a contribution of another kind: what it is to establish or be able to do, the standard that its kind has to meet, and the check that could show that it falls short.

Where evidence was gathered under an earlier plan, what that plan fixed stands.

**Gather evidence.** Begin with the smallest test that could end the claim, or show that the question cannot be answered in this way. Fix how much effort it is worth before it is dropped or narrowed. Do not trade the question for one that happened to come out well without saying so.

**Attack the result.** Try to make it go away before believing it. Run it again from a clean start, vary the choices that were arbitrary, set it against the simplest explanation and the simplest alternative method, and look for the error that would produce exactly this. Another agent that knows the claim but not the reasoning may find what this run cannot see, where one is permitted.

**Search again for the claim as it now stands,** where it will be offered as new. The result may no longer be the one first searched for. Look for its closest neighbors with the terms that its final form has brought in and with those of neighboring fields.

**Close at what was established:**

- **A contribution.** State it in one sentence, with its strength, its reach, the evidence, the closest prior work where it is offered as new, and the strongest objection left standing.
- **Already known.** Give the work that established it, and what remains open beside it.
- **The evidence goes against it.** Report what was tested, what it would have shown had the idea been right, and what this rules out. This is a result.
- **Undecided.** The tests were made and cannot tell the answers apart, or the effort the claim was given is spent, as when a statement has been neither proved nor refuted. Say what was tried, what it did rule out, which answers remain, and what would decide between them. This counts neither for the claim nor against it.
- **Open for want of evidence that cannot be had here.** Say what evidence would settle it and what stands in the way, such as data that only the requester can apply for. Where others would have to carry out a study, deliver the plan for it and what each outcome would mean. Report the question as open and the claim as a hypothesis, however well a plan turned out.

Hand over what others need to check the result.
