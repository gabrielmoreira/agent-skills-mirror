---
name: neuromancer-threat-model
description: Use to assess security design for material changes to identity, authorization, sensitive data, external integrations, or build and release trust. Trace threats to proposed controls and verification.
---
# neuromancer-threat-model

Read [the doctrine](references/doctrine.md) before acting. Use the repository's security design records or [the threat model record](references/threat-model-record.md). Scope the work to the system and change under discussion.

1. Identify assets, owners, actors and identities, entry points, and relevant trust boundaries. Trace sensitive data and privileged operations across application, integration, deployment, and build paths where they apply. Use `neuromancer-document` to link views to the affected requirements and decisions.
2. Describe credible failures and their consequences. Prioritize them using the project's risk rules and evidence about the scope and exposure. Identify existing controls, assumptions, and gaps. Use `neuromancer-design-ai-controls` for model context, retrieval, or delegated agent tool boundaries where they apply.
3. Propose controls at the relevant boundary. Link observable requirements to `neuromancer-specify` and design decisions to `neuromancer-design`. For each proposed control, record its owner, supported path, prohibited result, residual risk, and verification through authorized evidence or isolated fixtures. Use the project's appointed authority for approvals and acceptance of residual risk.
4. Hand bounded remediation to `neuromancer-plan` and approved repeatable rules to `neuromancer-enforce`. Give `neuromancer-review` the applicable scope, decisions, and evidence expected at closure. Use `neuromancer-exception` for a requested deviation from an approved rule. For a discussion or report-only request, return the proposed controls and open decisions in the response.
