---
name: perf-hunter
description: Hunt a whole codebase for big wins in app speed, CI time, or running costs, and get each one as a measured pull request, ranked by win and risk.
disable-model-invocation: true
compatibility: Needs git, the gh CLI (authenticated), and subagents or a way to start another session. Uses the workspace, implement, measure, and pr-open skills from the same plugin.
metadata:
  credits: "Adapted from https://x.com/theo/status/2136193758953976207"
---

# Perf hunter

**Goal:** as many high-win, low-risk pull requests as the codebase holds for the target, each with its numbers before and after.

fstack skills live at `../<name>/SKILL.md` from this file.

1. Take the **target** the user names: the app's speed (the default), CI, or costs. For CI or costs, read [references/targets.md](references/targets.md) and put its text in the kickoff.
2. Start the **hunter**: a new session or subagent on the strongest model available, able to start its own subagents. Send it the kickoff below, with the absolute paths filled in and any scope or limit the user gave added. When the app has no agent that can start others, follow the kickoff yourself, and take each follow-up as your next instruction.
3. Check on it every 1 to 2 hours with the app's timer, and whenever it stops. While it makes progress, leave it alone.
4. When it has stalled or says it is done, send the follow-up, without its first sentence when there is no pull request yet.
5. Stop at the user's limit, or when two follow-ups in a row bring neither a new pull request nor a lower risk. Stop the hunter and its agents, and remove this run's own worktrees, as step 3 of [workspace's cleanup](../workspace/references/cleanup.md) says, keeping the branches.

## Kickoff

```text
My friend looked at this app and said there's a 10x+ performance win hiding in the runtime. Find it.

Use lots of subagents to hunt everywhere it could be: startup, rendering, network, database, memory, background work. Measure what happens today before you propose anything, following <measure SKILL.md>. No number, no theory. An agent that runs the app does it in its own worktree (<workspace SKILL.md>), never in the user's checkout. Search in parallel, but take timings one at a time on each machine.

When you're confident in one, have a fresh agent try to prove it wrong. If it survives, give it its own agent and worktree to build the fix (<implement SKILL.md>) and measure before and after. Test the bad conditions too: huge accounts, slow networks, old devices, a dropped connection. Run all of it on local or test environments, never on production.

File PRs for the wins you find, one per win, following <pr-open SKILL.md>: ready for review when measure says faster and the checks pass, a draft until then. After a later change to the code, measure again and update the numbers. Put "10WH (10x Win Hunt)" at the top of each description, above any template. Never merge.

When the PRs are made, keep a running rank of them by size of win and level of risk (high, medium and low for each), and end every report with it.
```

## Follow-up

```text
These are all impressive wins. My friend said you haven't found the one they saw. Keep hunting. If any PRs aren't already at "low risk", tell the agent that owns them to fix the risks where possible. I want as many low risk, high win PRs as possible.
```

**Reply:** the ranking as a table, best first: pull request, number before and after, win, risk, and what keeps the risk above low. Then whether any win really reached 10x, the areas hunted with nothing found, and why the hunt stopped.
