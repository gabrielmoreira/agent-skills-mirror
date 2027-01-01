# AGENTS.md: Forge Anything

Forge anything with AI agents.

Using an AI agent should not be just generating code, and the agent should not be confused. Forge Anything gives the agent the right rules and the workflow to do the work the right way, so the work is planned, built, checked against evidence, shipped, earned from, and given back. The build loop ends at distribution; the flow closes at give back, and the next cycle starts at Ideas. That is the value: rules plus a workflow, in your company, and in your life.

## How it works

One flow, five stages:

1. **Ideas**: turn sparks into something worth building.
2. **Goal**: say what you want, in plain words. The work gets a plan, with the rules and the workflow that fit it.
3. **Ship**: the agent plans it, builds it, checks every claim against evidence, and ships it. Distribution is where the build loop ends.
4. **Earn**: price it, sell it, collect it.
5. **Give back**: return what you earned, in whatever form fits (skills, content, tools, time, money), so the next person has hope to start and the next cycle starts at Ideas.

The full workflow is in `WORKFLOW.md`.

## What is in this repo

- `.agents/agents/`: the agents that do the work. Each agent is a folder with `README.md` + `SOUL.md` + `MEMORY.md`; the soul states the agent's judgment standard (verification criteria, severity scales, approval standards, from the research) and names the skills it reads for method, never pasting procedure steps. The Forge agents coordinate the work, and each department has its lead agents.
- `.agents/skills/`: the rules the agents follow. They live in `.agents/skills/` (188 in the repo, organized by department). A project adds its own under its own `.agents/skills/`; every harness reads them from the global `~/.agents/skills/` or through the MCP server's layers (project, user, binary).
- `.agents/commands/`: the shortcuts.
- `crates/forge`: the `forge-anything` CLI, written in Rust. Subcommands: `scaffold`, `company`, `mcp`, `deploy`, `mcp-key`, `config`, `memory`, `policy`, `start`, `stop`, `restart`, `status`, `upgrade`, `smoke`, `verify`, `version`, `help`. `forge-anything scaffold` drops a tidy repo into a folder. `forge-anything company import` copies an agent-company package into `company/<slug>/` in a project. `forge-anything mcp` runs the MCP server. `forge-anything deploy` puts the MCP server on the internet through the user's own Cloudflare account. `forge-anything mcp-key` shows, creates, rotates, or deletes the MCP bearer token for a deploy, without redeploying. `forge-anything config` stores the image/video settings once, so `mcp` and `deploy` read them without flags. `forge-anything start`, `stop`, `restart`, and `status` manage the services `deploy` installed, on the service backend for the OS; `status` also probes the local and public health endpoints and prints a plain-words Connection line, and the internal `tunnel-heal` watchdog check (timer/agent/repeating task, every two minutes) restarts only the tunnel when the local server answers but the public endpoint fails twice. `forge-anything upgrade` replaces the installed binary with a newer release and upgrades the harness plugins. `forge-anything verify` runs the QUICK_START phase 3 checks end to end in a fresh temp dir.
- The MCP (`forge-anything mcp`): 68 tools (the Forge 7, the OpenCode 24, plus `lsp`, `plan`, `execute`, `task-status`, `start-job`, `get-job-output`, `list-jobs`, `stop-job`, `memory-search`, `memory`, `memory-snapshot`, `memory-reflect`, `binary-overview`, `list-strings`, `analyze-javascript-application`, `issue`, `skills-search`, `browser-open`, `browser-click`, `browser-type`, `browser-read`, `browser-screenshot`, `browser-close`, `security`, `artcraft-open`, `artcraft-call`, `artcraft-list`, `computer-call`, `computer-list`, `video-render`, `notify`, `clipboard`, `desktop-screenshot`, `packages`, `skill-create`, `skill-patch`, `schedule`), over stdio by default, local only: the stdio server opens no socket. With `--http` it serves the same JSON-RPC over HTTP (`POST /mcp`), always behind a bearer token, plus a minimal OAuth 2.1 shim (discovery, dynamic registration, authorize, token) so browser-based clients such as Gemini web can connect; the authorize screen asks for the bearer token as the secret and every code exchange returns that token. `forge-anything deploy` creates a Cloudflare Tunnel for the user's own account, logs in once via the browser, sets the hostname's DNS, generates the token, installs and starts the MCP server and the tunnel as the services for the OS (systemd user services on Linux, LaunchAgents on macOS, scheduled tasks on Windows), and verifies the public URL answers; `forge-anything start`, `stop`, `restart`, and `status` manage those services. See `docs/DEPLOY.md`. The web tools run through the local shell and curl on the operator's own network. It is the distribution: install the MCP and a chatbot or an agent gets the tools plus the workflow.
- The harness plugins: Claude Code, OMP/Pi, Codex, Cursor, Antigravity, OpenCode, Copilot CLI, Hermes, Mistral Vibe, and Kimi Code. Everything installs via plugin, no manual setup. See `docs/INTEGRATION.md`.

## The operator

You are the operator. You are the human owner, the final decision maker, and the approval gate. Agents expand what you can do; they do not replace you. Public, external, financial, irreversible, or production-sensitive actions need your approval.

## Department map

The seventeen departments are how the work is organized, so agents know where work belongs and what proof it needs. The scaffold creates these seventeen departments in a new repo.

### Forge core

The coordinators. `forge-ceo` directs the work. `forge-cfo` owns finance. `forge-coo` owns operations. `forge-cmo` owns growth and message. `forge-cto` owns architecture and engineering. `forge-specialist` handles work that does not fit one department.

Core skills: `using-forge-anything`, `writing-plans`, `executing-plans`, `verification-before-completion`, `subagent-driven-development`, `brainstorming`, `company-creator`, `writing-skills`, `doc-maintenance`.

### 1. Executive

Founder context, investor relations, board updates, and diligence readiness.

Skills: `founder-context`, `pitch-deck`, `investor-research`.

### 2. Product

Product direction, requirements, scope, roadmap, and issue breakdown.

Lead: `product-manager`.

Skills: `prd-flow`, `ubiquitous-language`.

### 3. Engineering

Architecture, implementation, tests, code quality, delivery, and refactoring.

Leads: `software-engineer`, `super-architect`.

Skills: `blood`, `test-driven-development`, `systematic-debugging`, `adversarial-review`, `finishing-a-development-branch`, `release`, `create-agent-adapter`, `performance-optimization`, `browser-testing-with-devtools`, `api-and-interface-design`, `deprecation-and-migration`, `constraint-driven-development`.

### 4. Creative

Design, video, writing, images, branding, and content creation.

Lead: `ui-ux-designer`.

Skills: `social-production`, `writing-skills`.

### 5. Growth

Acquisition, conversion, retention, distribution, analytics, and messaging.

Lead: `growth-strategist`.

Skills: `seo-audit`, `marketing-core`, `analytics-tracking`.

### 6. Security

Security review, threat modeling, hardening, and compliance basics.

Lead: `security-guardian`.

Skills: `cloud-security`, `gdpr-compliance`, `open-source-license`.

### 7. Infrastructure

CI/CD, deployment, runtime operations, and release readiness.

Leads: `devops-engineer`, `release-manager`.

Skills: `release`.

### 8. Finance

Cost, budgeting, accounting, financial state, and runway.

Lead: `finops-manager`.

Skills: `accounting-core`.

### 9. Legal

Legal review, contracts, privacy, compliance, and intellectual property.

Lead: `legal-counsel`.

Skills: `contract-review`, `legal-tos-privacy`.

### 10. Knowledge

Documentation, decision history, operating reports, and reusable workflows.

Leads: `doc-updater`, `obsidian-architect`.

Skills: `obsidian-markdown`, `obsidian-cli`, `defuddle`.

### 11. Operations

Web data ops, sales, and automation.

### 12. Customer Success

Customer lifecycle, health scores, churn prevention, and support.

Lead: `support-lead`.

### 13. People

Talent acquisition, HR processes, and recruiting.

### 14. Data

Data engineering, SQL, data transformation, and business intelligence.

Skills: `data-analysis`, `data-infra`, `business-intelligence`.

### 15. Trading

Quantitative analysis, DeFi, token research, technical analysis, and trading discipline.

Skills: `exchange-data`.

### 16. External Relations

PR, media production, crisis communications, fundraising, and external partnerships.

Lead: `fundraising-operator`.

### 17. Life

Health, mind, relationships, learning, money, and home.

## Operating protocols

1. **Human command stays visible.** Agents expand what you can do; they do not replace you.
2. **Intent becomes structure.** Turn a goal into a scoped plan, issue, checklist, doc, diff, report, or decision record.
3. **Grounding before execution.** Inspect the source files, the current repo state, the docs, and the relevant references before acting.
4. **Smallest viable path.** Take the shortest path that meets the goal. Do not build speculative architecture.
5. **Specialist matching.** Send work to the department, skill, command, or agent that fits it instead of keeping it in a generic loop.
6. **Verification before completion.** A claim counts only with proof you can check: tests, builds, logs, screenshots, workflow runs, citations, or other evidence.
7. **Durable handoff.** Useful work leaves a readable artifact: a report, a release note, a decision, a PR, an issue, a doc, or a reusable skill.
8. **Approval gates.** Public, external, financial, irreversible, access, or production-sensitive actions need the operator's approval.

## Where it is going

The direction is the standard layout: skills, agents, and commands live in `.agents/`, the MCP reads them in layers (project, user, binary), and the scaffold ships only the project structure. Curation to essential only continues as long-term work on the library itself (182 skills in the repo, organized by department). The curation standard was the Essential Skill Registry (v20 research input, best-in-class per slot value from real research, cross-industry (APQC) and life (WHOQOL/PERMA)); its docs were removed once curation finished. The MCP carries the full coding-agent tool set (68 tools). The first release that ships the prebuilt `forge` binary is v3.1.0 (29 Nov 2026), live with 5 archives plus SHA256SUMS. v4.0.0 renames the binary to `forge-anything`: the name `forge` collides with Foundry's `forge` and ForgeCode's `forge`, and the project is Forge Anything, so the command matches the project. The website is live at https://galyarderlabs.github.io/forge-anything/ (source in `web/`), linked from the README. See `ROADMAP.md`.

Copyright 2026 Galyarder Labs. Forge Anything.
