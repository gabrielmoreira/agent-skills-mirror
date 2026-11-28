# Architecture documentation maintenance

Use the project's existing documentation index or architecture contract to point to maintained views. For a new entry, record the view's concern and scope, owner if known, editable source or governing model, observed or target state, links to decisions or implementation evidence, and applicable validation. Update only the entries affected by the work.

## Assess the change

Review documentation impact when a change alters a boundary, state owner, public interface, dependency, deployment topology, or governing decision. Follow the affected references to architecture views, design documents, specifications, and decision records. Include downstream views that use the same concept when their claims change. If the existing views still apply, record why when the project requires impact evidence.

Update the affected sources in the same change. Preserve history and update index links when a view is moved or superseded. If actual behavior departs from approved intent, show that difference and route it to Design, Review, or Exception as appropriate. Code drift and an outdated view need different evidence and remedies.

## Verify before closure

| Check | Evidence |
| --- | --- |
| Render and published links | The project's renderer succeeds, the output is readable, links resolve, and tracked generated outputs match their sources. |
| ArchiMate semantics | The declared version, viewpoint, element types, relationship types, endpoint compatibility, and direction match the chosen model. Record automated validation and reviewer judgment at the scope each covers. |
| Architecture accuracy | Current-state claims match relevant code, build, or deployment evidence. Target-state claims match their referenced design and approval status. Decision and invariant links resolve to the correct scope. |

Record verified, review-only, or unverified checks as appropriate. Missing or stale required documentation blocks closure. A scheduled follow-up records an owner and deadline. To waive a closure requirement, use `neuromancer-exception` to record an independently approved waiver with the affected view and revision, requirement, exact scope, owner, and deadline. Give Review the approval reference and the status of any checks that remain required. Apply the same checks in an on-demand audit or an existing release review and report evidence for each affected view.
