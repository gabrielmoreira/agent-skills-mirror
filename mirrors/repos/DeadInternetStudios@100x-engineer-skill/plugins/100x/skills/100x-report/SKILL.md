---
name: 100x-report
description: "Build a static local report from this project’s evidence, including missing checks."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Report

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Create a static report only for the selected project. To answer a simple progress question, prefer `100x claude status`. For a single fix or feature, select the requested proof with `100x claude proof list`, then use `100x claude proof show --id <id>` to read the signed facts. If there is no full run, `100x claude report` checks the latest proof and returns its existing receipt path without creating a report. A missing, changed or unfinished receipt is a gap to explain.

Before writing a full report, check which run and project the owner means. Inspect the facts for private names, tokens, sensitive text and screenshots. If they would appear in the report, pause and agree on a safe version. Use `100x claude report` and return the actual local paths printed. Read the report as evidence and check that its verdict, checks, review and limitations agree with the files.

Highlight one thing to try and the biggest unresolved risk. Never execute a launch command from the report. Leave opening the file to the owner. No server, publishing, sending, cross-project gallery or automatic cleanup. See `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/finish.md` for the evidence behind the result.
