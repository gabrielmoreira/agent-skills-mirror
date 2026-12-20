---
name: linux-disk-usage
description: Find what is consuming disk space and reclaim it safely (df/du/ncdu, large files, caches, journal, deleted-but-open files). Use when the user asks "disk full", "what is taking space", "free up space", or a filesystem is at 100%.
metadata:
  namespace: linux
  topic: disk-usage
---

# Linux Disk Usage

Locate the space hogs, then reclaim them in risk order. Output **only** the Markdown plan with exact commands.

## Format

```markdown
## Disk full: <mount> at <NN>%

**Overview**
```bash
df -h <mount>          # usage per filesystem
sudo du -xhd1 <mount>  # top-level dirs on this fs only (-x avoids other mounts)
```

**Biggest consumers**
```bash
sudo du -xhd1 /var | sort -hr | head -20
find / -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr | head -20
```

**Safe to reclaim (in order)**
1. `<command>` — <what it frees, risk: none/low>
2. `<command>` — <what it frees, risk: low>

**Check before deleting**
- Deleted-but-open files: `sudo lsof +L1` — <restart the holding service to free>
- Journal: `journalctl --disk-usage` → `sudo journalctl --vacuum-size=200M`

**Verify:** `df -h <mount>` — <expected free space>
```

## Rules

- **Measure before deleting.** Always start with `df` + `du`/`ncdu` evidence; never guess the culprit.
- **Risk-ordered cleanup:** caches, journals, package caches, temp files first; user data and databases last (and only with explicit confirmation).
- **Exact commands with expected effect** ("frees ~X, risk: none"). Flag anything that needs `sudo` and why.
- **Deleted-but-open files** (`lsof +L1`) are the classic "freed nothing" trap — always check when `du` and `df` disagree.
- **Never suggest** `rm -rf` on system paths, truncating live logs/databases, or deleting `/var/lib` contents blindly.
- No invented sizes or paths — `<TODO: run ...>` when evidence is missing. Keep it to ~1 page.
