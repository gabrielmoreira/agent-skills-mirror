# Create a verification skill

**Goal:** a verification skill proved by one run of its own text.

The **Fake world**, **Anatomy**, and **Driving rules** are in the skill's `SKILL.md`; the feature map's shape is in [`feature-map.md`](feature-map.md).

1. **Interview** the repo, and ask the user only what you can't observe. Trace each answer to a file, a command, or the user:
   - **Surface**: what a user touches (web UI, CLI or TUI, desktop or mobile app, API, library). With several, pick the primary one and note the rest.
   - **Run**: the repo's own documented start command, with its ports, environment variables, seed data, and sign-in.
   - **Drive**: the repo's own harnesses first (end-to-end specs, PTY scripts, a debug port); else browser automation for web and desktop UIs, a PTY or tmux session for terminal apps, an HTTP client for services.
   - **Observe**: the evidence the app gives off: screenshots, accessibility snapshots, transcripts, response bodies, logs, exit codes, database state.
   - **Isolate**: whether two instances can run side by side (ports, data folders, profiles).
   - **World**: where the app's data comes from (seeds, fixtures, a sandbox mode), every data store and outside service it reaches, and each setting that could point it at production, real users' data, or the user's own accounts and files. For each, the synthetic or sandbox counterpart, or a note that the skill must ship one.
2. **Start** the app with the Run command, inside a fake world, with every data store and outside service confirmed fake. Fix what breaks the checkout, or stop and report the failing command, its exact error, and what you tried. For a missing asset the mapped features don't need, let the skill's Launch create it, marked as verification scaffolding, and its Cleanup remove it.
3. **Write** `.agents/skills/verify-<app>/SKILL.md` to the Anatomy, with real commands, handles, and paths from this repo, and every helper script executable and shown being called.
4. **Map** the top three to five user-facing features in `features/`, found in routes, commands, menus, or docs. Each journey ends in an observable end state.
5. **Prove** it by following its own text once, under the Driving rules: launch, Doctor, one mapped feature, evidence, cleanup, then check the evidence survived. Where the text fails, run its Cleanup, fix it, and run again until one run passes on the text alone. When you proved it in a stand-in for the real target, list every setup step the stand-in did that the target won't, as unverified.
6. **Reply** with the files written, any fixes to the checkout, the feature proved and its evidence path, the unverified stand-in steps, the surfaces left unmapped, and each feature the fake world can't reach with the sandbox it needs. Say that running this skill again maintains it as the app changes.
