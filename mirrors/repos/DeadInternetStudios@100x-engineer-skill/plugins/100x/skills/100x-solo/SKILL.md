---
name: 100x-solo
description: "Build and challenge your own work without delegating. Label the review as your own."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Solo

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

One builder, one accountable self-review. Never delegate, launch another model or call this independent review. This is a choice for a new full run. Preserve any run already in progress.

Follow `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/open.md` and set `100x claude run set mode solo` before building. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/solo.md` alongside the full procedure in `${CLAUDE_PLUGIN_ROOT}/skills/100x/SKILL.md`. The Solo steps replace every reviewer step, including polish. Keep all other evidence requirements.

Change perspective deliberately. Before a check, write down what could fail and the observation that would distinguish it from success. Then try the action and record what actually happened. A clean first look needs harder inputs. Fix confirmed defects and retry the original failing case.

Use `100x claude solo check` and `100x claude finish --check`. Call the result self-reviewed. Give the owner the strongest attempted counterexample and anything still untested.
