---
name: neuromancer-document
description: Use to establish, update, or audit architecture documentation and diagrams. Keep views linked to repository evidence and decisions, use ArchiMate semantics, and prefer PlantUML with a Mermaid fallback.
---
# neuromancer-document

Read [the doctrine](references/doctrine.md) before acting. Use [the ArchiMate view guide](references/archimate-views.md) for modeling and rendering, and [the maintenance guide](references/maintenance.md) to assess impact and verify changes.

1. Identify the audience, concern, and scope. Locate the applicable architecture contract, decision records, design collateral, source code, and deployment evidence. Use the existing documentation structure, canonical model or editable diagram sources, owners, and validation commands. When a documentation baseline is needed, create or update the smallest set of views that addresses the project's concerns.
2. For a brownfield baseline, substantiate the architecture shown and record any mismatch with approved intent. For greenfield or planned changes, label target views with the status of the governing design. For maintenance, compare the change with the existing views and update the affected facts, decisions, links, and editable sources together. Use stable names or IDs when an element is reused across views.
3. Prefer `.puml` for new architecture diagrams where the project's tooling supports it. Use Mermaid where PlantUML is unavailable or unsupported. Maintain one authoritative source for each view, using the existing model as the source when it governs the view. Use the applicable ArchiMate version for architecture concepts and relationships and for the terminology in linked design collateral.
4. Check the render, the model semantics, and the documented architecture against the appropriate evidence. Record the checks run, their results, and any gaps. For an audit request, report findings with the affected view, source, and owner when known. Apply repairs when the request includes upkeep.

For affected AI views, show the model and tool boundaries, data and action control points, approval and escalation paths, and where evidence is recorded, as applicable to the viewpoint. Link the agency envelope and control decisions where they govern the view.

## Handoff

Give `neuromancer-adopt` the baseline sources and owners. Give `neuromancer-design` and `neuromancer-plan` the affected views and their validation needs. Give `neuromancer-review` the updated sources, authority, and verification evidence. Refer approved, repeatable checks to `neuromancer-enforce`.
