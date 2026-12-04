# Create a verification skill

The **Fake world**, **Anatomy**, and **Driving rules** this file refers to are in the skill's `SKILL.md`; the feature map's shape is in [`feature-map.md`](feature-map.md).

## Steps

1. **Interview** the repo before the user. Answer each question from the code, docs, scripts, and config, and ask the user only what you can't observe:
   - **Surface**: what a user touches: a web UI, a CLI or TUI, a desktop or mobile app, an API, a library. With several, pick the primary one and note the rest.
   - **Run**: how the app starts locally, by the repo's own documented command (package scripts, Makefile, README), with its ports, environment variables, seed data, and sign-in.
   - **Drive**: how an agent can operate it. The repo's own harnesses come first (end-to-end specs, PTY scripts, a debug port, endpoints a plain HTTP client can call); then a generic recipe: browser automation for web and desktop UIs, a PTY or tmux session for terminal apps, an HTTP client for services.
   - **Observe**: what evidence the app gives off: screenshots, accessibility snapshots, terminal transcripts, response bodies, logs, exit codes, database state.
   - **Isolate**: whether two instances can run side by side (ports, data folders, profiles).
   - **World**: what the **fake world** needs. Find where the app's data comes from (seeds, fixtures, factories, a sandbox mode), every data store and outside service it reaches, and each setting that could point it at production, real users' data, or the user's own accounts and files (`.env` files, config folders, cloud profiles, a signed-in browser). For each, find the synthetic or sandbox counterpart, or note that the skill must ship one.

   Done when all six have an answer traced to a file or command in the repo, or to the user.

2. **Start** the app as the checkout stands, with the Run command, inside a fake world built from step 1's World answers. A skill written against a broken checkout teaches wrong steps, so fix what breaks it, or stop and report the failing command, its exact error, and what you tried. A missing asset the app doesn't need for the features you will map (a static folder the API never serves, a sample config) can be created by the verification skill's Launch, marked as verification scaffolding, and removed by its Cleanup. Done when the app reaches a usable state in the fake world from its documented command, with every data store and outside service confirmed fake, or the user has the precise report.

3. **Write** `.agents/skills/verify-<app>/SKILL.md` to the Anatomy, from what steps 1 and 2 found. Done when every section names real commands, handles, and paths from this repo, nothing is left to fill in, and every helper script is executable and shown being called.

4. **Map** the features: seed `features/` to the shape in [`feature-map.md`](feature-map.md) with the top three to five user-facing features, found in routes, commands, menus, or docs. Done when the README indexes every feature file, and each feature file has its four sections and a journey ending in an observable end state.

5. **Prove** the verification skill by following its own text end to end once, under the Driving rules: launch, run Doctor, drive one mapped feature, capture evidence, clean up, then check the evidence survived. One feature is enough; later runs cover the rest. Where the text fails, fix it and run again, with its Cleanup after every failed attempt. When you proved it in a stand-in for the real target (a container in place of a fresh machine, a local stack in place of a remote one), list every setup step the stand-in did that the target won't: those stay unverified until a run on the real target covers them. Done when one run passes from launch to cleanup using only the skill's own text, and the evidence sits at its named location after cleanup.

6. **Hand over.** Reply with the files written, any fixes made to the checkout, the feature proved and the path to its evidence, the unverified stand-in steps, the surfaces left unmapped, and each feature the fake world can't reach yet with the sandbox it needs from the user. End by telling the user that running this same skill again maintains the verification skill as the app changes. Done when the reply carries each of these.
