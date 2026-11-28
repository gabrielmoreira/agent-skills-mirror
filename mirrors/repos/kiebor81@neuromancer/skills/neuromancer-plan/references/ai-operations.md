# AI pilot and production readiness

Use this guidance when planning a product AI pilot, production deployment, or authority expansion. Link readiness evidence in the existing feature record, rollout plan, and runbook. Select the controls that apply to the deployment and the project's approval rules.

| Area | Evidence or decision |
| --- | --- |
| Rollout scope | Environment, users, data, enabled authorities, owner, applicable approvals, and the configuration evaluated for that stage. |
| Runtime evidence | Correlatable events for configuration, decisions, tool effects, approvals, denials, and escalations where applicable. Define access, redaction, and retention. Record observable outcomes and policy references. |
| Monitoring and ownership | Signals and thresholds for relevant quality, reliability, cost, or policy failures. Name who responds, when to escalate, and which effects require intervention. |
| Containment and recovery | Who can pause use or revoke tool access. Describe rollback, evidence preservation, and how operators reconcile or compensate for effects that already occurred. Verify these paths within the approved scope. |
| Expansion and revalidation | Evidence required to move from pilot to production or expand users, data, or authority. Recheck affected approvals and assurance when the scope or configuration changes. |

An alert about an action outside the approved scope should point the operator to the relevant decision and action evidence, the containment procedure, and the accountable owner. Agree when to reconcile effective runtime configuration against the intended and evaluated configurations. Include relevant provider, policy, tool, or permission changes and the project's review cadence where it applies. Route live mismatches to the operator for containment or correction within their authorized procedure, and re-evaluate affected scenarios through `neuromancer-assure-ai`. Repeated overrides, drift, or incidents feed into `neuromancer-evolve`. Verify applicable readiness evidence before enabling the requested rollout stage or expanding access or authority. Use `neuromancer-review` where the stage requires review.
