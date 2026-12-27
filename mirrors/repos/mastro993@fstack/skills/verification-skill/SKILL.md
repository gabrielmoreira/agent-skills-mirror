---
name: verification-skill
description: Create or maintain a project skill that launches your app, drives it the way a user does, and proves changes work.
disable-model-invocation: true
compatibility: Needs git and a way to drive the app's surface (browser automation for web and desktop UIs, a PTY or tmux for terminal apps, an HTTP client for services). Follows the writing-for-agents skill from the same plugin when writing the verification skill. Uses read-only reader subagents when the harness has them, else reads features one at a time.
---

# Verification skill

**Goal:** a project skill at `.agents/skills/verify-<app>/` that launches the app, drives it the way a user does, and proves behavior with evidence.

1. Find the existing one: `.agents/skills/verify-*/`, or any project skill with launch and drive sections and a feature map. With several, ask which.
2. With none, follow [references/create.md](references/create.md). With one, follow [references/maintain.md](references/maintain.md).

Write it with [**writing-for-agents**](../writing-for-agents/SKILL.md).

## Fake world

Each run builds it and tears it down:

- synthetic data from the repo's seeds or a helper the skill ships, with fictional names, `*.example` addresses, and providers' published test cards;
- a fresh database, data folder, and cache;
- a sandbox, fake, or stub for each outside service, with test credentials;
- a fresh browser profile, or a temporary home.

Never read, write, or sign in to production, real data, or the user's accounts. A feature that needs them is unreachable: report it and ask for a sandbox.

## Anatomy

Frontmatter: `name: verify-<app>`, and a `description` with the app, its surface, and when to use it. Then these sections, with the repo's real commands, ports, handles, and paths:

- **Fake world**: how a run builds it, and the exact settings that point the app at it.
- **Launch**: the command, from empty storage to seeded, and the sign it is usable. Say when two instances can't run side by side; then drive only one the run started.
- **Doctor**: one read-only check that the process is up, the build is the expected one, the port is this run's, sign-in works, and every store and service points at the fake world.
- **Drive**: stable handles (accessible names, data attributes, prompts, routes), never coordinates.
- **Evidence**: where it goes, and what counts: the real user path, the action and its result, side effects, mocks only at a boundary production already has, and what a dry run really skips.
- **Cleanup**: stop what the run started by recorded process ID, never by name, and keep the evidence.
- **Helpers**: every script shipped, executable, with how to call it.

The feature map (`features/`) gives each feature its journey: the steps that drive it and the end state that proves it.

## Driving rules

1. **Fake world only.** When a setting would reach anything real, stop and fix it first.
2. **Doctor first**: before the first drive, on each fresh session, and after a failed or surprising one.
3. **Evidence survives.** Check it is still there after cleanup.
4. **No residue.** Clean up each drive, failed ones too.

**Reply:** what the followed file asks for.
