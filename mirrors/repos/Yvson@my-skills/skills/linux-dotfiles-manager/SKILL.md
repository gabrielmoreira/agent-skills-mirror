---
name: linux-dotfiles-manager
description: Manage dotfiles with a bare git repo or symlinks (init, install script, secrets exclusion, multi-machine sync). Use when the user asks "manage my dotfiles", "dotfiles repo setup", "sync config across machines", or needs a dotfiles workflow.
metadata:
  namespace: linux
  topic: dotfiles-manager
---

# Linux Dotfiles Manager

Version-controlled home config that installs identically on any machine. Output **only** the Markdown setup with exact commands.

## Format

```markdown
## Dotfiles: <bare-repo | symlink farm> — <repo URL/path>

**Bare-repo setup (recommended)**
```bash
git init --bare ~/.dotfiles
alias dotfiles='/usr/bin/git --git-dir=$HOME/.dotfiles --work-tree=$HOME'
dotfiles config --local status.showUntrackedFiles no
dotfiles add ~/.bashrc ~/.config/<app>
dotfiles commit -m "Add <config>"
dotfiles remote add origin <repo-url> && dotfiles push -u origin main
```

**Install on a new machine**
```bash
git clone --bare <repo-url> ~/.dotfiles
alias dotfiles='/usr/bin/git --git-dir=$HOME/.dotfiles --work-tree=$HOME'
dotfiles checkout -f        # -f overwrites conflicting files (back up first!)
```

**Secrets rule:** never commit tokens/keys — keep them in `~/.config/<app>/local` (gitignored) sourced conditionally, or a password manager.

**Sync:** `dotfiles add -u && dotfiles commit -m "..." && dotfiles push`
**Verify:** `dotfiles status` clean + fresh-shell smoke test
```

## Rules

- **Bare repo over symlink farm** for whole-home tracking (no per-file links to maintain); symlinks fine for a single config dir — state the trade-off in one line.
- **Back up before first checkout** (`-f` overwrites): `mkdir -p ~/.dotfiles-backup && cp` conflicting files first. State this gate explicitly.
- **Secrets never committed:** tokens, keys, and machine-local overrides stay out (`.gitignore` + local-include pattern). Flag any secret found in tracked files as a must-rotate finding.
- **Alias is session-local:** show how to persist it (`~/.bashrc`) without breaking the bootstrap (alias defined after clone).
- **Machine differences** via conditional includes (`[ -f ~/.bashrc.local ] && source ...`), not branches per machine.
- Exact commands with verification. No invented repo URLs, paths, or secrets — `<TODO>` placeholders.
