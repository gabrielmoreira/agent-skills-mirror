---
name: runbook-authoring
description: Create or revise a runbook that tells an operator exactly what to do when a specific alert or operational event occurs, with the trigger, preconditions and access, exact steps and commands with expected output, checks at each branch, stop conditions, rollback and escalation. Use for new runbooks, substantive rewrites and focused revisions of operational procedures. Not for diagnosing a symptom whose cause is unknown; use `troubleshooting-guide-authoring`. Not for guiding judgment across a kind of situation; use `playbook-authoring`. Not for a formally approved procedure that must produce records; use `sop-authoring`.
---

# Runbook authoring

Write for two readers: the on-call operator who must act when the trigger fires, and the service owner who is accountable for the procedure being safe and current. The operator, possibly tired at 3 a.m. and new to this service, should be able to follow it without guessing; the owner should be able to see what it changes, what could go wrong and when someone else must take over.

## Establish the brief

Read the request and supplied material before outlining. Identify the triggering alert or event, the service and environment, the intended end state, the tooling and access the operator has, and the source of each command: tested procedures, configuration references, shell history or incident notes. For a revision, identify the intended baseline: the version operators currently use may differ from the one supplied. Do not silently substitute one for the other. If an indispensable source, such as the alert definition or the tested command sequence, is inaccessible, request its contents. Otherwise ask only questions whose answers would materially change the runbook.

The user can supply as little as an alert and a goal. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new runbook, substantive rewrite, or focused revision]
Trigger: [alert name, event or request that starts it]
Service and environment:
Desired end state:
Commands, tools and access available:
Escalation path, if known:
For a revision: [what to change and what to preserve]
```

## Make every step executable

1. **Pin down the trigger and preconditions.** Name the exact alert, event or request, including its identifier and where it appears, and say when this runbook does not apply and which document does. List preconditions before the first step: required access and roles, tools and versions, maintenance windows, and checks that confirm the operator is on the right system. An operator who discovers missing access halfway through a procedure is worse off than one who never started.
2. **Write exact steps with expected results.** Give one action per step, the exact command or console path, where to run it and what the output looks like when it succeeds. Mark values the operator must substitute, such as `<cluster-name>`, and say where to find them. Never invent commands, flags, paths or output; where an exact command is unknown, insert `[COMMAND REQUIRED: what it must do]`. Record the version or date for which commands were tested when that affects them.
3. **Make every branch observable and every risk visible.** Each decision must rest on something the operator can see: an output value, a metric threshold or a status, such as “if `ready` is less than `desired` after five minutes”, never “if the service looks unhealthy”. Flag destructive or irreversible actions before the step, with what they affect and how to confirm the target first. State stop conditions: the observations that mean the operator must stop, leave the system as it is and escalate.
4. **Provide rollback and verification.** For each change, say how to undo it and how to confirm the undo worked, or state plainly that it cannot be undone. End with checks that prove the end state was reached and the alert has cleared for the right reason, plus what to record for the incident report.
5. **Define escalation by who, when and how.** Name the role or rotation, the conditions and time limits that require escalation, the channel or paging route and the information to hand over: what was observed, which steps were run and their output. Use `[OWNER REQUIRED]` or `[ESCALATION CONTACT REQUIRED]` rather than inventing a team or a person.

## Write and revise

- Write for someone under pressure. Use short imperative steps, numbered in order, with commands in code blocks and expected output immediately after. Put warnings before the step they govern, not after. Keep context brief and at the top; move background explanation to a linked document. Brief is not cryptic: remove filler and repetition, but give each step the conditions and identifiers the operator needs to act without guessing. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Restart the service” leaves open which service, on which hosts, and whether traffic is dropped. “Restart `payments-api` on one node at a time with `[COMMAND REQUIRED]`; each restart drops that node’s in-flight requests, so wait for it to report ready before the next” makes each one clear. Mark illustrative output as an example, never as captured from the system.
- In a substantive rewrite, preserve tested commands, thresholds and hard-won warnings while correcting inaccuracies and improving structure. In a focused revision, change the requested steps and any directly affected preconditions, branches, rollback and verification; leave unrelated steps intact.

## Review and deliver

Read the draft once as the operator: *Is this the right runbook, do I have what I need before I start, what do I type, what should I see, and when do I stop and call someone?* Then read it as the service owner: *What does this change, what could it break, can it be undone, and is every command one we have actually run?* Resolve gaps in the text. Check that every branch is observable, every destructive step is flagged, every change has a rollback or a stated reason it has none, and no command has been invented.

Unless the user specifies another format, return only the complete runbook as Markdown source in one fenced `markdown` block. If the runbook contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
