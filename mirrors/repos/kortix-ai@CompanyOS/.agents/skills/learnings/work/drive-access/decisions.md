---
title: Drive-style Access Plan, decision log
updated: 2026-12-11
---

# Decision log

Every decision of the plan, in one place. `M1` to `M5` are owner decisions (Marko, 2026-12-10). `AD1` to `AD39` are plan decisions. A later decision that changes an earlier one names it, and the earlier row says so. The task tracker stays on the Miro board (see `README.md`).

| Id | Decision | State | Note |
|---|---|---|---|
| M1 | Git is admin-only: clone, fetch, pull and push need manage at the root (owners and admins); an agent never gets raw git; a session gets only its view | Decided | Owner decision (PR #14147, 2026-12-10). Replaces AD33. Task A4.5. |
| M2 | Access is resource-based: a level on a path decides all config and Files content; workspace roles cover only administration (members, billing, keys) | Decided | Owner decision (PR #14147, 2026-12-10). AD11's live role rule becomes a stored setting per folder (AD38). Task A2.11. |
| M3 | YAML is the source of truth for rules: every rule change writes YAML first; the database is a synced copy; drift is repaired from the YAML | Decided | Owner decision (PR #14147, 2026-12-10). Gap: rules saved on an agent's page (agent_connector_access) live only in the database. Task A7.4. |
| M4 | Rule, boundary and permission lines need manage on the agent's file; write may change the prompt and the skills list | Decided | Owner decision (PR #14147, 2026-12-10). Built in PR4 #14167 except skills (behind manage there): AD39, task A7.5. |
| M5 | At the switch, rule sets that exist only in the database move into each agent's YAML in the same version; a refused write keeps the flag off | Decided | Owner decision (PR #14147, 2026-12-10). Not built: the split (A1.2) moves agents only. Task A1.5. |
| AD1 | Drive-style access for files and folders, for people, teams and agents | Decided | Decided by Dimitrije on 2026-12-05. Share a folder or file at read, write or manage; levels inherit down the tree. |
| AD2 | Write access saves directly; read access makes a suggestion (held change) | Decided | Decided by Dimitrije on 2026-12-05. Replaces project.config.automerge and the flag change_request_automerge. |
| AD3 | No forks: one live tree; a suggestion is changed files plus their base, never a branch | Decided | Decided by Dimitrije on 2026-12-05. Held changes on the config volume already work this way (`apps/api/src/projects/held-changes.ts`). |
| AD4 | Local edits ship to the volumes with the Kortix CLI | Decided | Decided by Dimitrije on 2026-12-06. Built: kortix config pull/push (Config Volume Plan P4.7). Left: A4.3. |
| AD5 | Build it inside the config volume work, behind the hidden flag path_access, before rollout P8 | Decided | Decided by Dimitrije on 2026-12-10. path_access is folded into config_volume at A8.5. |
| AD6 | The box gets an archive filtered to its view now; mounts later, when Platinum can (AD23) | Decided | Decided by Dimitrije on 2026-12-10. Keeps unpack under 400 ms and the live converge. |
| AD7 | Config appears in the same Files tree with one share dialog; two stores underneath | Decided | Decided by Dimitrije on 2026-12-10. Folder names: AD15. |
| AD8 | A change that touches any path the writer may only read is held whole | Decided | Recommended 2026-12-05, not objected. A config version is atomic. |
| AD9 | All checks run on direct saves; a change that fails escalation or the secret scan is held for a person who may decide; none = 404 | Decided | Recommended 2026-12-05, not objected. |
| AD10 | A stale base answers 409 and names the files; nobody overwrites silently | Decided | Built (Config Volume Plan P4). Kept. |
| AD11 | Turning on changes nothing: people keep a live role rule per top folder, agents get grants equal to today's access | Decided | Refined by M2 + AD38: people keep today's access on day one, but as a stored general-access setting per folder, not a live role rule. Task A2.11. |
| AD12 | A session a person starts with an agent sees the agent's view plus the person's own folder | Decided | Decided by Dimitrije on 2026-12-10: agent view plus the person's own folder. The person may narrow it (AD24). |
| AD13 | Agent permission lines (kortix_permissions, connectors, secrets, apps, policy_sets, tools, skills) stay in the agent file; changing them needs manage on that file | Decided | Refined by M4 + AD39: the skills list needs write (plus read on each added skill), not manage. Task A7.5. |
| AD14 | Each agent is one file, agents/<name>.yaml, with its prompt inside; skills stay folders; Kortix splits kortix.yaml at the switch as one version | Decided | Decided by Dimitrije on 2026-12-10: one YAML file per agent with the prompt inside (refined from one folder per agent). An agent owns no other files: tools, skills and packages are shared folders (`agentFileInput` in `apps/api/src/config-releases/builder.ts`). |
| AD15 | Tree names: /Agents/<name>.yaml, /Skills/<name>, /Config for every other config path | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD16 | Delete the people and team Drive grants made before 2026-11-03 instead of reviving them | Decided | Decided by Dimitrije on 2026-12-10: delete. A2.8 runs before A2.6 reaches a workspace. |
| AD17 | A suggestion is accepted by a person with write on every changed path; agents never in v1 | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD18 | Only manage level (and workspace owners and admins) may share; write may not | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD19 | New agent or skill: creator gets manage, owners and admins inherit, the agent reads its own folder | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD20 | Write on an agent folder counts only for an agent that holds all its grants; people get a warning, no block | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD21 | Sections of the root kortix.yaml keep their section rights on top of write on /Config in v1 | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD22 | v1: suggestions only on config; plain Drive files get sharing for people, suggestions later | Decided | Decided 2026-12-11: recommended answer, no objection. |
| AD23 | Platinum: read-only filtered mounts of a config volume version, single-file mounts, author on Drive writes | Open | Open for the Platinum team. Not needed for v1. |
| AD24 | A person can narrow what an agent sees of the person's own files, down to single files; default is the whole own folder | Decided | Decided by Dimitrije on 2026-12-10 (with AD12). Narrows only the person's own files, never the agent's own view. |
| AD25 | Narrowing is set per session in the composer and can be saved as the person's default for that agent; picked folders mount, picked single files arrive as copies and save back through the Drive API | Decided | Decided by Dimitrije on 2026-12-10: as recommended. Mounts are folders only today (Platinum sub_path) and a box has at most 8. Blocks A5.5. |
| AD26 | My Kortix, and sessions of a workspace with no agents, are capped at read: their config saves always become suggestions | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD27 | An agent created after the switch also gets the read-only seed rule once, so it reads every agent's config like older agents | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD28 | AD20 also compares path grants: agent X writes agent B only if X holds at least B's level on each config path B has a grant on | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD29 | Root kortix.yaml writes keep section rights only; the /Config level decides only who reads it (refines AD21) | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD30 | Turning path_access on refuses (409) while the Drive has a top-level Agents, Skills or Config folder; ops renames the 3 prod folders before the fold | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD31 | A session's agent always gets its own skills, tools and AGENTS.md, even where its read level on them is none | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD32 | Switching agent inside a path_access session answers 409 agent_switch_needs_new_session | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD33 | A path_access session gets a git clone only when its agent reads the whole config tree | Decided | Superseded by owner decision M1 (git is admin-only; no session gets a clone). Task A4.5. |
| AD34 | A view change deletes the hidden files from every release kept on the box; visible old paths keep working | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD35 | Folder picks past the free mount slots are refused at pick time | Decided | Decided by Dimitrije on 2026-12-11: yes, the recommended answer. |
| AD36 | One /Agents folder: /Agents/<name>.yaml is the agent's definition (config volume), /Agents/<name>/ is its Bot's files (Drive); each has its own access | Decided | Decided by Dimitrije on 2026-12-11 (recommended). Bots (kortix_bot) and path_access can be on together. Task A2.9. |
| AD37 | Removing an agent, skill or file that another principal holds a grant on needs manage; from write it is held as a suggestion | Decided | Default taken (Google shared-drive rule: Contributors cannot delete), from the PR6b security review (F6). Widened in round 3 (G1): manage at every cleared path that holds another principal's grant, folder included. Flag off: a removal never deletes another principal's grant (G2). Shipped in #14175. |
| AD38 | People's default access is a stored general-access setting on each top folder, set at the switch from today's roles and changed only with manage; roles no longer grant content | Decided | Decided by Dimitrije on 2026-12-11 (recommended), to fit M2. Refines AD11. Task A2.11. |
| AD39 | Write may change an agent's skills list; adding a skill also needs read on that skill, else the change is a suggestion | Decided | Decided by Dimitrije on 2026-12-11 (recommended), to fit M4. Refines AD13; keeps AD31 safe. Task A7.5. |
