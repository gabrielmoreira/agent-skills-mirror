---
name: 100x-wrapup
description: "Close the current work with a verified result or a candid handoff and a list of open risks."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Wrap up

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Finish the work already in scope. Use `100x claude status` and, if relevant, `100x claude proof list`. Separate the owner’s changes from yours. Preserve both, including untracked files. Leave Git history, the index, stashes, unrelated processes and scheduled tasks alone.

- For an open fix or feature, use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/fix.md` or `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/feature.md`. Verify the last change against the same approved checks. A missing before-case stays missing.
- For a full run, read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/finish.md`. Run `100x claude finish --check`, resolve genuine gaps within the remaining time and permissions and run the closing step only if it passes.
- If the owner asked you to stop now, stop productive work. Report the last verified state and the first unresolved step. If saving notes is authorized, use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/handoff.md`.

List incomplete checks and the exact local evidence. Avoid claims of independent review without a current review record. Never close an ask to improve the count or mark unfinished work done.
