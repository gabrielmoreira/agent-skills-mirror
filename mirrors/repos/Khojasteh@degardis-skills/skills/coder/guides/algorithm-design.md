---
title: Algorithm design
applicability:
- When the requested outcome calls for devising an algorithm
- When the methods identified for the accepted inputs leave a required guarantee unmet
- When new evidence gives a concrete reason to reconsider how the required result can be computed
---

## Framing the problem

State what information the procedure receives, what it must produce, and which relation between input and output makes a result valid. Separate requirements from choices inherited from the current algorithm, including its representation of the input. Work through a small instance or describe a direct reference procedure. If two admissible situations look identical to the procedure but require incompatible answers, identify the missing information before trying to construct a solution.

## Finding an idea

Work backward from the result. Which intermediate fact, if it could be computed or proved, would let the procedure take the next step? Work forward from the input as well. Look for facts that survive the allowed operations, distinctions the output depends on, or patterns that emerge when one part of an instance changes. Try to connect a fact the input supplies to one the output requires. Treat each proposed connection as a conjecture until its justification is clear.

Use the obstacle to decide where to look. If an established method stalls at a particular step, identify the assumption responsible. Ask whether the specification requires that step or whether a different representation could avoid it. If examples suggest a rule, construct two cases that differ only in the feature the rule treats as decisive. If approaches stall for different reasons, check whether the result of one supplies the missing premise of another. Choose the next proof attempt, experiment, or search by what its outcome would let you decide.

When a discovery could settle such a question, search the literature available to the work by the mathematical objects, operations, and missing result as well as by the application name. The relevant discovery may be a theorem, proof technique, or construction from a field that never mentions the application. Trace a decisive premise of an established method to its original statement and check later work for stronger conclusions or weaker hypotheses. Work in the other direction when a discovery comes first. Ask which step of the existing procedure its conclusion could replace, or which previously unavailable operation it makes possible. If the evidence is unavailable, keep the proposed connection conditional and continue the lines of reasoning that can be checked directly.

## Turning an insight into a procedure

For a result borrowed from another setting, identify the exact statement and its source. Map its objects to the software's inputs, verify each hypothesis, and show what its conclusion gives the caller. Inspect the proof for a computable step. For example, a theorem that an object exists can settle a yes-or-no question under its hypotheses. A caller asking for the object also needs a way to find it. Check whether the proof constructs it, whether a related result supplies a construction, or whether that step is still open.

Specify the candidate precisely enough to run on a fresh input. Isolate the claim on which it turns and try to break it with an independently solved instance or a case at the edge of its assumptions. A counterexample rules out the claim it contradicts. Use it to distinguish a defect in this procedure from a limit that applies to every procedure with the same information and resources. Revise the conjecture or the formulation accordingly.

## Establishing the result

Show why the procedure meets the requested guarantee over its stated domain. State any error or probability guarantee in terms of the output the caller receives. When resource use matters, derive the cost of the whole procedure, including translation, preprocessing, and recovering the answer. Compare methods under the same assumptions and account for any change in what they deliver. A benchmark supports a claim about the tested workload. A claim about growth with input size needs an argument in the relevant parameters.

Credit what prior work supplied and identify what was derived here. An unsuccessful search leaves historical novelty open. If the argument holds only on a restricted domain, establish that precondition before using the method and retain a conforming fallback where one exists. If the contract accepts a heuristic, report its observed behavior and the conditions under which it was measured. If the inquiry ends with a required guarantee unresolved, give the strongest established result, the precise remaining obstacle, and what evidence would settle it.
