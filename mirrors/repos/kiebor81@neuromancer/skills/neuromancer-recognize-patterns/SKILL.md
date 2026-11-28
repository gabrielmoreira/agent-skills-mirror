---
name: neuromancer-recognize-patterns
description: Use to identify architecture styles, design patterns, or programming paradigms in existing code, compare actual practice with approved intent, or recover evidence for an architecture contract.
---
# neuromancer-recognize-patterns

Read [the doctrine](references/doctrine.md) before acting. Use [the evidence guide](references/pattern-evidence.md) to test candidate patterns against the code and runtime structure.

1. Establish scope and read the applicable contract, architecture decision records, and local rules where available. Note any approval and revision references. On first adoption, proceed from repository evidence and record any gaps in approved intent. Identify the build and deployment units, component interfaces, state owners, and entry points needed to check the scope.
2. Trace representative paths through the relevant imports, runtime wiring, state reads and writes, and tests. Check where the proposed pattern fits and where the evidence conflicts with it. Assess deployment, module organization, interaction, data, and local design separately where they matter. Report mixed usage at the component or workflow level. Treat folder names, framework conventions, and installed dependencies as clues to investigate.
3. Record the scope, observed practices, evidence locations or commands, and gaps in coverage. Use a pattern name when it explains the observed structure. Describe the structure directly when the fit is partial or uncertain. Link the governing decision and applicable invariant IDs. A divergence counts as drift when an approved rule governs the affected scope. Otherwise record the observation and any candidate rule as proposed.
4. For an authorized documentation update, add the scoped evidence and decision links to the existing architecture contract or approved equivalent. Preserve approval status and ownership. When establishing the first contract, return the baseline findings to Adopt. For a report-only request, give the findings and links in the report.

## Handoff

Use `neuromancer-adopt` to record exact legacy violations and remediation. Send approved invariants that need stronger checks to `neuromancer-enforce`. Use `neuromancer-evaluate-patterns` when a material choice remains open, and `neuromancer-exception` for a requested deviation. Include the supported path, scope, and evidence needed by design, implementation, and review.
