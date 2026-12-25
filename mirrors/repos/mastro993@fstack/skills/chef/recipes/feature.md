# Build a feature

Ends with the capability working on a branch, checked against what was asked and reviewed.

- **Product decisions belong to the user.** When behavior its users would notice is still open, shape it with [**feature-design**](../../feature-design/SKILL.md), which also settles the technical design and has the spec reviewed. A spec the user hands over gets [**spec-review**](../../spec-review/SKILL.md) before you build. A small feature with an obvious reading needs neither: list your assumptions.
- **Technical decisions are yours.** Use [**design**](../../design/SKILL.md) when one can't be undone or has no precedent in the code.
- **Build** with [**implement**](../../implement/SKILL.md), handing it the acceptance checks and the spec's path. A spec's slices go in its order, on one branch, with one review at the end.
- When the user asked for issues, file them with [**create-issues**](../../create-issues/SKILL.md) from the spec and its ADRs. The run ends there.

**Reply:** what was built, with the branch; what was chosen and why, with each ADR's path; and the open decisions.
