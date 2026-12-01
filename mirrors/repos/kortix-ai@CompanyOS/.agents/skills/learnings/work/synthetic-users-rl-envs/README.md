---
title: Generated RL environments and synthetic users for My Kortix
status: parked, intent only (Marko, 2026-11-29). Not built.
owner: Marko (decisions)
updated: 2026-11-29
---

# Generated RL environments and synthetic users

**The intent (Marko, 2026-11-29):** "could we rebuild what QualiLoop does? … What if there is a way to
auto generate RL ENVS & SYNTHETIC USERS? … To test & auto loop & improve on all variations?"

## What exists today

| Piece | Agent Evals (ours, `evals/my-kortix`) | QualiLoop (vendor) |
|---|---|---|
| Environment | A fresh workspace per trial, a `setup.sh` per step | One shared test project, reset between batches |
| User | Scripted steps (`instruction.md`), 1–3 turns | A simulated person with a persona, up to N turns, who reacts to the reply |
| Reward | State checks through the CLI (`kx.py`), plus judged criteria; oracle must pass, nop must fail | One judge on the transcript text only; problems sorted into categories |
| Coverage | 28 hand-written tasks | 224 tests in 4 suites; a capability map (18% covered, 24 of 133 items, 2026-11-29) |
| Speed and cost | 168 trials ≈ 2.5 h | 224 runs ≈ 5 h at about 4 conversations at a time |

Measured on dev, 2026-11-29: Agent Evals 160 of 168 on DeepSeek, GLM and Kimi; QualiLoop My Kortix e2e
98 major problems in 105 runs. Each QualiLoop finding that led to a fix was verified by hand against the
workspace state. Example: "pasted the private save link" came from our test endpoint dropping a card
(#13291), not from the model.

## What generation would add

1. **A simulated-user step in a Harbor task.** The step's user is a model with a persona and a goal.
   It talks to My Kortix until done or out of turns; the step's grader still checks the real workspace
   state. This joins QualiLoop's strength (real conversation) to ours (ground truth).
2. **A task generator.** It takes a capability, a QualiLoop problem category, or a failed trial, and
   writes the task: setup, persona, goal, state checks, judged criteria. It also writes oracle and nop
   solutions.
3. **Self-validation.** A generated task is kept only when the oracle passes and the nop fails on dev.
   That gate exists today and catches broken graders (e.g. proof 3aa896b5, 40e7836b).
4. **Variation.** Persona, language, wording, workspace state and model, sampled per trial.
5. **The loop.** Failures cluster, a change is proposed (prompt, tool, product), and it ships only when
   the eval set improves and nothing regresses. Overlaps `work/continual-learning/`.

## The missing world (Marko, 2026-11-29: "I feel like the full ENVS & emulation is missing")

Today both systems test configuration, not a company running:

- No connected app is real in any test. `drafts-only-agent` installs the Gmail profile and never signs in; every app task ends at the sign-in boundary. QualiLoop's simulated user cannot open a browser, so it ends there too.
- No other people: no customer replies, no colleague answers, no invite is accepted.
- No time: "every Monday" is tested once with `run_now`.
- The only stand-in is a loopback MCP server in `apps/api/src/projects/trigger-events/mcp-poll.integration.test.ts`.

A full environment would add:

1. **Emulated apps** as stateful MCP servers with the real apps' tool names and schemas, connected as ordinary MCP connectors (a header key, no OAuth).
2. **A seeded world** per trial, generated from a company spec: inbox, CRM, customers, invoices, Slack history.
3. **Emulated people** (customers, colleagues) driven by the simulated-user model; their replies fire the agent's connector triggers.
4. **A virtual clock** that fires a schedule at "next Monday 08:00". This needs a product hook: schedules run on real time today.
5. **World graders** that read the emulators' state: who got which email, what is still a draft, what reached which channel.

The block inside it is emulator fidelity: an agent tuned on a fake Gmail learns the fake. Generate each emulator's tool surface from the real catalog schemas (Composio, Pipedream), and keep a small real-app smoke run to catch drift.

## Risks to settle first

- **Reward hacking and Goodhart:** a prompt tuned to generated graders can pass them without helping a
  person. Keep a held-out set, and keep QualiLoop or human review as an outside check.
- **Judge bias:** the same model family as judge and as agent inflates scores. Today the judge model is
  pinned (`KORTIX_EVAL_JUDGE_MODEL`).
- **Unrealistic users:** synthetic personas drift to polite and cooperative. Today's QualiLoop users
  already say "I can't open a browser from this chat", which no real user says.
- **Grader bugs at scale:** about a third of the eval failures read on 2026-11-28 and 2026-11-29 were
  grader-caused. Generated graders need the oracle/nop gate and sampled human reads.
- **Cost:** every trial is a fresh workspace and a sandbox on Platinum.

## Decisions open

1. Build it alongside QualiLoop, or replace QualiLoop?
2. Scope of "RL": eval and prompt/tool improvement only, or training data for model fine-tuning too?
3. Budget per night for generated runs.
