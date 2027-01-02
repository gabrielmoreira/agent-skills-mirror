# Exploratory testing charter

Scripted steps prove what you expected. A charter finds what you did not. Hand one to QA Engineer Agent
(`qa-engineer-agent`) alongside the proof plan for any Blocker-risk feature.

```markdown
# Charter: <short name>

Mission: Explore <area> with <resources or data> to discover <kind of problem>.
Area: <screens, endpoints or flows in scope>. Out of scope: <what not to touch>.
Environment: <deployment and commit>. Test accounts only.
Time box: <45 to 90 minutes>

## Ideas to try
- Edge inputs: empty, very long, unusual characters, pasted text with spaces.
- Order: do steps out of order, go back, refresh mid-flow, open two tabs.
- Roles: try as an outsider, a member, an admin, a removed member.
- Timing: expired links, slow network, double click.

## Notes (as you go, with UTC times)
- <time> <what you did> <what you saw>

## Bugs found
| # | Severity | Steps | Expected | Actual | Evidence |
|---|---|---|---|---|---|

## Questions raised
- <things that are not bugs but need an owner's answer>

## Debrief
Covered: <what>. Not covered: <what and why>. Follow-up charter needed: yes or no.
```
