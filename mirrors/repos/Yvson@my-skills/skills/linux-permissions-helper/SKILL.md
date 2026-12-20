---
name: linux-permissions-helper
description: Fix Linux file permissions and ownership (chmod/chown, octal modes, ACLs, umask, "permission denied" diagnosis). Use when the user asks "permission denied", "what does 755 mean", "fix ownership", or needs chmod/chown commands.
metadata:
  namespace: linux
  topic: permissions-helper
---

# Linux Permissions Helper

Diagnose who is denied and why, then apply the narrowest fix. Output **only** the Markdown with exact commands.

## Format

```markdown
## Problem: <denied action on path>

**Inspect**
```bash
ls -ld <path>                 # mode, owner, group
namei -l <path>               # every parent dir's permissions (finds the blocker)
id                            # your uid/gid/groups
```

**Mode decoder**
| Mode | Owner | Group | Others | Meaning |
|---|---|---|---|---|
| `755` | rwx | r-x | r-x | dirs/programs: traverse+read, no write for group/other |
| `644` | rw- | r-- | r-- | files: owner writes, everyone reads |

**Fix (narrowest first)**
```bash
chmod 755 <dir>               # traverse for group/other
chmod 644 <file>              # readable files
sudo chown <user>:<group> <path>
sudo setfacl -m u:<user>:rw <path>   # ACL grant without changing the mode
```

**Verify:** `<retry the denied action>` — <expected result>
```

## Rules

- **Find the blocker first:** `namei -l` — a parent dir without `x` denies access no matter how open the file is. Most "permission denied" is a parent-dir problem.
- **Narrowest fix wins:** ACL grant > group change > mode widening > `chmod 777` (never suggest 777 except as an anti-pattern warning).
- **Directories need `x` to traverse, `r` to list, `w` to create** — state which bit the fix addresses.
- **Ownership vs mode:** `chown` changes who; `chmod` changes what each class may do. Pick the right tool and say why.
- **Recursive caution:** `chmod -R`/`chown -R` on trees — warn about files vs dirs needing different modes (dirs 755, files 644), and never on `/` or home roots blindly.
- Exact commands with verification. No invented paths, users, or modes — `<TODO>` placeholders.
