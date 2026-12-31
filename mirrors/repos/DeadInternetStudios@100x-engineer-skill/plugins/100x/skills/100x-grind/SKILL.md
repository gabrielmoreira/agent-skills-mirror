---
name: 100x-grind
description: "Repeat a requested Claude review and repair cycle within an agreed limit."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Grind

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Repeat a requested review and repair cycle. Agree on the target, authorized fixes, whether Claude may delegate a read-only review, and a hard limit in rounds or time. A request for review alone does not authorize edits. For an audit without fixes use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/apps.md` once.

Start from the current product. Record one measurable defect or unresolved claim. Reproduce it, fix the cause, repeat the same approved check, inspect the adjacent behavior and log the evidence. Then ask the next approved reviewer to try to disprove the fix as well as finding new problems.

For an existing run use the numbered rounds in `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/apps.md`. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/plans.md` before a requested setting change. Use `100x claude config set review.grind true --local` only when the owner asks for that project setting. Never increase a limit to keep going.

Stop at the earliest of a clean result, the agreed cap, three consecutive release checks with no improvement, a denied review or a blocker outside scope. The CLI has its own ceiling too. A missing reviewer leaves the result UNREVIEWED. End with the change in findings, the remaining risk and what to try. Follow `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/finish.md` when the whole run is ready.
