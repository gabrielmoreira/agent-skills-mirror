---
name: neuromancer-evaluate-patterns
description: Use to discuss, compare, or choose architecture styles, design patterns, or programming paradigms for a greenfield project or an unresolved design decision.
---
# neuromancer-evaluate-patterns

Read [the doctrine](references/doctrine.md) before acting. Use [the comparison guide](references/pattern-trade-offs.md) to structure the discussion. A fresh project can evaluate options before it has an approved architecture contract.

1. Establish the decision scope and the drivers that could change the outcome. Use available requirements and constraints on domain boundaries, quality attributes, team ownership, deployment, and operations. Ask about missing trade-offs that materially affect the alternatives. For an existing scope, use the applicable approved decisions and observed constraints. Use `neuromancer-recognize-patterns` when the existing structure is unclear.
2. Compare viable alternatives against the same representative scenarios and priorities. Include a simpler approach when it would meet the need. Consider which choices can coexist at different scopes, such as release topology and module design. State benefits, costs, failure modes, assumptions, and the effort to reverse the decision. Offer focused verification or a spike when evidence could change the choice.
3. Present the alternatives and a recommendation when the evidence supports one. Give the decision authority room to revise priorities, select an option, or defer. In a discussion-only request, provide the options and open questions in the conversation. For an authorized record, reuse the existing architecture decision format and mark the decision proposed until the applicable approval is recorded.
4. When the request includes design or an authorized draft, hand `neuromancer-design` the selected or proposed approach, scope, rationale, consequences, and revisit triggers. Include candidate invariants with observable boundaries, examples of supported and prohibited behavior, and a verification method. Use `neuromancer-adopt` to index approved decisions in the contract and route approved invariants to `neuromancer-enforce`.
