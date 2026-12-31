---
name: 100x-overnight
description: "Work through a bounded plan in this session until the agreed stopping point."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Overnight

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Only the owner can start this mode. A farewell, silence, bedtime, calendar event or note from a previous session never starts it. Work stays in this open session and this project.

Agree in this chat on the brief, stop time and time zone, resource limit, allowed files and tests, local app address if needed and what may run while the owner is away. Identify the first deliverable and the fallback if it cannot be verified. No clear limit or authorization means no unattended run.

Follow `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/unattended.md`, `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/fill.md` and the full run in `${CLAUDE_PLUGIN_ROOT}/skills/100x/SKILL.md`. Prioritize a complete first result. For several requested items in this project, keep one ordered ledger and work through them in sequence. Never infer additional projects or invoke another session.

At checkpoints compare time left with the checks still owed. Stop adding work at the reserved wrap-up point. On a permission boundary, continue only independent approved work. A denied operation stays denied. When time or useful work runs out, write the permitted handoff or report and stop. Never arrange a restart, notification, background job or automatic extension.
