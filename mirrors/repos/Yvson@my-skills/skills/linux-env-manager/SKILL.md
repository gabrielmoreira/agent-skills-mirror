---
name: linux-env-manager
description: Manage environment variables on Linux (export, .env files, direnv, shell profiles, systemd Environment=, secrets hygiene). Use when the user asks "set environment variable", "load .env", "persist env var", "direnv setup", or needs env configuration.
metadata:
  namespace: linux
  topic: env-manager
---

# Linux Env Manager

The right scope for each variable: session, shell profile, project direnv, or service unit. Output **only** the Markdown with exact commands/config.

## Format

```markdown
## Task: <set/load/persist> — <scope>

**Session only**
```bash
export NAME=value
env | grep ^NAME=        # verify
```

**Shell profile (every new shell)**
```bash
echo 'export NAME=value' >> ~/.bashrc   # or ~/.zshrc / ~/.profile (login shells)
exec $SHELL -l                          # or open a new terminal
```

**Per-project (direnv — recommended for projects)**
```bash
# .envrc in the project root (commit the template, never real secrets)
export NAME=value
direnv allow                              # activate for this directory
```

**Systemd service**
```ini
[Service]
Environment=NAME=value
EnvironmentFile=/etc/<app>/<app>.env      # mode 600, owned by the service user
```

**Secrets hygiene**
- `.env` in `.gitignore`; commit `.env.example` with names + dummy values only
- Never `echo $SECRET` in logs/scripts; load from a vault/secret manager in prod

**Verify:** `printenv NAME` — <expected value or "set (redacted)">
```

## Rules

- **Scope first:** session (`export`) vs profile (every shell) vs direnv (per-project) vs systemd (`EnvironmentFile`). Pick by lifetime/audience and say why.
- **Login vs interactive shells:** `~/.profile` (login) vs `~/.bashrc` (interactive) — variables needed by non-interactive shells (cron, systemd) belong in direnv/service env, not rc files. State this trap explicitly.
- **Secrets never committed or printed:** `.env` gitignored, `.env.example` committed, values redacted in verification output. Flag any secret already in git as rotate-immediately.
- **Quoting:** values with spaces/specials quoted; `direnv` `.envrc` is bash — same quoting rules.
- Exact commands/config with verification. No invented variable names, paths, or values — `<TODO>` placeholders.
