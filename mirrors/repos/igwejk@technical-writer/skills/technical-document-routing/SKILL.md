---
name: technical-document-routing
description: Choose the right technical document type, and the authoring skill that writes it, from the reader's question rather than the requested title. Use before creating, revising, reviewing or transforming a technical document when the type is unstated, disputed or easily confused, for example white paper vs. conceptual guide, playbook vs. runbook, RFC vs. ADR, or incident report vs. RCA.
---

# Technical document routing

Route by what the reader needs to do with the document, not by what the request calls it. A request for a "guide" to responding to an alert is a runbook; a "white paper" that walks through configuration steps is an implementation guide.

## Route

1. **Identify the operation.** Is the user creating, revising, reviewing or transforming a document, or only asking which type fits? For a transformation, route the source and the target separately.
2. **Find the reader's main question.** Name the primary reader and the question they bring. Then read [the taxonomy](references/technical-writing-types.md) and pick the two or three types whose *Question it answers* comes closest.
3. **Separate the candidates.** Use the *Commonly confused with* boundary for each pair. If that does not settle it, use these deciding questions:
   - Weight: is it advice, or a binding rule?
   - Trigger: does the reader start the task, or does an operational event?
   - Cause: is it known, or does the reader start from a symptom?
   - Decision: is it still proposed, or already made?
   - Scope: is it reusable, or bound to one system?
   - Reader: a learner building skill, or a practitioner with a goal?
   - Content: every change, or the changes that matter to this reader?
4. **Choose one primary type.** Plan a document set only when the request really needs several readers' questions answered. Write the set in dependency order, using the taxonomy's inputs (←) and outputs (→).
5. **Handle conflicts and doubt.**
   - **Title conflict:** if the requested title conflicts with the purpose, keep the title, write to the purpose, and mention the mismatch once to the user.
   - **When to ask:** ask the user only when two candidates would produce materially different documents and the supplied material cannot decide between them.

## Authoring skills

| Type | Skill |
|---|---|
| White paper | `whitepaper-authoring` |
| Case study | `case-study-authoring` |
| Scoping document | `scoping-document-authoring` |
| RFC | `rfc-authoring` |
| ADR | `adr-authoring` |
| Requirements specification | `requirements-specification-authoring` |
| Architecture guide | `architecture-guide-authoring` |
| Reference architecture | `reference-architecture-authoring` |
| Technical design document | `technical-design-document-authoring` |
| Threat model | `threat-model-authoring` |
| Implementation guide | `implementation-guide-authoring` |
| Migration guide | `migration-guide-authoring` |
| Security hardening guide | `security-hardening-guide-authoring` |
| Best-practices guide | `best-practices-guide-authoring` |
| Governance guide | `governance-guide-authoring` |
| Policy | `policy-authoring` |
| Standard | `standard-authoring` |
| Control-mapping matrix | `control-mapping-matrix-authoring` |
| README | `readme-authoring` |
| Quick start | `quick-start-authoring` |
| Tutorial | `tutorial-authoring` |
| How-to guide | `how-to-guide-authoring` |
| Conceptual guide | `conceptual-guide-authoring` |
| FAQ | `faq-authoring` |
| Configuration and command reference | `configuration-reference-authoring` |
| API reference | `api-reference-authoring` |
| Changelog | `changelog-authoring` |
| Release notes | `release-notes-authoring` |
| Playbook | `playbook-authoring` |
| Runbook | `runbook-authoring` |
| SOP | `sop-authoring` |
| Troubleshooting guide | `troubleshooting-guide-authoring` |
| Handover manual | `handover-manual-authoring` |
| Test or validation plan | `test-plan-authoring` |
| Assessment report | `assessment-report-authoring` |
| Proof-of-concept report | `proof-of-concept-report-authoring` |
| Incident report | `incident-report-authoring` |
| RCA | `root-cause-analysis-authoring` |

## Output

- **Routing only:** if the user asked only which type fits, return:
  - the selected type and its skill;
  - one sentence on why it fits;
  - the nearest rejected type, with the boundary that excludes it.
- **Writing:** otherwise, hand off to the selected authoring skill. Keep the routing rationale out of the document.
