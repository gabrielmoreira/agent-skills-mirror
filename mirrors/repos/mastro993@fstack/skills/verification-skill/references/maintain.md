# Maintain a verification skill

A feature map goes stale the moment the app changes; maintenance keeps it honest. The unit of rigor is the **feature**: every feature file is read against the source and driven live, without re-proving each bullet on its own. The **Fake world**, **Anatomy**, and **Driving rules** this file refers to are in the skill's `SKILL.md`; the feature map's shape is in [`feature-map.md`](feature-map.md).

**Edit scope** is the verification skill's own folder: its `SKILL.md`, `features/`, and the helper scripts it owns. Where the app no longer does what the map says, either the map is wrong (**doc drift**: fix the map) or the app is (a **product gap**: report it to the user, and leave the product code and the journey as they are).

Keep run notes in a scratch folder outside the repository as you go: features covered, unreachable prerequisites, confirmed drift, the outcome. They feed the reply and stay out of the change set.

The run ends in one **outcome**:

- **clean**: every feature got source and live coverage, and nothing needs fixing. Nothing ships.
- **changed**: one change set ships proven fixes to the skill, its harness, or its map.
- **blocked**: coverage couldn't finish, or a proven fix couldn't ship safely.

## Steps

1. **Index.** Read `features/README.md` and list the files beside it. Fix missing, extra, duplicate, and dead entries. Done when the index and the files match one to one.

2. **Read** the source behind each feature, one read-only reader per feature file. With subagents, spawn every reader in one message, as the `scout` role in [roles.md](../../chef/roles.md), each briefed with exactly this:

   ```text
   Explain how this user-facing feature works, from the source of the repository at <repo path>. Feature file: <path>. Read only: drive nothing and edit nothing.
   Reply with four parts: a short summary of the feature; its source entry points as file:line; likely drift between the feature file and the source, each with a citation, or "none"; and one recipe for proving the feature live.
   ```

   Without subagents, work through the feature files one at a time the same way. Done when every feature file has its four parts.

3. **Reconcile.** Merge overlapping recipes into as few app states as practical. Spot-check each cited drift against the source, and leave the claims no reader flagged. Sweep the changes since the map last changed for user-facing surfaces the map lacks, and call one missing only with a concrete source path. Sweep the same changes for new data stores, outside services, and settings the **fake world** doesn't cover yet: each one is a harness gap to fix before the live pass. Done when each drift claim is confirmed or dropped, each missing feature has its source path, and each new store, service, and setting has its fake counterpart or a harness gap.

4. **Drive** every feature live at least once under the Driving rules, even when the source looks clean. When Doctor fails because the verification skill has drifted, fix it within edit scope and retry once, restarting only what the fix invalidated; a second failure makes the run blocked. A feature you can't reach is **verified-unreachable** only with the concrete prerequisite (sign-in, entitlement, operating system, outside state) and the route you tried; a prerequisite the map leaves out is drift. Done when every feature is verified with evidence, verified-unreachable with its prerequisite and route, or failed with evidence.

5. **Triage** each finding into one class:
   - **Doc drift**: the user-facing description is wrong or missing, including a missing feature. Fix the map or the skill.
   - **Harness gap**: the app works but the harness can't drive it, or the fake world leaves a store, service, or setting real. Fix the harness, held to the Anatomy's Helpers rule.
   - **Product gap**: the app is broken. Record it for the user; it stays out of the change set.

   Drive every harness fix live again before it ships. Clean up after the last drive of the run, re-drives included, so nothing outlives the run and the evidence stays. Done when every finding has its class, every harness fix has passed a live re-drive, and the final cleanup has run with the evidence still at its location.

6. **Ship or stop.** For changed, re-read every changed file, then ship the fixes as one change set the way the user and the repository ship changes (a branch and pull request where that is how they work). For clean or blocked, ship nothing. Reply in the shape below. Done when the reply states the outcome and the coverage of every feature.

**Outcome**: changed · 6 features read from source · 6 driven live

**Coverage**: each feature as verified, verified-unreachable (prerequisite, route tried), or failed, with its evidence path

**Fixes shipped**: each doc drift and harness gap fixed, and where the change set lives

**Product gaps**: each broken behavior, with its evidence

**Blocked by**: what stopped the run, for blocked only
