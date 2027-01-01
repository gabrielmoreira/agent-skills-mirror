# Architecture decision record

```markdown
# Decision: <short title>

**Status:** proposed | accepted | replaced by <title>
**Context:** <what forces the choice, with sources>
**Decision needed by:** <point in the plan, not a vague "soon">

## Options
| | Option A | Option B | Option C |
|-|----------|----------|----------|
| How it works | | | |
| Cost to build | | | |
| Cost to run | | | |
| Cost to reverse | | | |
| Risk | | | |
| Lock-in | | | |
| Build, buy or open source | | | |
| Licence and its duties | | | |
| Exit door | | | |
| Cost to run at 10x | | | |

## Recommendation
<option> because <two or three reasons>. The exit if it goes wrong: <how we would leave>.

## Consequences
- Becomes easier: <list>
- Becomes harder: <list>
- Follow-up work: <list>
```

## How to choose

- When two options are close, pick the one that is cheaper to reverse.
- Prefer open standards and one adapter module per vendor, so a vendor can be swapped.
- Count the cost to run and the cost to reverse, not only the cost to build.
- Name what would make you change your mind. Write it in the record.
- For build, buy or open source: read the licence before the code. Note any duty it puts on you (sharing changes,
  notices, network use clauses). Name the exit door for each option.
- Price the 10x case. A cheap option at today's load can be the dear one after growth.
- A decision that changes prices, legal terms or where personal data lives goes to the owner.
