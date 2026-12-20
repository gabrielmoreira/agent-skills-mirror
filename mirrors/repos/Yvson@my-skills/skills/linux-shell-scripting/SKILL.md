---
name: linux-shell-scripting
description: Write safe, idiomatic bash scripts (strict mode, quoting, error handling, functions, argument parsing) for automation tasks. Use when the user asks to "write a bash script", "automate X in shell", "script to...", or needs a reusable shell snippet.
metadata:
  namespace: linux
  topic: shell-scripting
---

# Linux Shell Scripting

Write scripts that fail loudly, quote correctly, and are safe to re-run. Output **only** the script (plus a 2–3 line usage note).

## Script skeleton

```bash
#!/usr/bin/env bash
set -euo pipefail

# <one-line purpose>
# Usage: ./script.sh [--flag value] <arg>

log() { printf '%s\n' "$*" >&2; }
die() { log "ERROR: $*"; exit 1; }

main() {
  local target="${1:?usage: $0 <target>}"
  [[ -e "$target" ]] || die "not found: $target"
  # ... work ...
}

main "$@"
```

## Rules

- **Strict mode always:** `set -euo pipefail` (errexit, nounset, pipefail). Explain any deliberate deviation.
- **Quote every expansion** (`"$var"`, `"$@"`, `"$(...)"`). Unquoted variables are the #1 shell bug — never emit them.
- **Fail with messages:** `die()`/explicit checks for missing args, files, and commands (`command -v`). No silent failures, no `|| true` hiding errors.
- **Idempotent by default:** safe to re-run (mkdir -p, overwrite only with intent, temp files via `mktemp -d` + `trap` cleanup).
- **No `eval`, no `curl | bash`, no parsing `ls`** (use globs/arrays/`find -print0`). Flag these when the user requests them and offer the safe form.
- **Portability:** prefer POSIX-ish constructs or state `bash` explicitly in the shebang; avoid GNU-only flags when the target may be BSD/macOS (note the difference).
- Usage comment at the top; `main "$@"` guard so the script is source-safe when appropriate.
- Test mentally for empty vars, spaces in paths, and missing tools. No invented paths/commands — `<TODO>` placeholders.
