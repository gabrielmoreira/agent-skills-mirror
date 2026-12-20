---
name: linux-aliases-cheatsheet
description: Create or extend shell aliases and functions (navigation, git, docker, safety wrappers) with a portable rc snippet. Use when the user asks "useful aliases", "alias cheatsheet", "shortcuts for...", or wants shell productivity snippets.
metadata:
  namespace: linux
  topic: aliases-cheatsheet
---

# Linux Aliases Cheatsheet

Practical aliases/functions grouped by job, safe by default. Output **only** the Markdown with the rc snippet.

## Format

```markdown
## Aliases: <theme — navigation | git | docker | safety | …>

**Add to:** `<~/.bashrc | ~/.zshrc>` (or `~/.aliases` sourced from it)

```bash
# Navigation
alias ..='cd ..'
alias ...='cd ../..'
alias ll='ls -alF --color=auto'

# Safety (confirm before destructive ops)
alias rm='rm -i'
alias cp='cp -i'
alias mv='mv -i'

# Git
alias gs='git status -sb'
alias gl='git log --oneline --graph --decorate -20'
alias gd='git diff'
```

**Functions (when an alias is not enough)**
```bash
mkcd() { mkdir -p -- "$1" && cd -- "$1"; }
```

**Apply + verify:** `source ~/.bashrc && type ll` — <expected output>
**Remove:** <delete the lines / `unalias <name>` for the session>
```

## Rules

- **Safety aliases are opt-in and labeled:** `rm -i`/`cp -i` prevent accidents but annoy in scripts — note they affect interactive shells only, never scripts (aliases don't expand there).
- **No destructive defaults:** never alias `rm -rf`, `git reset --hard`, or `docker system prune` to short keys without an explicit warning. Prefer functions with confirmation for dangerous ops.
- **Portability:** GNU flags (`--color=auto`, `ls -F`) vs BSD/macOS differences noted in one line when relevant; `alias` syntax is POSIX-safe, functions preferred for anything with logic.
- **Group by job** (navigation, git, docker, safety, network) with a comment header per group; keep the total list maintainable (~20–30, not 200).
- **Verify with `type <alias>`** after sourcing; show how to remove (`unalias` / delete lines).
- Exact snippets. No invented commands/flags — `<TODO>` placeholders.
