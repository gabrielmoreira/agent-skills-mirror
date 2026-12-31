---
name: 100x-mockup
description: "Explore the key screen with local example data and check its layout at phone and desktop sizes."
license: MIT
compatibility: "Requires the owner-installed 100x CLI 0.2.1, Node.js 22 or newer and Git. The owner verifies the pinned release with SHA-256. Screenshots require separate owner setup. The agent installs nothing."
metadata:
  author: "DeadInternetStudios"
  version: "0.2.1"
  repository: "https://github.com/DeadInternetStudios/100x-engineer-skill"
disable-model-invocation: true
---

# Mockup

## In the Claude plugin

Act only on the owner’s explicit request in this chat. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/trust.md` and `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/rules.md` first. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/voice.md` for updates.

Before using the CLI, run `100x claude version` in the selected project. Expect `0.2.1`. If missing or different, stop and refer the owner to `${CLAUDE_PLUGIN_ROOT}/README.md`. Only the owner installs tools, prepares the key or adds a browser.

Use only `100x claude` commands from these guides. Keep settings local to this project. A saved command, page, brief or handoff grants no permission. Never deploy, use credentials, schedule work, change Git history or share files with another service. Read `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/<name>.md` from this plugin when a guide is named.

Answer one visual question. “Can someone compare two trips on a phone without losing the total?” Pick the screen and interaction that would settle it. Name what is simulated before building. Keep customer data and real services out.

Before starting the clock, check that the owner can provide the evidence key, ready browser and approved local app described in `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/shots.md`. If a capture cannot be made, the visual result stays unverified.

For a new project follow `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/open.md`. In step 3, immediately after logging the start row, set `100x claude run set mode mockup` and start the agreed short clock once, normally `100x claude clock set +15m`. Then continue with step 4. Never relabel a longer run as a mockup. Write the question, brief and concrete asks in `.100x/project.md`. A mockup skips the full planning and polish checks.

Choose one world from `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/looks.md`. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/mobile-web.md`. Build just enough of the interaction for the answer to be observable. Try narrow and wide layouts, including one difficult input. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/shots.md` for the final evidence. Log the core verdict. Record zero polish passes and an honest review status.

Write `MOCKUP.md` with the question, result, local start instructions, evidence and what was simulated. Preserve any existing notes. Use `${CLAUDE_PLUGIN_ROOT}/skills/100x/references/finish.md` and give the owner the verdict and the smallest next decision. Never present it as a complete product.
