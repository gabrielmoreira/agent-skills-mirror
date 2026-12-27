# Maintain a verification skill

**Goal:** every feature file read against the source and driven live, with proven fixes shipped as one change set.

The **Fake world**, **Anatomy**, and **Driving rules** are in the skill's `SKILL.md`; the feature map's shape is in [`feature-map.md`](feature-map.md).

**Edit scope** is the verification skill's own folder. Never change the product code. Keep run notes in a scratch folder outside the repository.

1. **Index.** Match `features/README.md` to the files beside it: fix missing, extra, duplicate, and dead entries.
2. **Read** the source behind each feature. With subagents, start one MECHANICAL agent per feature file, all in one message, each briefed with exactly this; without, work through the files the same way:

   ```text
   Explain how this user-facing feature works, from the source of the repository at <repo path>. Feature file: <path>. Read only: drive nothing and edit nothing.
   Reply with four parts: a short summary of the feature; its source entry points as file:line; likely drift between the feature file and the source, each with a citation, or "none"; and one recipe for proving the feature live.
   ```

3. **Reconcile.** Merge overlapping recipes into few app states. Check each cited drift against the source. Sweep the changes since the map last changed for user-facing surfaces the map lacks (each with its source path), and for new data stores, outside services, and settings the fake world doesn't cover: fix those before the live pass.
4. **Drive** every feature live at least once under the Driving rules. When Doctor fails because the skill drifted, fix it and retry once; a second failure makes the run blocked. A feature is **verified-unreachable** only with the concrete prerequisite and the route you tried; a prerequisite the map leaves out is drift.
5. **Triage** each finding:
   - **Doc drift**: the description is wrong or missing. Fix the map or the skill.
   - **Harness gap**: the app works but the harness can't drive it, or the fake world leaves a store, service, or setting real. Fix the harness, held to the Anatomy's Helpers rule, and drive it live again.
   - **Product gap**: the app is broken. Report it; leave the journey as it is.

   Clean up after the last drive, keeping the evidence.
6. **Ship or stop.** On changed, re-read every changed file, then ship one change set the way the repository does. On clean or blocked, ship nothing.

**Reply:**

**Outcome**: clean (all covered, nothing to fix), changed, or blocked (coverage or a fix couldn't finish) · 6 features read from source · 6 driven live

**Coverage**: each feature as verified, verified-unreachable (prerequisite, route tried), or failed, with its evidence path

**Fixes shipped**: each doc drift and harness gap fixed, and where the change set lives

**Product gaps**: each broken behavior, with its evidence

**Blocked by**: what stopped the run, for blocked only
