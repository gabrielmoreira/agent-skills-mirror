---
name: buzz-agent-site-push
description: >-
  Lets Buzz agents ship AI Studio Dash changes to production by pushing to
  GitHub main, which Vercel deploys. Use when a Buzz agent should update the
  live site, deploy dash changes, or push completed work to aistudiodash.
category: cloud
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Buzz agent: push to AI Studio Dash

## How production updates work

```text
Buzz agent edit → git commit → git push origin main
  → GitHub SDF-01/daf-ai-studio-dash
  → Vercel project weasel-werx/aistudiodash
  → https://aistudiodash.vercel.app
```

No separate Vercel deploy step. Pushing `main` is the production publish path.

## One-time human setup (required before agents can push)

1. In Builderlab, open **Connections** and connect **GitHub**.
2. Grant that GitHub account **write** access to `SDF-01/daf-ai-studio-dash` (org membership, collaborator, or fine-grained PAT with contents:write on that repo).
3. Confirm sign-in and repository access are both complete (Buzz treats those as separate checks).
4. Clone or open this repo in the agent workspace:

```text
https://github.com/SDF-01/daf-ai-studio-dash.git
```

5. Tell the agent: work in this repo and push completed site changes to `main`.

## Agent workflow after setup

1. Read `.cursor/project-connections.md`.
2. Make the requested code or content change in this repository only.
3. Run available checks:

```bash
npm run typecheck
npm run test
npm run lint
```

4. Stage only related files. Never stage `.env`, `.env.local`, keys, tokens, or credentials.
5. Commit with a conventional message.
6. Push:

```bash
git push origin main
```

7. Report: branch, commit hash, that Vercel will deploy production from `main`, and production URL `https://aistudiodash.vercel.app`.

## Safety

- Do not force push.
- Do not skip hooks unless a human explicitly asks.
- Do not amend commits already on the remote.
- Do not push unrelated local changes.
- Do not put secrets in commits, chat, or commander notes.
- Prefer feature branches and PRs when the human asks for review first; otherwise `main` is the configured production path.

## Related

- Auto-push skill: `.cursor/skills/auto-push-github/SKILL.md`
- Drive / Studio HQ weekly sweep: `.cursor/skills/studio-hq-weekly-sweep/SKILL.md`
