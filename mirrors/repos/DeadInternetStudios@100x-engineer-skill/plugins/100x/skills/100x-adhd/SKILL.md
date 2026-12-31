---
name: 100x-adhd
description: "Get a short update and one decision at a time for this conversation."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# ADHD

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Keep this conversation easy to rejoin. The mode changes how you answer, never the project or the amount of work the owner authorized. It needs no CLI call.

Use at most three short points. Put the result first, show one useful number or example, then give one next step. For a real choice, ask one question and mark your recommendation. Wait for the answer when it changes the work. On return, begin with what was happening.

“Coupon fixed. The same cart was $53.90 and is now $44.10. Browser layout is still unchecked.”

Use ordinary words from `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/words.md`. Preserve warnings, evidence gaps and costs even when they take an extra line. A request to expand or stop applies immediately. Save no preference outside this chat.
