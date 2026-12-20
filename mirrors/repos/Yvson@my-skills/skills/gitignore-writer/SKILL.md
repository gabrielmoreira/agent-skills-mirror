---
name: gitignore-writer
description: Write a .gitignore (and global excludes) for a language/framework/stack — dependencies, builds, IDEs, OS files, env/secrets — grounded in the actual repo. Use when the user asks for a ".gitignore", "what to ignore", "stop committing node_modules", or a repo keeps tracking junk files.
metadata:
  namespace: git
  topic: gitignore-writer
---

# Gitignore Writer

Ignore build output and secrets; never ignore source. Ground patterns in the actual repo (manifests, existing tracked files). Output **only** the `.gitignore` content (plus a 2–3 line note).

## Template

```gitignore
# Dependencies
node_modules/

# Builds
dist/
build/
target/
bin/
obj/

# Env / secrets (never commit)
.env
.env.*
!.env.example

# OS / editor
.DS_Store
.idea/
.vscode/
*.swp
```

## Rules

- **Secrets first:** `.env*` (except `.env.example`), key files (`*.pem`, `*.key`), credential stores. If a secret is already tracked, flag it for rotation + `git rm --cached` — ignoring alone does not untrack it.
- **Stack-accurate patterns:** read manifests (`package.json`, `pyproject.toml`, `*.csproj`, `pom.xml`) and list only that stack's artifacts (e.g. `__pycache__/`, `.venv/`, `target/`). No kitchen-sink copies of every language.
- **Negations deliberate:** `!.env.example`, `!keep/` — every `!` needs a reason in a comment.
- **Check tracked files:** `git ls-files` for already-tracked junk; propose `git rm -r --cached` steps instead of pretending `.gitignore` fixes history.
- **Global vs local:** machine/OS noise (`~/.config/git/ignore`) vs project patterns (`.gitignore`) — put each in the right file, say which.
- No invented paths/frameworks — `<TODO>` placeholders. Verify with `git check-ignore -v <path>` examples.
