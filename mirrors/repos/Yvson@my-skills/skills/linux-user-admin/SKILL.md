---
name: linux-user-admin
description: Manage Linux users and groups (create, modify, sudo access, passwords, lock/unlock, delete safely) with exact commands. Use when the user asks to "add a user", "give sudo", "reset password", "lock account", or needs user/group administration.
metadata:
  namespace: linux
  topic: user-admin
---

# Linux User Admin

Create/modify/remove accounts safely — never lock yourself out. Output **only** the Markdown with exact commands.

## Format

```markdown
## Task: <add/modify/remove user>

**Create**
```bash
sudo useradd -m -s /bin/bash <user>     # home dir + shell
sudo passwd <user>                      # set password interactively
sudo usermod -aG sudo <user>            # Debian/Ubuntu sudo group (wheel on RHEL/Fedora)
```

**Inspect**
```bash
id <user>                               # uid/gid/groups
getent passwd <user>                    # account entry
sudo passwd -S <user>                   # password status (L = locked)
```

**Lock / unlock / expire**
```bash
sudo usermod -L <user>                  # lock password
sudo usermod -U <user>                  # unlock
sudo chage -d 0 <user>                  # force change at next login
```

**Remove (safe order)**
```bash
sudo deluser <user>                     # or userdel -r <user> (removes home — confirm first)
sudo groupdel <group>                   # only when empty and unused
```

**Verify:** `id <user>` — <expected groups/shell>
```

## Rules

- **Never lock yourself out:** before modifying the current user's groups/password, confirm a second sudo-capable session or account exists. State this check explicitly.
- **Distro-aware groups:** `sudo` (Debian/Ubuntu) vs `wheel` (RHEL/Fedora/Arch). Flag the assumption.
- **Deletion is destructive:** `userdel -r` removes the home directory — require explicit confirmation and a backup note. Prefer lock/disable (`usermod -L`, `chage -E 0`) over delete for departed users.
- **Passwords interactively only:** never echo passwords in commands/scripts/logs. `passwd` prompts; automation uses `chpasswd` from stdin with secrets from a vault — flag it, don't print it.
- Exact commands with expected verification (`id`, `getent`). No invented usernames, groups, or shells — `<TODO>` placeholders.
- Keep it to ~1 page.
