---
name: verify
description: Check on the real running app that a change or claim works, and return a verdict backed by evidence.
disable-model-invocation: true
compatibility: Needs git and a way to drive the app's surface (browser automation for web and desktop UIs, a PTY or tmux for terminal apps, an HTTP client for services). Starts a fresh checker subagent when the harness has one.
---

# Verify

**Goal:** a verdict on a change or claim (verified, not verified, or inconclusive) from the running app, given by someone who didn't write it.

The app runs only in a **fake world** made for the run and removed after: synthetic data, a fresh database and data folder, stand-ins for outside services, a clean browser profile or home. Never touch production, real data, or the user's accounts and config, even to read.

1. Pin the change to its base and head SHAs, or quote the claim. Write each criterion as an action on the surface the user touches and the result they would see. Mark the ones you derived yourself as assumptions.
2. Find the project's verification skill (`.agents/skills/verify-*/`, or a project skill with launch and drive sections) and take the journeys its feature map has for the criteria. Without one, plan the fake world and use the project's CLI, an HTTP client, or a browser. Keep the evidence outside tracked files.
3. When you wrote the change, start a fresh REVIEW agent for steps 4 to 6 of `<skill-dir>/SKILL.md`. Give it paths, SHAs, criteria, journeys or drivers, and the evidence folder, never your reasoning. It returns a verdict per criterion with evidence paths and an output excerpt, the rerun command, and the gaps. Without subagents, do them yourself and say the verdict isn't independent.
4. Build the head, in its own worktree when the tree holds other work. Launch it, and show with a read-only check that every setting points into the fake world. Drive each criterion, capturing the action, the result, and side effects. Change no code. A passing test, green CI, or a commit message proves nothing here. A verification skill that no longer matches the app is **stale**: drive around it, and report it.
5. Script the check in the evidence folder: one command that builds the fake world, drives and asserts every criterion, cleans up, and fails when one does. Run it from a clean start.
6. Show that each passing check can fail: right build, right surface, data that hits the case, and a failure at the base when that is cheap. One that can't fail, or needs a real account or production, is inconclusive.

The change is not verified if any criterion is; else inconclusive if any is.

**Reply:** the verdict first, then each criterion with its evidence, the rerun command, whether the verdict is independent, what "done" you assumed, what wasn't checked and why, and the next step. Without a verification skill, offer to create one.
