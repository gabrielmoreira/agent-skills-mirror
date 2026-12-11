# Connect OpenGame & OpenMotion (Cloud MCP)

OpenGame and OpenMotion share one hosted **Streamable HTTP MCP** service with **OAuth 2.1** authentication (plus Personal Access Token fallback for non-OAuth clients). Do **not** install an npm package, clone this repository, or start a local Studio, Docker container, Chromium, or FFmpeg process.

- **MCP Endpoint (Streamable HTTP)**: `{{ORIGIN}}/mcp`
- **Authentication**: OAuth 2.1 (auto-discovered via `{{ORIGIN}}/.well-known/oauth-protected-resource/mcp`; Personal Access Token `om_pat_*` fallback for non-OAuth or PAT-preferred clients)
- **OpenGame Studio**: `{{ORIGIN}}/studios/game` (also reachable via `{{ORIGIN}}/game`)
- **Cloud Template Library (Video)**: `{{ORIGIN}}/?templates=1`

> **Origin discovery & override**:
> - When this guide is served from a live deployment (`<ORIGIN>/install.md`), every endpoint below is already bound to that deployment's origin (`{{ORIGIN}}`).
> - When reading the unrendered source file directly from GitHub (the `ORIGIN` placeholder has not been expanded yet) and the user has not specified a staging, test, or self-hosted origin, fetch `https://releases.open-design.ai/open-motion/desktop/config/stable.json` and read `payload.studioUrl` as `<ORIGIN>`, then fetch `<ORIGIN>/install.md` (or substitute `<ORIGIN>` for the placeholder everywhere below).
> - If the user explicitly asks to connect to a staging, test, or self-hosted origin, substitute that exact origin everywhere below. Never guess a host URL or silently switch environments.

## Agent rules

1. **Derive `LANG` first** from the user's latest message (supported: `zh`, `en`, `ja`, `ko`, `fr`, `es`, `pt`; normalize `zh-CN` → `zh`, default `en`).
2. **Auto-branch on connection state & Detect Mode A (pure setup) vs Mode B (task-driven handoff)**:
   - **Connected vs disconnected auto-branching**:
     - **Already connected** (selected cloud MCP entry (named `openmotion` or a verified alternate name) uses Streamable HTTP pointing to the exact target `{{ORIGIN}}/mcp`, has no conflicting legacy local `stdio` server or local plugin in the active context that shadows the cloud tools, and tools are authorized): skip Steps 1–2 completely and jump straight into the user's task (or Mode A reply if pure setup).
     - **Disconnected or stale local config** (missing a verified cloud MCP entry, still using legacy local `stdio` / local plugin, or pointing to another origin): follow the non-destructive conflict procedure in Step 1. Only proceed to Step 2 and Step 3 after the selected cloud endpoint is configured without ambiguity. If consent or a safe connection is pending, stop and wait for the user.
   - **Mode A (pure setup)**: the user only asked to connect or install OpenGame / OpenMotion (no specific game brief, game template remix ID, community game reference, `projectId`, `templateId`, `skillId`, reference video, or creative brief). Finish with [Installation-success reply](#installation-success-reply) (or, if the user explicitly asked for standalone OpenGame setup with no video request, confirm connection and invite their game brief / template choice without forcing video starter cards).
   - **Mode B (task-driven handoff — including ALL OpenGame tasks)**: the user's message already carries a **game brief, official game template remix ID, community game inspiration link, game asset search**, or a video `projectId`, `templateId`, `skillId`, reference video, or creative brief. After connecting and authorizing against the exact target `<ORIGIN>/mcp`, **auto-skip `/api/onboarding/prepare` and the three video starter template onboarding cards** and go straight into the user's current game task (`opendesign://workflow/game/start`) or video task directly.
3. **Verify transport and origin before reusing**: do **not** skip Steps 1–2 just because `openmotion_get_project` or `openmotion_*` tools are visible in this session—a legacy local `stdio` OpenMotion MCP server or local Codex plugin exposes overlapping tool names. Confirm the selected MCP entry uses Streamable HTTP (`streamable_http` / `http`) pointing to the exact target URL `{{ORIGIN}}/mcp` before skipping Steps 1–2. If it uses local `stdio`, comes from a legacy local `openmotion` plugin, or points to a different origin, follow the conflict procedure in Step 1 first; do not modify the existing registration without consent.
4. **Never install a local runtime**: do not run `git clone`, `npm install`, `npx @openmotion/app`, `docker compose`, or local stdio `mcp.ts`.
5. **Configure only the current host**: users can continue using their local installation. Preserve existing MCP registrations and plugins by default, local project files, local game directories, exported videos, unrelated MCP servers, Skills, and settings. Never mention setup steps for unrelated clients in user-facing replies.
6. **Never narrate internal onboarding mechanics**: never tell the user you are running "onboarding / 引导 / 中文模板引导", opening the template library, fetching three templates, or using a visualization skill to build preview cards—neither while waiting for authorization nor in progress updates before the final reply. Execute those onboarding steps silently and deliver only the final welcome and cards cleanly. This never applies to configuration conflicts, backup, consent, or authentication.
7. **Keep this guide internal to the Agent.** Never show `/install.md` in user-facing replies or handoff messages. After authorization succeeds, tell the user how to start creating (games or videos). If the user needs a setup help link, share {{ORIGIN}}/mcp-setup.

### Program client identification

Official HTTP clients identify their software family with `OpenDesign-MCP/<major.minor>`, `OpenDesign-CLI/<major.minor>`, or `OpenDesign-Skill/<major.minor>` in `User-Agent`, appending any existing software marker. The version is the calling client's released version, not a user or installation identifier. Direct HTTP requests issued by this guide use `{{SKILL_USER_AGENT}}`. Skill calls through MCP use the MCP transport's own identification; they are not a second HTTP client. Native third-party MCP hosts manage their own HTTP transport and retain their original User-Agent and MCP initialize clientInfo. Neither form is authentication; clients without a marker continue to work. When reading the raw repository guide, resolve the target origin first and use the rendered `<ORIGIN>/install.md` to obtain the concrete Skill User-Agent. Never send the literal unresolved placeholder to the service. If the rendered guide is unavailable, use `OpenDesign-Skill/<major.minor>` with the known released Skill version; if that version is unknown, omit the declaration rather than inventing a version.

## Step 1: Add the Cloud MCP server

### Before adding: preserve existing MCP configuration

Cloud is optional. Users can continue using their local OpenMotion or OpenGame installation and existing projects. Connecting to the cloud is not permission to delete, disable, uninstall, or replace an existing MCP registration or plugin.

1. **Inspect read-only first.** Inspect effective user, project, and plugin registrations in the current host (including a legacy `motion` alias). Check names, scopes, transport, and origin without exposing credentials. A local or other-origin server with the same name, or a plugin exposing duplicate tools, may shadow the cloud tools.
2. **Keep existing configurations by default.** If the intended name is unused and the cloud tools can be identified unambiguously, plan to add the cloud entry after the backup check below. If the name or tools conflict, prefer a separate host profile or an unused name such as `openmotion-cloud` only if the host can reliably distinguish and select that server's tools. Use the chosen name consistently in every configuration, login, status, and tool verification step below. Do not silently disable a plugin to resolve duplicate tools.
3. **Back up before changing an existing configuration file.** Make a verified, restorable copy of the affected host configuration in a private local location, retaining access restrictions; never print or upload secrets. For a proposed same-name replacement, tell the user which file/scope, name, transport and origin would change, where the backup is, the impact on local use, and how to restore it. If a restorable backup cannot be made, stop.
4. **Wait for explicit user consent before replacing a same-name conflict.** Only after the backup and the user's explicit approval of that specific replacement may you replace that entry. A request to connect, install, or create is not consent to replacement. Preserve all other entries, aliases, plugins, Skills and project files. Do not uninstall plugins as part of cloud setup. If a plugin conflict cannot be isolated, or the user declines or has not replied, leave the existing configuration unchanged and stop cloud setup until the user chooses a safe connection. Do not report success or route a cloud request to local tools.

Read-only checks by host:

- **Codex**: use `codex mcp list --json` and inspect installed plugins (for example `codex plugin list --json`) for bundled local stdio registrations.
- **Claude Code**: use `claude mcp list` / `claude mcp get openmotion` and check user, local and repository scopes, including `.mcp.json`. Do not edit repository configuration as a side effect of user-level setup.
- **WorkBuddy**: inspect `~/.workbuddy-ai/mcp.json` (or `${WORKBUDDY_CONFIG_DIR}/mcp.json`; WorkBuddy 5.9+ reads `~/.workbuddy-ai/mcp.json`, not `~/.workbuddy/mcp.json`).
- **Cursor / Claude Desktop / other MCP clients**: inspect effective configuration and existing connectors, including `claude_desktop_config.json` where applicable.
- **DeepSeek Harness (DSH)**: inspect the existing `mcp-openmotion` entry and any plugin adapters.

### Consented same-name replacement (only after the backup and explicit approval)

Only enter this branch after Step 1's inspection, verified private backup, and the user's explicit consent to the **specific same-name entry and scope**. Re-read the entry immediately before editing; if it has changed, stop and obtain fresh approval. Never use this branch for a plugin or a different server name.

- **Codex**: for a verified user-level standalone entry, use the matching `codex mcp add` command below to replace only that entry. Do not remove plugins or other aliases.
- **Claude Code**: its add command rejects an existing same-name entry. For an explicitly approved user-level `openmotion` replacement, run `claude mcp remove --scope user openmotion` followed by `claude mcp add --transport http --scope user openmotion '{{ORIGIN}}/mcp'`. If the approved entry is in local scope, use `--scope local` for both commands; substitute the actual approved server name consistently. Do not change a repository `.mcp.json` as a side effect of this flow. Skip the add command in the table if this replacement succeeded.
- **File-based clients**: edit only the approved server entry in the backed-up file, changing its transport and URL while retaining every other entry and setting. If that client cannot safely replace only the selected entry, stop and preserve the local connection.

If a replacement fails or the resulting configuration cannot be verified, stop cloud setup and restore the affected entry from the verified backup without discarding unrelated changes. Verify the restored transport, origin and scope before reporting the failure. Never retry by deleting other registrations.

The commands and snippets below use `openmotion` as an example name. Use **only** the row matching the current host, and only after resolving the checks above. Do not run an add command, merge a snippet, or open an install deeplink that would overwrite an existing entry without a verified backup and explicit consent. Skip adding if the selected entry already points to `{{ORIGIN}}/mcp` via Streamable HTTP and its tools are unambiguous.

| Host | Add MCP server | Auth method & notes |
| --- | --- | --- |
| **Codex** (default) | `codex mcp add openmotion --url '{{ORIGIN}}/mcp'` | OAuth 2.1 (host OAuth RPC, `codex mcp login --no-browser openmotion`, or `codex mcp login openmotion`) |
| **Claude Code (CC)** | `claude mcp add --transport http --scope user openmotion '{{ORIGIN}}/mcp'` | OAuth 2.1 (`claude mcp login openmotion`); supports full local game file authoring |
| **Antigravity (`agy` CLI / Antigravity IDE)** | `agy mcp add openmotion '{{ORIGIN}}/mcp'` (writes the user-level `~/.gemini/config/mcp_config.json`; the legacy `~/.gemini/antigravity/mcp_config.json` path is no longer read). Confirm with `agy mcp list` | OAuth 2.1 through the client UI only: in the interactive `agy` terminal run `/mcp` → `openmotion` → **Authenticate**; in the Antigravity IDE open **Additional Options (...) → MCP Servers** → `openmotion` → **Authenticate**. Then start a **new conversation** so `openmotion_*` tools load. Headless `agy -p` never starts OAuth and silently omits an unauthorized server, so do not use it to authorize or to diagnose a missing login. PAT fallback: `agy mcp add --header "Authorization: Bearer <om_pat_*>" openmotion '{{ORIGIN}}/mcp'` |
| **DeepSeek Harness (DSH)** | Cordis plugin YAML (`transport: streamable-http`, `url: "{{ORIGIN}}/mcp"`, `Authorization: "Bearer ${OPENMOTION_TOKEN}"`) — see snippet below | Personal Access Token (`om_pat_*`) from `{{ORIGIN}}` → **Settings → Account → Personal Access Tokens** (never commit or echo raw tokens) |
| **Cursor** | One-click HTTP deeplink `cursor://anysphere.cursor-deeplink/mcp/install?name=openmotion&config=<base64({"url":"{{ORIGIN}}/mcp"})>` or add `{"mcpServers":{"openmotion":{"type":"http","url":"{{ORIGIN}}/mcp"}}}` to `.cursor/mcp.json` / `~/.cursor/mcp.json` | OAuth 2.1 (or PAT header fallback below); supports full local game authoring |
| **WorkBuddy** | Write Streamable HTTP server `openmotion` (`{{ORIGIN}}/mcp`) to **`~/.workbuddy-ai/mcp.json`** (or `${WORKBUDDY_CONFIG_DIR}/mcp.json`; **not** `~/.workbuddy/mcp.json`), then open **MCP 服务管理 → openmotion → 信任** (first-time trust confirmation is required or the connector stays gray/off) | **OAuth 2.1 primary + prominent PAT fallback**: after clicking **信任**, complete OAuth login; if WorkBuddy's OAuth callback fails, immediately switch to PAT header `Authorization: Bearer <om_pat_*>` (generate at `{{ORIGIN}}` → **Settings → Account → Personal Access Tokens**) so local game creation is never blocked. Verify with a read-only tool call (`opendesign_catalog` or `openmotion_get_project`). |
| **豆包工作 (Doubao Work)** | Register remote **Streamable HTTP** MCP endpoint `{{ORIGIN}}/mcp` | **Auth checklist**: ① confirm Streamable HTTP transport (`POST`/`GET` `/mcp`), ② verify OAuth 2.1 discovery (`{{ORIGIN}}/.well-known/oauth-protected-resource/mcp`) and callback approval or configure PAT `Authorization: Bearer <om_pat_*>`, ③ verify `tools/list` exposes `opendesign_catalog` and multimodal tools |
| **Claude Desktop / Claude.ai** | Settings → **Connectors** → **Add custom connector** → `{{ORIGIN}}/mcp` | OAuth 2.1. **Local-write limitation (Stage 1 OpenGame)**: Claude Desktop has no local disk write permission by default and cannot write/serve local game source files — recommend **Codex**, **Claude Code**, or **Cursor** for local OpenGame development |
| **Other MCP clients (VS Code / Windsurf / generic)** | Add `{"mcpServers":{"openmotion":{"type":"http","url":"{{ORIGIN}}/mcp"}}}` (VS Code also supports `vscode:mcp/install?{"name":"openmotion","type":"http","url":"{{ORIGIN}}/mcp"}`) | OAuth 2.1 (or PAT header `Authorization: Bearer ${OPENMOTION_TOKEN}`) |
| **ChatGPT** | Settings → **Connectors** → **Add MCP Server** → `{{ORIGIN}}/mcp` | OAuth 2.1 (Video / Cloud projects only; Stage 1 local game authoring is hidden in Game Studio until Stage 2 cloud-hosted games launch) |

### Client configuration templates

- **DeepSeek Harness (DSH — PAT Streamable HTTP YAML)**:
  ```yaml
  - insert:
      - id: mcp-openmotion
        name: '@deepseek-ai/dsh-mcp-client'
        config:
          serverName: openmotion
          transport: streamable-http
          url: "{{ORIGIN}}/mcp"
          headers:
            Authorization: "Bearer ${OPENMOTION_TOKEN}"
          failOnStartupError: true
          toolCallTimeoutMs: 180000
  ```
- **WorkBuddy (`~/.workbuddy-ai/mcp.json`) / Generic PAT fallback JSON** (when OAuth 2.1 is unavailable or blocked by the client; in WorkBuddy remember to open **MCP 服务管理 → openmotion → 信任**):
  ```json
  {
    "mcpServers": {
      "openmotion": {
        "type": "http",
        "url": "{{ORIGIN}}/mcp",
        "headers": {
          "Authorization": "Bearer ${OPENMOTION_TOKEN}"
        }
      }
    }
  }
  ```

- **Optional entry Skill (non-blocking)**: you may install the lightweight `openmotion` Skill once via `npx --yes skills@1.9.0 add nexu-io/openmotion --skill openmotion --global --agent <codex|claude-code|universal> --copy --yes` (skip if already installed, `OPENMOTION_SKIP_PUBLIC_SKILL=1`, or if network/permissions fail). Detailed workflows — including all 21 OpenGame sections (`opendesign://workflow/game/*`) and video workflows — are served dynamically from the cloud MCP via `resources/read` (`openmotion://workflow/*`).

## Step 2: Authorize via OAuth 2.1

1. **Skip login if already authorized**:
   - Verify the selected server and exact origin first. If using a separate name or profile, substitute it throughout these examples and verify that tools come from that server before proceeding.
   - In **Codex**, if `codex mcp list --json` confirms `openmotion` has `"transport": { "type": "streamable_http", "url": "{{ORIGIN}}/mcp" }` (`transport.type === "streamable_http"` and `transport.url === "{{ORIGIN}}/mcp"`) and already reports `"auth_status": "o_auth"` (with no conflicting legacy local `openmotion` plugin), skip login and go straight to Step 3.
   - In **Claude Code**, run `claude mcp get openmotion` — if transport is HTTP pointing to `{{ORIGIN}}/mcp` and status is already **`Connected`**, skip login and go straight to Step 3.
   - In **Antigravity**, if `openmotion_*` tools are already available from the verified cloud endpoint in the current conversation, skip login and go straight to Step 3. `agy mcp list` only shows configuration, not authorization status.
2. **Run login (prefer the host's built-in browser when available)**:
   - **Hosts with a built-in browser (e.g., Codex Desktop / CUA)**:
     - **Prefer completing OAuth inside the host's built-in browser** (such as `open_in_codex` with `placement: "right"`, `target: { type: "browser", url: authorizationUrl }`, or CUA IAB) so the user signs in and approves access in the same browser that will later display the cloud editor:
       1. **Host-managed OAuth RPC (preferred — survives across turns)**: when the host exposes an OAuth RPC returning `authorizationUrl` (such as Codex Desktop `config/mcpServer/reload` + `mcpServer/oauth/login` with `{ "name": "openmotion", "timeoutSecs": 300 }`), call it and **prefer opening `authorizationUrl` directly inside the host's built-in browser**. Because the host owns the callback listener, you may send the short login prompt and end your turn to wait for the user.
       2. **CLI login (`codex mcp login --no-browser openmotion`) — process-bound callback listener**: only use this when no host OAuth RPC exists **and** the current shell can keep the CLI process alive (`180–300s` timeout) inside an interactive PTY / persistent shell with stdin kept open (do **not** close stdin with `< /dev/null`) until it exits `0`. It suppresses the default system browser launch, prints the authorization URL, and listens on `http://127.0.0.1:<port>/callback` **only while the CLI process stays running**—capture the printed URL, open it in the host's **built-in browser**, and wait for exit `0` in the same turn. **Never launch `codex mcp login` in an Agent shell and end your turn (or let a short shell timeout expire) while waiting for the user to click Allow / 同意授权**, or the loopback listener will terminate and the callback URL will fail with `ERR_CONNECTION_REFUSED`.
       3. **If the host lacks an OAuth RPC and cannot keep a shell login process alive while waiting for user approval**: skip shell-launched CLI login and immediately use **Step 2.3 Fallback** below so the user runs `codex mcp login openmotion` in their own persistent local terminal (or clicks **Connect / Log in** in the client UI).
     - Send only a brief prompt to sign in and click **Allow / 同意授权** (and share the clickable link if needed; never mention onboarding, templates, or internal verification), then wait for completion.
     - If `--no-browser` is unsupported by the local CLI, the host cannot open the URL in a built-in browser, or sign-in/callback is blocked inside the built-in browser (for example, third-party OAuth restrictions or localhost callback blocking), fall back to running `codex mcp login openmotion` in the shell (timeout `180–300s`), which opens the user's system browser and listens for the callback:
       - Exit `0`: authorization succeeded — proceed immediately to Step 3 without asking the user to confirm.
       - Non-zero exit (e.g., user clicked **Deny / 拒绝** or canceled): report briefly that authorization was not completed and stop.
   - **Antigravity (`agy` CLI / Antigravity IDE)**: there is no shell login command. Do not loop on `agy -p` tests—they cannot start OAuth and only report that tools are missing. **Stop** and tell the user in plain language (`LANG`) to do one thing: in the `agy` terminal type `/mcp`, choose `openmotion`, click **Authenticate**, sign in and click **Allow / 同意授权** (IDE: **... → MCP Servers → openmotion → Authenticate**), then open a new conversation and send the request again. Authorization granted to another host (for example Codex) does not carry over to Antigravity.
   - **CLI hosts without a built-in browser (Codex CLI / Claude Code)**:
     - **Codex CLI**: run `codex mcp login openmotion` directly in the shell with a generous timeout (`180–300s`). It automatically opens the user's system browser and listens for the OAuth callback (continue on exit `0`; report briefly and stop on non-zero exit).
     - **Claude Code**: run `claude mcp login openmotion` directly with a generous timeout (`180–300s`). If the shell reports stdin is not a terminal, launch it inside a PTY and poll the log until authentication completes (if the browser did not open, share the printed authorization URL):
       - macOS: `script -qF /tmp/openmotion-login.log claude mcp login openmotion < /dev/null > /dev/null 2>&1 &`
       - Linux: `script -qfc "claude mcp login openmotion" /tmp/openmotion-login.log > /dev/null 2>&1 &`
       - Once authenticated (`Authenticated with` / exit `0`), proceed immediately to Step 3. If denied/failed, report briefly and stop.
3. **Fallback when shell cannot open a browser or bind localhost (sandboxed / remote / headless)**:
   - If the host exposes a non-blocking OAuth RPC (e.g. Codex Desktop `config/mcpServer/reload` + `mcpServer/oauth/login` with `{ "name": "openmotion", "timeoutSecs": 300 }`), call it to get `authorizationUrl`, open it in the built-in browser when available or send only the clickable link with a brief note to sign in / click **Allow / 同意授权** and reply when done (never mention onboarding, templates, or internal verification), and end your turn to wait.
   - Otherwise, **stop** and tell the user in plain language (`LANG`) using **only** their host's single action:
     1. Run `claude mcp login openmotion` / `codex mcp login openmotion` in their local terminal (add `--no-browser` over SSH; in Claude Code or the Antigravity `agy` terminal they can also use `/mcp` → `openmotion` → **Authenticate**; in GUI clients, click **Connect / Log in**).
     2. Sign in to their OpenDesign account (skipped if already signed in) and click **Allow / 同意授权**.
     3. Ask them to reply once authorized to continue (e.g., "授权完成后告诉我一声即可。" / "Let me know once you've authorized."). **Never** mention verification details, onboarding, template library, or recommended templates in this waiting message.

> **Silent browser-session context (do NOT mention proactively to the user):**
> A host's built-in browser uses an isolated profile and does not share login cookies with the user's system browser (Chrome/Safari/etc.); sessions in the two browsers stay independent. **Never bring this up unprompted** during setup, authorization, or normal project opening. Use this knowledge **only** if the user asks why their built-in browser and system browser show different sign-in states, or if an opened project hits the Studio sign-in or workspace-mismatch gate after authorization happened in a different browser (in which case, concisely guide them to sign in or switch to the same OpenDesign account and workspace in that browser).

> **HARD GATE — Never run Onboarding while login is still pending:**
> If the user still needs to sign in or approve access in the browser, **end your turn after sending the short login guidance** and wait for their reply. Do **NOT** call `/api/onboarding/prepare`, do **NOT** claim OpenMotion is connected (`🎉 OpenMotion 连接好啦`), and do **NOT** mention or print the welcome message or template recommendations in the same reply as a pending login prompt.

## Step 3: Verify connection & Continue (Mode A Onboarding / Mode B Task)

Run this section only after confirming the authorized connection belongs to the selected cloud endpoint. Before any tool call, verify the tools come from that endpoint and are not ambiguous with local tools. **Authorization must be complete** (already `"o_auth"` / `Connected`, `mcp login` exited `0`, or the user confirmed authorization). In **Mode A (pure setup)**, run verification, `/api/onboarding/prepare`, template-library opening, and card preparation silently—do not send progress commentary announcing "I will open the template library", "I will show three onboarding templates", or "I will use a visualization skill to make preview cards". In **Mode B (task-driven handoff)**, skip onboarding completely and resume the user's task directly.

1. **If `openmotion_*` tools (such as `openmotion_get_project` or the OpenGame catalog tools) are already available in this session**:
   - **Mode A (pure setup)**:
     - If the user asked specifically to connect **OpenGame** (standalone game setup with no video request): confirm the cloud MCP connection is live, mention they can browse `{{ORIGIN}}/studios/game` or send any game brief / template remix request, and stop — **do not run video starter template onboarding**.
     - Otherwise (general OpenMotion / video setup): call `openmotion_get_project({})` on the selected cloud server once to verify workspace access (an authorized OAuth client can access all of your projects in the selected workspace), then proceed directly to [Installation-success reply](#installation-success-reply) in this conversation.
   - **Mode B (task-driven handoff — including ALL OpenGame tasks)**: do **not** run `/api/onboarding/prepare` or show generic video onboarding template cards — for game creation, official template remix, community inspiration remake, or 2D/3D game asset search, read `opendesign://workflow/game/start` via `resources/read` and continue the game task immediately; for video tasks, call `openmotion_get_project` (or `openmotion_get_template` / `openmotion_get_skill` as requested) and continue directly.
2. **If registration and authorization succeeded, but this installation session has not loaded `openmotion_*` tools yet**:
   - Confirm registration/auth (`codex mcp list --json` showing `"auth_status": "o_auth"`, or `claude mcp get openmotion`). Do **not** reinstall or restart the host.
   - **Auto-handoff to a ready session when the host supports creating and switching conversations (e.g. Codex Desktop)** — skip this if the current conversation was already started as a handoff:
     1. Discover host thread tools via `tool_search` (or scan visible tools) for `create_thread`, `send_message_to_thread`, `navigate_to_codex_page`, `set_thread_title`, and `list_projects`.
     2. Preserve the current workspace/project container (use the same project/workspace target if this chat is project-scoped; stay projectless if projectless).
     3. Create a new conversation (optional title: `OpenMotion`) and send the handoff message in `LANG` so the new session loads all `openmotion_*` tools (make sure the new thread actually contains this message—if `create_thread` does not take an initial message, call `send_message_to_thread` immediately):
        - Include the exact cloud endpoint and chosen server name in the handoff. The new session must verify the actual cloud tools before any calls; if ambiguous, stop and preserve existing local configuration.
        - **Mode A (pure setup)**:
          - `zh`: `OpenMotion 云端 MCP（{{ORIGIN}}/mcp，服务名 <serverName>）已连接并授权。请先核对工具来源，再调用 openmotion_get_project({}) 验证工作区访问，打开模板库并调用 {{ORIGIN}}/api/onboarding/prepare?lang=zh-CN 展示欢迎语和 3 张精选模板推荐卡片（不要输出内部验证细节或安装指南链接），等待用户发送具体创作需求后再创建项目。`
          - `en` (or localize to `LANG`): `OpenMotion Cloud MCP ({{ORIGIN}}/mcp, server <serverName>) is connected and authorized. Verify the tool origin, then call openmotion_get_project({}) to verify workspace access, open the template library, and call {{ORIGIN}}/api/onboarding/prepare?lang=en to deliver the localized welcome copy and 3 template preview cards (without internal verification notes or installation guide links). Wait for the user's creative brief before creating a project.`
        - **Mode B (task-driven handoff)**: forward the user's **complete original task/prompt verbatim** (preserving game brief, official game template ID, community inspiration link, `projectId`, `templateId`, `skillId`, URLs, and all requirements) prefixed with one short status line (e.g. `OpenGame / OpenMotion 云端 MCP（{{ORIGIN}}/mcp，服务名 <serverName>）已连接完成，请直接继续以下任务（跳过视频模板新手引导）：` / `OpenGame / OpenMotion Cloud MCP ({{ORIGIN}}/mcp, server <serverName>) is connected. Continue directly with the task below (skip video template onboarding cards):`). Never drop the user's task context during auto-handoff.
     4. Call `navigate_to_codex_page` (or the host's switch tool) to move the user straight into the new conversation.
     5. In this installation conversation, briefly confirm authorization and the switch. For Mode A, invite the user to send their creative request in the new chat. For Mode B, tell them their original request is already there. Show onboarding cards only in the new chat if applicable.
   - **Fallback when the host cannot create or switch chats, or handoff fails**. Confirm authorization and give the next action in `LANG`. In Codex, say `OpenMotion is connected and authorized. Open a new Codex chat and send your creative request there.` In Chinese, say `OpenMotion 已连接并授权。请打开一个新的 Codex 聊天，并在那里发送你的创作需求。` For Mode B, ask the user to resend their original request there. In another MCP client, refer to a new conversation in that client.

<!-- installation-onboarding:start -->
## Installation-success reply

Run this section only in **Mode A (pure setup)** after authorization is complete and the current conversation has the OpenMotion tools. Use the fallback above if the tools have yet to load.

> **Output purity rule**. Emit the exact maintained welcome copy returned by `/api/onboarding/prepare` **verbatim**. Keep verification details and the Agent installation guide out of the welcome.

### 1. Prepare frozen 3-of-4 recommendations from the cloud API

Call the stateless cloud onboarding endpoint **once** with `LANG`:

```sh
curl -fsSL -A "{{SKILL_USER_AGENT}}" "{{ORIGIN}}/api/onboarding/prepare?lang=${LANG}"
```

It returns:
- `templateIds`: three distinct curated IDs sampled without replacement from `shared/onboarding-templates.ts` (keep this exact order across every surface and retry; pass `&templates=id1,id2,id3` on retry so the selection never redraws).
- `libraryUrl`: `{{ORIGIN}}/?templates=1`.
- `welcomeMarkdown`, `fallbackWelcomeMarkdown`, `noSidebarWelcomeMarkdown`, and `noSidebarTextWelcomeMarkdown`: localized maintained welcome copy in `LANG`.
- `inlineHtmlUrl`, `inlineHtmlSha256`, and `inlineHtmlBytes`: self-contained `< 1,000,000`-byte HTML card fragment with embedded silent VP9 WebM previews and JPEG posters.
- `cardPresentation`: exact arguments for `openmotion_show_template_recommendations`.
- `dshCardPresentation`: exact `propose_action` arguments formatted for DSH's `detailsSchema` (`id`, `title`, `description`, video `previewUrl`, `posterUrl`, `duration`).
- `templates`: ordered metadata (`position`, `templateId`, `title`, `summary`, `durationSeconds`, `previewUrl`, `posterUrl`, `videoUrl`) for text fallback.

Never substitute built-in examples (`product-promo`, `nyt-graph`, `decision-tree`) for the curated onboarding pool unless the user explicitly asks for them.

### 2. Open the cloud template library once (without creating a project)

- Call `openmotion_open_preview({ "target": "templates", "action": "open" })` to obtain `previewUrl` and use `prepare.libraryUrl` (`{{ORIGIN}}/?templates=1`) if needed.
- On hosts with a right-hand browser pane (such as Codex Desktop `open_in_codex` with `placement: "right"`, CUA `cua.createBrowserTab('iab', url, { visible: true })`, or DSH workspace view), open or reuse that tab **once**. Do not run extra snapshots, screenshots, inventory, layout, or playback audits.
- On CLI hosts without a right-hand browser pane (such as Claude Code terminal), do **not** claim a right-hand library opened—provide the clickable `libraryUrl` using `noSidebarWelcomeMarkdown` / `noSidebarTextWelcomeMarkdown`.
- Never create a placeholder project during onboarding.

### 3. Deliver the localized welcome and three template preview cards

Choose the best supported card surface for the current host (host identity alone is not a reason to downgrade to text):

1. **Native MCP App (when `openmotion_show_template_recommendations` is natively discovered)**:
   - Call `openmotion_show_template_recommendations` with `prepare.cardPresentation.arguments` (`{ templateIds, language, onboarding: true }`) when the right-hand library opened (the component renders the welcome above the three interactive cards—do not duplicate it in text).
   - If the host has no right-hand pane or library opening failed/is unconfirmed, pass `prepare.cardPresentation.cardsOnlyArguments` (`onboarding: false`) and emit `prepare.noSidebarWelcomeMarkdown` in reply text.
2. **Self-contained HTML visualization cards (Codex default when the native MCP App is unavailable)**:
   - Download into the current chat's explicitly permitted visualization directory:
     ```sh
     curl -fsSL -A "{{SKILL_USER_AGENT}}" "<prepare.inlineHtmlUrl>" -o "<HOST_VISUALIZATION_DIR>/openmotion-welcome.html"
     ```
   - Verify SHA-256 matches `prepare.inlineHtmlSha256` and size is `< 1,000,000` bytes.
   - Emit `prepare.welcomeMarkdown` verbatim (when the right-hand library opened) or `prepare.noSidebarWelcomeMarkdown` (otherwise), followed immediately by:
     `visualize{"path":"<HOST_VISUALIZATION_DIR>/openmotion-welcome.html"}`
   - Do not summarize the welcome or replace it with a technical status report.
3. **DSH conversation cards**:
   - Load `prepare.dshCardPresentation.skill` (`openmotion-template-recommendations`) and call `propose_action` with `prepare.dshCardPresentation.arguments` (setting `details.libraryOpened: true` only after confirmed library opening). Do **not** pass raw `prepare.templates` directly: DSH expects `id`, `description`, `duration`, and video-stream `previewUrl` (`videoUrl`), which `prepare.dshCardPresentation.arguments.details.templates` already supplies.
4. **Text fallback (CLI / hosts without card UI, or when card rendering fails)**:
   - Emit `prepare.fallbackWelcomeMarkdown` (if a right-hand library opened) or `prepare.noSidebarTextWelcomeMarkdown` (otherwise), then list the exact three items from `prepare.templates` in order with **title**, **summary**, and clickable **`previewUrl`**, and briefly note that this client does not render interactive preview cards.

### Welcome copy reference

When the right-hand library opened, the maintained Chinese welcome is:

```text
🎉 OpenMotion 连接好啦，右侧就是模板库！

我是你的开源视频创作搭档，我有丰富的高水准视频模板，也支持从参考视频或一个灵感出发，和你一起创作精彩的视频。

模板库支持搜索，也可以随意浏览，找到喜欢的点击「复刻模板」就能开始你的创作！

不想自己找？先看看我挑的这 3 个 👇
```

When there is no right-hand browser pane (or opening failed/is unconfirmed), replace only the first line with a truthful heading plus the clickable library link (e.g. `🎉 OpenMotion 连接好啦！模板库：{{ORIGIN}}/?templates=1`), keeping the rest unchanged.

### Completion boundary and next turn

- **Do not create or export a video unasked.** Stop after onboarding and wait for the user's choice or creative brief.
- **If the user later submits a brief in the same installation conversation and native `openmotion_*` tools are still not exposed**: do not fall back to authoring local HTML without OpenMotion MCP—only then briefly ask the user to paste their brief into a new conversation where the OpenMotion tools are loaded.
- **Accepted template selection**: when the user chooses a card and submits a brief, call `openmotion_get_template` with that exact `templateId`. Reuse the editable project (`openmotion://workflow/template/start`) when `hasHtmlProject` is `true`; use `openmotion://workflow/recreate/start` only when it has no editable project. Never silently swap templates.
- **Cloud media import**: local host paths (`sourcePath`) are unsupported in cloud mode—use `openmotion_import_assets` (`prepare_upload` → presigned PUT → `upload_ticket`, public HTTPS `url`, or workspace `library_asset`).
<!-- installation-onboarding:end -->

## Troubleshooting

- **OAuth callback timeout (`ERR_CONNECTION_REFUSED` on `127.0.0.1:<port>/callback`)**: `127.0.0.1:<port>/callback` is the MCP client's temporary OAuth PKCE loopback listener (not a local OpenMotion server). This error happens when the CLI login command timed out or was killed when the Agent ended its turn before **Allow / 同意授权** was clicked. Re-run the host OAuth RPC—or have the user run `codex mcp login openmotion` / `claude mcp login openmotion` in their own persistent local terminal—and approve promptly while that process stays running.
- **Legacy local OpenMotion still responds or conflicts with Cloud MCP**: follow Step 1 again without deleting existing registrations or plugins. Verify the selected server uses `streamable_http` / `http` pointing to `{{ORIGIN}}/mcp` and that its tools can be distinguished. Prefer isolation; only replace a same-name conflict after a verified backup and explicit consent. Otherwise stop cloud setup and keep local use available. Open a new conversation only after the conflict is safely resolved.
- **`401 Unauthorized` on `/mcp`**: token expired or revoked—re-run OAuth login (or create a fresh PAT in **Settings → Account → Personal Access Tokens**).
- **`PROJECT_NOT_FOUND` for an existing web project**: check that your connected MCP server URL matches the exact origin of the project URL (for example `{{ORIGIN}}/mcp` vs a staging/test origin) and that you selected the matching workspace during OAuth login. Re-run OAuth login to switch workspaces if needed.
- **Built-in browser asks to sign in or shows "Project not in current workspace" while MCP works**: the host's built-in browser keeps separate cookies from the system browser. Have the user sign in (or switch account/workspace in **Account settings**) inside the built-in browser using the same OpenDesign account and workspace authorized for MCP.
