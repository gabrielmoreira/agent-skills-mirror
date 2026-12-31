---
name: 100x-judge
description: "Request a separate read-only Claude review of the current project and triage its findings."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Judge

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

The owner is requesting a separate look. Confirm the scope, which local files may be read and the round limit. Follow `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/apps.md` for the Claude review procedure. No saved preference grants permission to delegate. If the host or owner declines, stop delegation and say UNREVIEWED. Never substitute another service.

Inspect the problem from the user’s side. What would make the result wrong, unusable or unsafe? Press on the riskiest claim first. Ask the reviewer for the observed failure, a local location, its consequence, and the smallest check that would confirm a fix. A hypothetical problem is a question until checked.

A read-only request or a list of permitted files takes precedence even when a run exists. Stay within those files, give the findings in chat and leave no records. Do not prepare a brief, inspect other project state or archive the result. For an existing run with permission to read and update its records, prepare, check and close each authorized round as the guide describes. An audit-only request authorizes no product edits. Report findings with severity and reproduction steps and leave fixes for the owner to request. For a review without a run, return the findings in chat without creating project state. State who looked, what they could inspect and what they could not verify.
