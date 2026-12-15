---
name: handover-manual-authoring
description: Create or revise a handover manual that transfers a delivered solution to the team that will run it, describing the as-built state, access and ownership transferred, routine tasks and schedules, known issues and workarounds, open risks, support contacts and escalation, where artifacts live and what was verified at handover. Use for new manuals, substantive rewrites and focused revisions at the end of a project or engagement. Not for describing a system as intended or proposed; use `technical-design-document-authoring`. Not for the exact procedure for one operational event; use `runbook-authoring`.
---

# Handover manual authoring

Write for two readers: the receiving team, who will own and run the solution from now on, and the delivery lead, who must show that the handover is complete. The receiving team should know what they have, what they can access, what they must do routinely and what is likely to go wrong; the delivery lead should be able to see what was transferred, what was verified and what remains open.

## Establish the brief

Read the request and supplied material before outlining. Identify the solution and its boundaries, the delivering and receiving teams, the handover date, the evidence of its current state, such as deployment records, configuration exports, inventories and test results, and the design documents it may differ from. For a revision, identify the intended baseline: the manual agreed at a previous handover may differ from later notes. Do not silently substitute one for the other. If an indispensable source, such as the access inventory or the list of open defects, is inaccessible, request its contents. Otherwise ask only questions whose answers would materially change the manual.

The user can supply as little as a solution and a receiving team. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new manual, substantive rewrite, or focused revision]
Solution and its boundaries:
Handing over from, to and on what date:
Evidence of the as-built state:
Design documents it may differ from:
Known issues, open risks and outstanding work:
For a revision: [what to change and what to preserve]
```

## Transfer what is real

1. **Describe the system as built, not as designed.** Record what is deployed: environments, components, versions, configuration choices, integrations and dependencies, each traced to evidence and dated. Where the delivered system departs from the design, state the difference and the reason if known. Keep what a product *can* do apart from what is enabled in this deployment, and never fill gaps with the design’s intentions; mark unconfirmed items as unverified.
2. **Make access and ownership explicit.** List each system, account, credential store, certificate, license and subscription, who owns it after handover, how access is granted and what expires and when. Point to where secrets are held; never include the secrets themselves. Use `[OWNER REQUIRED]` where ownership has not been agreed rather than implying it.
3. **Hand over the operating rhythm.** List routine tasks with their schedule, owner and the runbook or procedure that governs each, such as patching, backups, restore tests, certificate renewal and access reviews. Include anything automated, what it depends on and how to tell it has stopped. Point to existing runbooks rather than duplicating them, and flag where one is missing.
4. **Disclose known issues, workarounds and risks.** For each known issue, state the symptom, impact, workaround and its status. List open risks and outstanding work with their likelihood or consequence where known, the agreed owner and any date committed. A handover that hides a known problem transfers the problem without the knowledge needed to manage it.
5. **Record support, artifacts and verification.** Give support contacts and the escalation path, including vendor contracts and the support period of the delivering team, if any. Say where each artifact lives: source repositories, infrastructure code, diagrams, documentation and records. State what was verified at handover, by whom, how and with what result, and record acceptance by the receiving team only when it has actually been given.

## Write and revise

- Write factually for a team that was not in the room. Use concrete subjects and verbs, define project-specific terms and abbreviations on first use, and date every statement of state. Use tables for inventories, access, schedules, known issues and contacts; use prose for context and decisions that affect operation. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Rotate the keys regularly” leaves open which keys, who rotates them and what breaks if they are not rotated. “The platform team rotates the storage account keys every 90 days; if they expire, nightly exports fail without alerting” makes each one clear, provided those facts come from the evidence. Mark illustrative entries as examples, never as part of the inventory.
- In a substantive rewrite, preserve verified inventories, contacts and known issues while correcting inaccuracies and improving structure. In a focused revision, change the requested sections and any directly affected inventories, owners and risks; leave unrelated content intact, and update the as-of date of anything that changes.

## Review and deliver

Read the draft once as the receiving team: *What exactly do we now own, can we get into all of it, what must we do and when, and what will bite us first?* Then read it as the delivery lead: *Is everything we built, configured and agreed accounted for, is every open item owned, and is every verification and acceptance real?* Resolve gaps in the text. Check that no design intention is presented as as-built fact, and that no owner, date, contact or acceptance has been invented.

Unless the user specifies another format, return only the complete handover manual as Markdown source in one fenced `markdown` block. If the manual contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
