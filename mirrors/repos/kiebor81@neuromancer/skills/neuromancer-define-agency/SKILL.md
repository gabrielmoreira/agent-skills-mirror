---
name: neuromancer-define-agency
description: Use when a product AI capability is delegated authority to take actions, delegate work, route a governed workflow, or make binding decisions. Establish or review its bounds, approvals, and accountability.
---
# neuromancer-define-agency

Read [the doctrine](references/doctrine.md) before acting. An agency envelope records the authority a human owner delegates to a specific capability. Use the existing contract or decision format, or embed [the envelope template](references/agency-envelope.md) in it.

1. Identify the feature, environments, accountable human owner, and decision authority. Trace the workflows and decisions the capability affects, including through service accounts, integrations, and other agents. For an existing integration, compare observed access and behavior with approved authority and record discrepancies. Flag live activity outside the envelope for the accountable operator and follow applicable incident and containment procedures within the authorized scope.
2. Define which data and tools the agent may access, which decisions it may make, which actions it may perform, who it may delegate to, and what it may change. Scope grants to the applicable actor, target, and environment. Identify material side effects, authority limits, approvals, and escalation for ambiguity, missing information, or a request outside the envelope.
3. Specify where identity and authorization are checked before effects, who can pause or revoke authority, and which records demonstrate the applicable decision, approval, and outcome. Link obligations to requirement and invariant IDs. Hand the enforcement points to `neuromancer-design-ai-controls` and the scenarios to `neuromancer-assure-ai`.
4. Record the scope, exact proposal revision, authority, and approval reference. Drafting can proceed on a proposed envelope. Before enabling or expanding authority, verify the applicable approval, operational controls, and required evaluation and rollout readiness evidence for that scope. Revisit the envelope when decision rights, actions, delegation, data access, or accountable ownership materially change. Use `neuromancer-exception` for a requested deviation from an approved bound.
