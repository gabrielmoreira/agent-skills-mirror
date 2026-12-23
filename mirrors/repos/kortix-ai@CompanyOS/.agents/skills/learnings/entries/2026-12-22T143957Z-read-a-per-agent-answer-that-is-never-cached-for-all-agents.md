---
recorded: 2026-12-22T14:39:57Z
incident_date: 2026-12-22
---
# Read a per-agent answer that is never cached for all agents at once, and count a read route's statements with every agent shared

**Rule:** A read that asks IAM about every agent of a workspace asks it once for all of them: `agentPrincipalsMay` over `loadServiceAccountActivations`, never `agentPrincipalMay` in a loop. A memo with `shouldCache` that skips one answer (`loadServiceAccountActivation` never caches "not activated") is no cache for that answer: a loop over it pays its statements per agent on every request. A statement-count test of a read route seeds the shape that makes the loop run: every agent with a share, not only many agents.

**Trigger surface:** Calling `agentPrincipalMay`, `loadServiceAccountActivation` or any memo with a `shouldCache` filter inside a loop over agents, grants or rows; changing `config-releases/view.ts` `agentsOwnReads`, `iam/authorize.ts` or `iam/actor.ts`; writing a statement budget test for a read route; a web client that polls the read (Files polls every open folder every 10 s).

**Incident:** 2026-12-22, prod, about 2.5 h after the switch of the 2026-12-22 entry ("Decide every agent of a workspace from one read of the rules"), before its fix reached prod. Two web clients of the same internal workspace polled its Files folders, several hundred lists each within minutes. Every list of the top or of a `/Config` folder asked, for each agent with a share, whether it reads files on its own, and every agent of a workspace in view mode reads as not activated, which is never cached: two statements per shared agent on every list. A list cost up to about 165 statements and 3 to 22 s under load, and for about 3 minutes the pool filled again: dozens of answers were 503. The first fix's budget test seeded many agents but no shares, so this loop never ran in it. Fix: branch `view-read-cost`.

**Enforcement:** `apps/api/src/__tests__/integration-view-shared-agent-reads-statement-budget.test.ts`: a list of the top of Files, of `/Config/skills` and a change-request read spend equal statements with 9 and with 39 agents that each have a share, with every memo on as in prod. Before the fix it counted 49 against 109.
