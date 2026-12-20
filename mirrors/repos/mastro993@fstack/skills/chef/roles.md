# Subagent roles

Read this before starting a subagent: it says when one is worth starting, which model and effort its role runs on, and how to pass them to the harness. Skills ask for an agent by role, such as "start a REVIEW agent"; when no skill names a role, pick the role whose work matches.

## When to start one

A subagent re-reads everything it needs, and its report drops detail on the way back. Start one only for one of these reasons:

- **Independence**: it checks work it didn't write, yours or another agent's, or carries out a plan apart from the reasoning that made it. An agent that shares that reasoning shares its blind spots.
- **Parallel**: independent pieces of work run at the same time.
- **Model**: the role's line in the [roles block](#roles-block) names a model other than yours, or an effort above yours.
- **Room**: long logs, wide searches, or big files whose summary is all you need stay out of your context.

When none holds, do the work in your own session. A retry, or a fix whose builder is gone, keeps the reason its first agent started for.

## Roles

| Role | Work |
| --- | --- |
| MECHANICAL | Mechanical scripted steps (git, worktrees, log rows), and read-only search and digest whose output only the parent reads |
| BUILD | Code changes against a clear spec and a failing test |
| REVIEW | Running the real check and reporting pass, fail, or inconclusive with evidence; vetting measured numbers; review and triage: finding what's wrong, sorting review comments |
| PROSE | Text a person reads: maps, PR text, status reports, rewrites |
| DEEP | Analysis whose mistakes spread downstream (root causes, plans, briefs), and generative work with no single right answer (design options, new rules and skills) |
| PANEL | The seats of a round table: several agents attempt the same task, one per seat, and judge each other's results across model families |

## Roles block

The user maps roles in an AGENTS.md or CLAUDE.md, user-level or project-level, with one line per role, `- ROLE: [provider/]model[:effort]`:

```markdown
<!-- fstack roles -->
## fstack roles
- MECHANICAL: claude-haiku-5-5
- BUILD: claude-sonnet-5-5:medium
- REVIEW: northwind/coder-4:high
- DEEP: claude-opus-5-5:high
- PANEL: claude-opus-5-5:high, northwind/coder-4:high
<!-- /fstack roles -->
```

Find the block by its markers, or by its `## fstack roles` heading where the harness hides HTML comments. A line with no provider takes the harness's own provider; a line with no effort passes no effort. Here PROSE has no line, so it runs on your own model.

PANEL takes a comma-separated list, one seat per entry; with no line, it is three seats on your own model. A seat whose model the harness can't start runs on your own model, as step 4 of [Resolve](#resolve) says, and the other seats keep theirs. A model's **family** is the vendor that made it, read from the model name, or from the provider when the name leaves the maker out, as in `northwind/coder-4`. Haiku, Sonnet, Opus, and Fable are all one family, Claude, whichever provider serves them: through a router that serves many vendors, `relay/claude-haiku-5-5` is Claude and `relay/northwind/coder-4` is northwind.

## Resolve

1. Read the block from your context: the harness loads these files. When both a project-level and a user-level block exist, the project's line wins for each role it names.
2. A role with a line runs on that model, at that effort.
3. A role with no line, or no block at all, runs on your own model: leave the subagent tool's model and effort fields out.
4. When the harness rejects or can't start the model (it isn't offered, its provider isn't signed in, or the subagent tool takes no model), drop that model for the rest of the session, run the role on your own model, and name the role and the model it ran on in the reply.
5. In Claude Code, the `CLAUDE_CODE_EFFORT_LEVEL` environment variable overrides every subagent's effort; leave it as the user set it.

## Passing it to the harness

- Start every agent so it runs while you keep working, and wait on it only when your next step needs its result. Claude Code's Agent tool starts one in the background by default (`run_in_background: false` makes it wait), T3 Code's `delegate_task` defaults to `mode: "async"`, and Codex starts one with `spawn_agent` and waits on it in a separate call.
- Pass the full model ID wherever the tool takes one, such as T3 Code's `delegate_task`, Codex's `spawn_agent` `model`, or an agent definition's `model` field: an alias can resolve to an older model on some providers. A tool that takes only aliases gets the alias the ID names, `claude-sonnet-5-5` → `sonnet`. Claude Code's Agent tool takes only an alias for `model`, and the level for `effort`.
- A model from another provider goes through the harness's cross-provider tool when it has one, such as T3 Code's `delegate_task`, with the provider, the model, and the provider's effort option, whose name varies by provider (for example `reasoningEffort`).

## Escalate

When a subagent falls short, retry one step at a time: first a fresh agent with a sharper brief, then one effort level above the role's effort, or above yours when its line sets none (effort tops out at `xhigh`), then a DEEP agent. When a DEEP agent falls short at its last step, stop and report what fell short. Start every agent at its role's resolved model and effort, however hard the task looks; harder work is reached by escalating.

A fix round after a review goes back to the agent that built the work while the harness can still reach it, such as through Claude Code's `SendMessage` to the agent's ID: that agent holds the context the fix needs. A retry after a failed attempt, and a fix whose builder can no longer be reached, go to a fresh agent with the original brief, every later instruction, and the previous agent's report and branch. Send a retry to the old agent instead only when that agent holds state that is costly to move, such as uncommitted changes or a running process.

## Advisor

A long BUILD or MECHANICAL run whose model differs from DEEP's resolved model has its executor consult an advisor, a DEEP agent, at three moments: before choosing an approach, when stuck, and before declaring done. A run is long when its task is long or vague, such as one expected to take several commits. The lead's brief names the advisor and the three moments. The executor consults through the first of these it can use:

1. The harness's own advisor tool, when the user has turned one on. Claude Code's advisor is turned on with `/advisor` or the `advisorModel` setting; subagents inherit it, and the brief can ask for a consultation.
2. A DEEP subagent, given its question and pointers to the files it concerns. Claude Code lets subagents start subagents.

When neither works, the run goes on without an advisor and escalates as [Escalate](#escalate) says. With no block, BUILD and DEEP both resolve to your own model, so no run takes an advisor.
