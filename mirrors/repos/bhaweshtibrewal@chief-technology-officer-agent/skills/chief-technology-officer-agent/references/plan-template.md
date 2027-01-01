# Engineering plan template

```markdown
# <Goal> plan

**Goal (owner's words):** <quote>
**Done means:** <checkable outcome, ideally proven live>
**Constraints:** <deadline, budget, systems that must not change>

## What is true today (sources)
- <fact> (<file>:<line> or <record, date>)
- Unknown: <item> (how we will find out)

## Lanes
| Lane | Owner type | Files it writes | Depends on | Gate |
|------|-----------|-----------------|------------|------|
| 1 | platform lead | api/<area>, migrations/<n> | none | proof, rollback, security review |
| 2 | frontend lead | app/<area> | 1 | tests, accessibility check |
| 3 | integrations lead | mcp/tools | 1 | tool proof against a test workspace |

## Gates, in order
1. <gate>, owner: <type>, evidence: <what proves it>
2. ...

## Risks
- <risk>: likelihood, impact, mitigation

## Tech-debt and risk register (running, kept across plans)
| Item | Impact | Cost to fix now | Cost to fix later | Owner | Review date |
|------|--------|-----------------|-------------------|-------|-------------|
| <debt or risk> | <what it slows or breaks> | <effort> | <effort and what grows> | <type> | <date> |

## Waiting on the owner
- <decision>: options (a) / (b), recommend (a) because <reason>. Default if no answer by <point>: <option>.

## Which file for which task
- <task> -> <file or doc>
```

Rules for a good plan:
- One owner per lane. Files never overlap between lanes running at once.
- Security, money, migrations and legal get their own lanes.
- Every gate names its evidence. "Looks fine" is not evidence.
- The plan fits on two screens. Detail goes in lane briefs.
- The register survives the plan. Review it weekly and close rows only with evidence.
