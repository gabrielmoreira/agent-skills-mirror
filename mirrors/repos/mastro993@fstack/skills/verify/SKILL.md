---
name: verify
description: 'Use when the user asks to verify, prove, or check that a change, fix, or claim works on the real app, such as "verify this works", "prove the fix", or "check the change on the real app"; when they doubt a change claimed done, such as "does this actually work?"; or when another skill hands off a change to verify before calling it done.'
compatibility: Needs git and a way to drive the app's surface (browser automation for web and desktop UIs, a PTY or tmux for terminal apps, an HTTP client for services). Starts a fresh checker subagent when the harness has one.
---

# Verify

Check a change or a claim on the running app and return a **verdict**: verified, not verified, or inconclusive. Every verdict rests on **evidence** a reader can open: the commands run, their output, screenshots, stored values. The check runs on the **surface** the user touches (a UI, a CLI, an API), and the **checker** who runs it is someone other than the change's author.

## Fake world

The app runs only in a **fake world** the run builds for itself and tears down:

- **Synthetic data**: fictional names, `*.example` emails and hosts, and the test cards and IDs providers publish for testing.
- **Disposable storage**: a fresh database, data folder, and cache.
- **Stand-ins** for outside services: a sandbox or test mode, a local fake, or a stub at the service boundary, with test credentials only.
- **A clean identity**: a fresh browser profile, a temporary home or config folder.

Production, real users' data, the user's live config, and the user's own accounts stay untouched, even to read. Before the first drive, show the fake world is in effect with a **Doctor** check: a read-only check that prints each resolved setting (database, data folder, service endpoints, home or profile) and shows it points into the fake world. A criterion reachable only through production, real data, live config, or a real account is inconclusive; name its prerequisite (a sandbox for that service, a test account) in the reply.

## Steps

1. **Frame** the check. Pin a change to its base and head SHAs (for a PR, its merge base and head), or quote the claim exactly. Write "done" as **criteria**, each an action on the surface and the result a user would see: run `<app> export --since 2026-01-01`, and the file lists only 2026 rows. When the user gave no "done", derive it from the request, commits, PR, or issue, and mark those criteria as assumptions. Done when the change or claim is pinned and every criterion names one action and one observable result on the surface.

2. **Locate** the **verification skill**: a project skill that launches the app in a fake world, runs Doctor, drives the app, captures evidence, and cleans up, with a feature map of journeys in `features/`. Look in `.agents/skills/verify-*/`, then for any project skill with launch and drive sections and a feature map; with several, ask the user which one. Then choose how to drive each criterion:
   - **With one**: map the changed paths, commands, and routes to its feature files and take their journeys. For behavior the map doesn't cover yet (a new command, a new route), compose a journey from the skill's own Drive conventions and note the gap.
   - **Without one**: use what the project offers for its surface (its CLI, an HTTP client, browser automation), with its tests as supporting evidence, and plan this run's fake world and the settings that point the app at it.

   The evidence folder is the verification skill's evidence location, else a new folder outside the repo's tracked files. Done when every criterion has a journey or a driver, the evidence folder is named, and you know which journeys the map lacks.

3. **Hand off** to an independent checker: the author of a change can't give its verdict. When you wrote or edited the change in this session, start a fresh subagent that didn't, and brief it with refs and paths only: the repo path, the base and head SHAs or the quoted claim, the criteria, the verification skill's path and chosen journeys (or the project's drivers and fake-world plan), the evidence folder, and the return format. Point it at steps 4 to 7 of `<skill-dir>/SKILL.md` for the check and the verdict. The return format: per criterion, its verdict, evidence paths, and an output excerpt; the rerun command; the gaps; and any stale journey. This conversation and your reasoning stay with you, so the checker doesn't share your blind spots. Without subagents, run steps 4 to 7 yourself and say in the reply that the verdict isn't independent. When you came to the change cold, you are the checker. Done when the checker is set; with a subagent, when it has returned and you go on to step 8.

4. **Check** the real thing on the real surface. Build the head SHA, in a separate worktree when the user's tree holds other work. Launch the app in the fake world (the verification skill's Launch), run Doctor and keep its output, drive every criterion (its Drive and the chosen journeys), and finish with its Cleanup. Capture the action, the resulting state, and the side effects: files written, rows stored, messages sent. Proxies prove nothing here: self-reports, commit messages, file timestamps, cached output, "it compiles", green CI, a passing unit test, a bot's approval. A unit test is supporting evidence at most. Leave the code as it is; a failure goes into the verdict with its evidence. When a journey fails because the verification skill is out of date with the app (a handle or route the change didn't touch has moved), mark the skill **stale**, leave its files unedited, and drive that criterion another way where you can. Done when every criterion has been driven at head and its evidence sits in the evidence folder.

5. **Script** the check so it reruns in one command: a script in the evidence folder that rebuilds the fake world, drives every criterion, asserts each expected result, cleans up, and exits non-zero on any failure. Run it once from a clean start. Done when the script passes and fails on exactly the criteria the check in step 4 did.

6. **Suspect an easy pass.** For each criterion about to be called verified, show the check can fail: it ran the head build, on the right surface, with data that exercises the criterion (the seed holds the edge case the claim is about), and, when that is cheap, it fails against the base or a known-bad input. A check on the wrong surface, or one that can't fail, leaves the criterion inconclusive, flagged as such. Done when every verified criterion carries its proof that the check could fail.

7. **Verdict.** Give each criterion verified, not verified, or inconclusive. Overall, the change is not verified if any criterion is; else inconclusive if any criterion is; else verified. Done when every criterion and the whole have a verdict, each backed by evidence.

8. **Reply** in the shape below. Done when the reply leads with the verdict and carries every part that has content.

## Reply

Lead with the overall verdict in plain words; a not verified or inconclusive result goes first, never softened or buried below the passes. Then each criterion with its result and evidence, the rerun command, whether the verdict is independent, the assumed "done", what wasn't checked and why, the journeys the feature map lacks, and the next step: fix and verify again, bring a stale verification skill up to date, or set one up. Without a verification skill, the next step says that a verification skill for the app (a project skill that launches it in a fake world and drives it) would make this check repeatable in one step, and offers to create one.

**Not verified.** 1 of 3 criteria fails: `<app> export --since 2026-01-01` still lists rows from 2025.

Change `a1b2c3d..e4f5a6b` on `fix/export-since`, checked by a fresh subagent that didn't write it.

- **Not verified**: export with `--since 2026-01-01` lists only 2026 rows. It listed 14 rows, 3 dated 2025-12-31 (`<evidence>/export-since/stdout.txt`, lines 4 to 6).
- **Verified**: a row dated exactly 2026-01-01 is exported. The seed holds one such row, it appears in `<evidence>/export-boundary/stdout.txt`, and the same check fails at base.
- **Inconclusive**: emailing the export reaches only the live mail provider; it needs a sandbox mail account.

**Rerun:** `bash <evidence>/verify.sh`

**Assumed "done":** taken from the PR description, which names no behavior for an empty result.

**Not checked:** exports over 10,000 rows, since the seed holds 40. The feature map has no journey for `export --since`; this run composed one.

**Next:** fix the date boundary in the export filter, then verify it again. The `export` journey in `verify-<app>` is stale (`--out` is now `--output`); want me to bring it up to date?
