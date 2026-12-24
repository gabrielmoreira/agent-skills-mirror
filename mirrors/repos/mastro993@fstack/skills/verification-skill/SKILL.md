---
name: verification-skill
description: Create or maintain a project skill that launches your app, drives it the way a user does, and proves changes work.
disable-model-invocation: true
compatibility: Needs git and a way to drive the app's surface (browser automation for web and desktop UIs, a PTY or tmux for terminal apps, an HTTP client for services). Follows the writing-for-agents skill from the same plugin when writing the verification skill. Uses read-only reader subagents when the harness has them, else reads features one at a time.
---

# Verification skill

A **verification skill** is a project skill at `.agents/skills/verify-<app>/` that launches the user's app, drives it the way a user does, and proves behavior with **evidence**. Its **feature map** (`features/`) lists the app's user-facing features, each with a **journey**: the exact steps that drive the feature and the observable end state that proves it works. This skill creates the verification skill, or maintains the one that exists.

An agent will read the verification skill cold, mid-task, never having seen the app. Follow the writing-for-agents skill (`../writing-for-agents/SKILL.md` from this file) whenever you write or edit it or its feature map.

## Fake world

The verification skill runs the app only in a **fake world** that each run builds for itself and tears down:

- **Synthetic data**: users, records, and files the run creates, through the repo's own seeds, fixtures, or factories where it has them, else through a seed helper the skill ships. Fictional names, `*.example` emails and hosts, and the test card numbers and IDs that payment and identity providers publish for testing.
- **Disposable storage**: a fresh database, data folder, and cache per run, never the user's local development data.
- **Stand-ins** for outside services (payments, email, SMS, third-party APIs): the provider's sandbox or test mode, a local fake, or a stub at the service boundary, with test credentials only.
- **A clean identity**: a fresh browser profile, and a temporary home or config folder for CLIs, so the user's signed-in sessions, tokens, and settings stay out of reach.

Production, real users' data, and the user's own accounts and files stay outside the fake world: the skill never reads, writes, or signs in to them, even to check something quickly. When a feature can only run against one of them, the feature is unreachable in the fake world: report the prerequisite and ask the user for a sandbox.

## Anatomy

The verification skill's `SKILL.md` opens with frontmatter, `name: verify-<app>` and a `description` naming the app, its surface, and when to reach for it, so the skill registers. Then come these sections, each grounded in the real repo: its commands, ports, handles, and paths, with nothing left to fill in.

- **Fake world**: how a run builds its synthetic data, storage, stand-ins, and identity, and the exact settings (environment variables, config files, flags) that point the app at them in place of real ones.
- **Launch**: the exact command that starts the app in the fake world, from empty storage through migrations and synthetic seed data, and the sign that it is ready. Ready means usable, beyond a process answering: a database health check can pass while its init scripts still run. A short-lived CLI or TUI has nothing to keep alive: build once, then start each drive in its own isolated PTY or tmux session. When two instances can't run side by side (one port, data folder, or profile), Launch says so, and the skill drives only an instance its own run started.
- **Doctor**: one read-only check answering "is this instance worth driving?": process up, the expected build, the port owned by this run, sign-in valid, and every data store and outside service pointed at the fake world.
- **Drive**: the harness recipe with this repo's own stable handles (accessible names, data attributes, prompt strings, routes) in place of coordinates and tab order.
- **Evidence**: what to capture, the folder it goes to, and the proof standards:
  - Drive the real user path; internal setters and test-only endpoints prove nothing.
  - Capture the action and the resulting state, beyond the final screen.
  - Check side effects (files written, rows inserted, messages sent) alongside what's visible.
  - Mock only where a production boundary already isolates the outside system.
  - When the safe path is a dry run or test mode, observe what it actually skips (files, network, git refs); its name promises nothing, and some still reach the network or open a browser.
- **Cleanup**: stop what the run started, by the process IDs and sessions it recorded, never by process name. Instances, the fake world, and scratch state go; evidence stays in its folder.
- **Helpers**: every script the skill ships is executable, and the body shows how to call it.

## Driving rules

Whenever you drive the app, in the proof run of a new skill or the live pass of maintenance, drive it through the verification skill's own sections, letting its Launch decide between one long-lived instance and a fresh session per drive. Hold four rules whatever fails:

1. **Fake world only.** Drive an instance only after Doctor has shown it points at the fake world. When a setting would reach production, real data, or the user's own accounts, stop the drive and fix the setting first.
2. **Doctor first.** Run Doctor before the first drive, on each fresh session, and after any failed or surprising drive. Where Doctor can't see the fault (a stuck UI on a healthy process), reset to a known state or relaunch.
3. **Evidence survives.** After every cleanup, check that the evidence is still at its named location.
4. **No residue.** Clean up what a drive started once it stops being useful, after a failed attempt too, whether its session is stuck, exited, or shared; on a shared instance, clean the residue and keep the instance.

## Steps

0. **Locate** the verification skill: `.agents/skills/verify-*/`, or any project skill with launch and drive sections and a feature map. With several, ask the user which one. Done when you hold exactly one target, or know there is none.

1. **Create or maintain.**
   - No verification skill: create one by following [`references/create.md`](references/create.md).
   - One: maintain it by following [`references/maintain.md`](references/maintain.md).

   Done when that file's last step is done.
