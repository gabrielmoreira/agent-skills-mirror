# Subagent roles

Read this before starting a subagent: it says when one is worth starting, the model and effort to start it with, and how to start it. When no skill names a role, pick the role whose work matches the subagent's.

## When to start one

A subagent re-reads everything it needs, and its report drops detail on the way back. Start one only for one of these reasons:

- **Independence**: it checks work it didn't write, yours or another agent's, or carries out a plan apart from the reasoning that made it. An agent that shares that reasoning shares its blind spots.
- **Parallel**: independent pieces of work run at the same time.
- **Model**: the role resolves, as [Resolve](#resolve) says, to a model other than the one you run on, or to an effort above yours.
- **Room**: long logs, wide searches, or big files whose summary is all you need stay out of your context.

When none holds, do the work in your own session. A retry, or a fix whose builder is gone, keeps the reason its first agent started for.

## Roles

The role key is the JSON key in the map file. The tier says what kind of model fits, on any provider; the defaults are Claude models, at defaults version 1. A model's family is its vendor: Haiku, Sonnet, Opus, and Fable are all one family, Claude.

| Role | Work | Tier | Default | Step up |
| --- | --- | --- | --- | --- |
| `chore` | Mechanical scripted steps: git, worktrees, log rows, merges after a verdict | Small, fast | `claude-haiku-5-5` medium | `claude-sonnet-5-5` medium after a step fails twice |
| `scout` | Read-only search and digest whose output only the parent reads | Small, fast | `claude-haiku-5-5` medium | `prose` instead when a person reads the result |
| `build` | Code changes against a clear spec and a failing test | Mid-tier coding model | `claude-sonnet-5-5` medium; high for a long or vague task | A `deep` [advisor](#advisor), then `claude-opus-5-5` high |
| `check` | Run the real check and report pass, fail, or inconclusive with evidence; vet measured numbers | Mid-tier | `claude-sonnet-5-5` high | `claude-opus-5-5` high for a number that decides a release |
| `judge` | Review and triage: find what's wrong, sort review comments | Mid-tier, from a different model family than the author's where one is reachable | `claude-sonnet-5-5` high | `claude-opus-5-5` high for security, concurrency, or stored data |
| `prose` | Text a person reads: maps, PR text, status reports, rewrites | Mid-tier | `claude-sonnet-5-5` medium | High for a long document or report |
| `deep` | Analysis whose mistakes spread downstream: root causes, plans, briefs | Top-tier | `claude-opus-5-5` high; xhigh for a hunt likely to run past 30 minutes | `claude-fable-5-2` high when xhigh still falls short |
| `create` | Generative work with no single right answer: design options, new rules and skills | Top-tier | `claude-opus-5-5` high | `claude-fable-5-2` high for a design that can't be undone |

A call site that says "stepped up" for a case, or a task that meets the Step up column's condition, takes the Step up column.

## Resolve

1. Read `~/.fstack/map.json`. A role listed under `roles` there wins over the table, and a field the entry leaves out comes from the table's default. A missing file or role takes the table's default. A file that doesn't parse is ignored: use the table, and say so in the reply. A map whose `version` is missing or below the table's defaults version still applies; say once in the reply that the defaults changed since setup-chef last ran.
2. A role mapped to `"model": "inherit"` runs on your own model, at the entry's effort or else the role's default effort.
3. For a role the map sets, the Step up column's model is replaced by one effort level up on the mapped model; the column's condition still decides when to step up. A mapped `build` still takes the advisor first, then the level up. A mapped `judge` stepped up for security work stays on its own model, one level higher.
4. When the harness rejects or can't start the resolved model (it isn't offered, its provider isn't signed in or is turned off, or the subagent tool takes no model), pass that model no more this session. Take the closest model of the same family the harness offers, else your own model, and name the role and the model it ran on in the reply.
5. Set effort explicitly wherever the tool takes it, since each model has its own default. Effort tops out at `xhigh`. In Claude Code, the `CLAUDE_CODE_EFFORT_LEVEL` environment variable overrides every subagent's effort. The user keeps it unset, and setup-chef tells them where it is set; leave the user's settings as they are.

## Passing it to the harness

- Start every agent so it runs while you keep working, and wait on it only when your next step needs its result. Claude Code's Agent tool starts one in the background by default (`run_in_background: false` makes it wait), T3 Code's `delegate_task` defaults to `mode: "async"`, and Codex starts one with `spawn_agent` and waits on it in a separate call.
- Pass the full model ID wherever the tool takes one, such as T3 Code's `delegate_task`, Codex's `spawn_agent` `model`, or an agent definition's `model` field: an alias can resolve to an older model on some providers. A tool that takes only aliases gets the alias the ID names, `claude-sonnet-5-5` → `sonnet`. Claude Code's Agent tool takes only an alias for `model`, and the level for `effort`.
- A model from another provider goes through the harness's cross-provider tool when it has one, such as T3 Code's `delegate_task`, with the provider, the model, and the provider's effort option, whose name varies by provider (for example `reasoningEffort`).

## Escalate

When a subagent falls short, retry one step at a time: first a fresh agent with a sharper brief, then one effort level up, then the role's step up. A step past `xhigh` goes to the role's step up instead; with no step up left, stop and report what fell short. Start every role at its resolved model and effort, however hard the task looks; the top tier is reached by escalating.

A fix round after a review goes back to the agent that built the work while the harness can still reach it, such as through Claude Code's `SendMessage` to the agent's ID: that agent holds the context the fix needs. A retry after a failed attempt, and a fix whose builder can no longer be reached, go to a fresh agent with the original brief, every later instruction, and the previous agent's report and branch. Send a retry to the old agent instead only when that agent holds state that is costly to move, such as uncommitted changes or a running process.

## Advisor

A long `build` or `chore` run on a cheaper model than the `deep` role's has its executor consult an advisor, on the `deep` role's model and effort, at three moments: before choosing an approach, when stuck, and before declaring done. A run is long when its task is long or vague, such as one expected to take several commits. The lead's brief names the advisor and the three moments. The executor consults through the first of these it can use:

1. The harness's own advisor tool, when the user has turned one on. Claude Code's advisor is turned on with `/advisor` or the `advisorModel` setting; subagents inherit it, and the brief can ask for a consultation.
2. An advisor subagent started as the `deep` role, given its question and pointers to the files it concerns. Claude Code lets subagents start subagents.

When the harness offers neither, the run goes on without an advisor, and a run that falls short escalates as [Escalate](#escalate) says.

## Map file

`~/.fstack/map.json`, written by the setup-chef skill. `version` is the defaults version the file was written against. Each role takes a `model` (a model ID, or `inherit` for the caller's own model), an `effort` up to `xhigh`, and an optional `provider`; with `provider` left out, the model comes from the harness's own provider. This one sends reviews to another provider's model and keeps routine steps on the caller's model:

```json
{
  "version": 1,
  "roles": {
    "build": { "model": "claude-sonnet-5-5", "effort": "medium" },
    "judge": { "model": "northwind-coder-4", "effort": "high", "provider": "northwind" },
    "chore": { "model": "inherit" }
  }
}
```

When a default in the Roles table changes, raise the defaults version named under Roles.
