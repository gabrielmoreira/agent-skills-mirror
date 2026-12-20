---
name: linux-file-search
description: Find files and content on Linux (find, locate, fd, ripgrep/ag, by name/size/time/type, safe deletion patterns). Use when the user asks "find files named X", "search for text in files", "find large/old files", or needs find/rg commands.
metadata:
  namespace: linux
  topic: file-search
---

# Linux File Search

The right tool for the job: `find` for filesystem predicates, `rg`/`grep -r` for content, `fd`/`locate` for speed. Output **only** the Markdown with exact commands.

## Format

```markdown
## Find: <what>

**By name/pattern**
```bash
find /path -name '*.log' -type f
fd <pattern> /path            # faster, respects .gitignore (ripgrep ecosystem)
```

**By size / age / type**
```bash
find /path -type f -size +500M
find /path -type f -mtime +30          # older than 30 days
find /path -type f -mmin -60           # modified in the last hour
```

**By content**
```bash
rg -n 'pattern' /path                  # ripgrep: fast, smart defaults
rg -n -i 'pattern' --type-add 'cfg:*.{conf,ini}' -t cfg /path
grep -rn 'pattern' /path --include='*.conf'
```

**Act on results safely**
```bash
find /path -name '*.tmp' -print        # ALWAYS preview with -print first
find /path -name '*.tmp' -delete       # only after reviewing the list
```

**Verify:** `<count command>` — <expected count>
```

## Rules

- **Preview before acting:** `-print` (or pipe to `less`/`head`) before any `-delete`/`-exec rm`. State this explicitly every time.
- **Right tool:** `find` for name/size/time/type predicates; `rg` for content (respects `.gitignore`, binary-aware); `fd` for interactive name search; `locate` only when the db is fresh (`sudo updatedb`).
- **Quote patterns** and escape globs correctly (`-name '*.log'`, not `-name *.log` — the shell expands the latter).
- **Scope the search:** start at the narrowest path; `-xdev` to stay on one filesystem; prune noisy dirs (`-path ./node_modules -prune -o`).
- **Permissions:** `2>/dev/null` hides noise but also hides real errors — use it knowingly and say so.
- Exact commands with expected counts. No invented paths/patterns — `<TODO>` placeholders.
