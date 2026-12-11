---
name: openmotion
description: Build and remix playable browser games with OpenGame, or create and edit videos with OpenMotion. Connect to the hosted Cloud Streamable HTTP MCP service with OAuth 2.1 or PAT fallback when missing, auto-skip video template onboarding on game tasks, and continue through the matching specialist workflow. Use for setup and first use; an already-selected specialist continues directly. Repository development does not trigger production.
---

# OpenGame & OpenMotion

Build and remix playable 2D/3D/9:16 browser games with OpenGame (using Cloud MCP templates, free 2D/3D assets, multimodal media generation, and local or cloud-hosted authoring) or turn a reference, template, or creative brief into an editable video project in OpenMotion Cloud Studio.

## Connect once

Discover the current host's MCP tools first, and verify that the active `openmotion` MCP entry uses **Streamable HTTP** pointing to the target deployment origin (not a legacy local `stdio` server or local Codex plugin exposing the same tool names). If connected to the target deployment origin, continue directly into the user's game task (`opendesign://workflow/game/start`) or call `openmotion_get_project` to identify the workspace and resume existing video work. Preserve local game folders, projects, credentials, project/version identities and unrelated host settings. Do not reinstall or re-authenticate a working connection. An authorized OAuth client can access all of your projects in the selected workspace.

When the user asks how to get an update, match the guidance to their installation. The hosted MCP and its workflow resources update on the server; keep the working connection. For a standalone copy of this Skill, rerun the original Skills CLI installation for the same host and scope. In the packaged desktop app, use **Check for Updates** in the application menu and follow its download and restart prompts. The local development launcher checks a clean official source checkout for updates once per day. A source checkout can update with `git pull --ff-only` on a clean `main`, then repeat its documented dependency and build steps. Preserve local changes and finish active exports before restarting.


If OpenMotion is missing, disconnected, still configured as a legacy local `stdio` MCP server / local plugin, or pointed at a different deployment origin, read the maintained [cloud connection guide](https://github.com/nexu-io/openmotion/blob/main/docs/install.md) (or `<ORIGIN>/install.md` if the user specifies a target deployment) and follow its current-host instructions:
- Preserve all existing MCP registrations and plugins by default. Local use remains available. Inspect effective configuration and duplicate tools first; prefer a separate profile or unused name only if the host can reliably select the cloud tools. Back up existing configuration files privately before changing them. Replace only a specific same-name conflict after a verified restorable backup, an explanation of the change, and explicit user consent. Never uninstall plugins during setup. If isolation or consent is unavailable, stop cloud setup and keep existing registrations intact.
- Connect directly to the remote **Streamable HTTP `/mcp`** endpoint (`<ORIGIN>/mcp` from the active deployment's `/install.md` guide; when starting from GitHub with no explicit origin, resolve `<ORIGIN>` from `payload.studioUrl` in `https://releases.open-design.ai/open-motion/desktop/config/stable.json`) using **OAuth 2.1** (or a workspace Personal Access Token `om_pat_*` when OAuth 2.1 is unavailable).
- Do **not** install an npm package, clone this repository, or start a local Studio/stdio backend.
- When the current host provides a built-in browser, prefer completing OAuth login and workspace consent inside that built-in browser (falling back to the system browser if unavailable or blocked), and wait for completion before verifying. Never launch CLI `codex mcp login` in an Agent shell and end the turn while waiting for browser approval (which kills the `127.0.0.1:<port>/callback` listener). Keep built-in vs. system browser cookie separation silent unless the user asks or hits a sign-in or workspace gate.
- For pure setup/install requests (no specific `projectId`, `templateId`, `skillId`, reference video, or creative brief), follow the maintained onboarding flow once the tools are available in the current chat. Use `/api/onboarding/prepare` for the localized welcome, cloud template library link/tab, and three frozen preview cards. Derive onboarding language from the user's request (`zh`, `en`, `ja`, `ko`, `fr`, `es`, `pt`, else `en`).
- For task-driven handoffs (the user already supplied a game brief, official game template remix ID, community game inspiration link, `projectId`, `templateId`, `skillId`, reference video, or creative brief), skip video onboarding cards after authorization and continue directly with the user's task (carrying the full task verbatim if auto-handing off to a fresh conversation).

Installing this Skill with Skills CLI installs instructions only. Check that native Cloud MCP tools respond before claiming current-chat tool activation. After OAuth succeeds, tell the user they can send their game or video creative request. If the tools are still unavailable and you cannot hand off to a ready conversation, ask the user to open a new Codex chat (or a new conversation in their MCP client) and send their request there. Keep `/install.md` internal to the Agent. Use `<ORIGIN>/mcp-setup` for any user-facing setup help.

Connecting alone does not request a game, film, project edit, export or paid generation. If the user only asked to connect for OpenGame, confirm connection and wait for their game brief or template choice without running video starter onboarding. If the user only asked to install or connect OpenMotion generally, finish onboarding and wait. If they already supplied a brief, continue with it after setup.

## Continue with the matching workflow

Read the selected installed Skill, or its full MCP resource through `resources/read`. Cloud MCP serves all workflow guides dynamically via `resources/read`; do not depend on local sibling files in a standalone Skills CLI copy.

| User intent | Skill | MCP resource |
| --- | --- | --- |
| Build, remix, verify, or port a playable 2D/3D/9:16 browser game (or search free 2D/3D game assets) | openmotion-game | `opendesign://workflow/game/start` |
| Original video, narrative, motion or sound design | openmotion-director | `openmotion://workflow/director/start` |
| Browse or adapt an existing editable template | openmotion-template-to-video | `openmotion://workflow/template/start` |
| Recreate a reference video for this film | openmotion-recreate | `openmotion://workflow/recreate/start` |
| Turn a reference into a reusable template | openmotion-video-to-template | `openmotion://workflow/video-to-template/start` |
| Scoped edits under established decisions, preview, troubleshooting or export | openmotion-production | `openmotion://workflow/production/start` |
| Generate an individual image, video, speech or music asset | openmotion-media | `openmotion://workflow/media/start` |

In cloud mode, import media with `openmotion_import_assets` using `action=prepare_upload` + `upload_ticket`, a public HTTPS `url`, or a zero-copy workspace `library_asset` (local disk `sourcePath` values are unsupported in cloud deployments).

Continue directly in that workflow, preserving the user's brief and existing decisions. These are instructions for the same Agent, not recursive tasks or a new creative intake. The selected workflow owns reference reading, revision protection, asset generation, preview and delivery. Read its conditional references as needed; do not load every workflow. Technical export validation, actual playback and human visual acceptance remain separate.
