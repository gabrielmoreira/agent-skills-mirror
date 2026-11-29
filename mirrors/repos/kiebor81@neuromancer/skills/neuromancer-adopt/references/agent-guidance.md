# Neuromancer project guidance
Keep the architecture contract, feature records, approvals, and verification evidence at their linked project locations for every agent. Before resuming work, read those shared records and check their current scope and applicability. Use the active host's supported skill loading and tools within its permissions.

Read the approved architecture contract before architectural or implementation changes. Use supported extension paths and authoritative state interfaces. Run required native architecture checks alongside existing tests. Do not bypass or weaken checks, alter approved boundaries, or introduce exceptions without explicit independent approval. Report failed or unverified invariants before closure. Use `neuromancer-deliver` for feature work spanning multiple stages and `neuromancer-status` for progress reports. During adoption, identify the project's contract and feature records, the approval authority, and the actual validation commands.

For the affected scope, retrieve the applicable pattern decisions and invariant IDs from the contract. Follow the linked decisions for rationale, supported extension paths, and conditions for reconsidering the choice.

Use `neuromancer-document` for architecture views and design collateral. Update affected required documentation in the same change and verify it through the project's validation and review. During adoption, identify the documentation index, editable sources or model, and supported renderer.

Use `neuromancer-threat-model` for material changes to identity, authorization, sensitive data, integrations, or release trust, including changes made through configuration. Use `neuromancer-audit` to assess effective controls between releases. Identify the gates, evidence, and authority required for each closure scope.

Use `neuromancer-code-hygiene` for maintainability assessments and material refactors where code structure or weak test seams affect change safety. Link findings and verification prerequisites in the existing work record.

Follow the project's test policy and link its authoritative location alongside the validation commands. Reuse existing evidence and add tests where they provide needed protection. Use `neuromancer-test-hygiene` for suite assessments, material redundancy, brittleness, or rot. Test reductions preserve distinct required protection or cite the decision retiring the obligation. Apply existing maintenance authority and gate rules.
