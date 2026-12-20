---
name: linux-update-maintainer
description: Maintain Linux updates safely (full upgrade, unattended upgrades, kernel cleanup, reboot-required checks, rollback snapshots). Use when the user asks "update the system", "clean old kernels", "automatic updates", or needs a safe update procedure.
metadata:
  namespace: linux
  topic: update-maintainer
---

# Linux Update Maintainer

Update completely, clean up old kernels, and know when a reboot is required. Output **only** the Markdown procedure with exact commands.

## Format

```markdown
## Update: <host/distro> — <date>

**Before**
```bash
df -h /boot                 # old kernels fill /boot — free space first if low
sudo apt update             # refresh indexes (dnf: check-update · pacman: -Syu)
```

**Upgrade**
```bash
sudo apt full-upgrade       # Debian/Ubuntu (resolves new deps/removals; review the list)
# dnf upgrade · pacman -Syu (Arch: full -Syu, never partial)
```

**Kernel cleanup (keep running + one fallback)**
```bash
uname -r                    # running kernel — never remove this one
dpkg -l | grep linux-image  # list installed kernels (apt)
sudo apt autoremove --purge # orphaned kernels/deps (review first)
```

**Reboot required?**
```bash
test -f /var/run/reboot-required && echo reboot-needed   # Debian/Ubuntu
needs-restarting -r                                       # Fedora/RHEL (dnf-utils)
```

**Automatic updates (optional)**
```bash
sudo apt install unattended-upgrades && sudo dpkg-reconfigure -plow unattended-upgrades
```

**Verify:** `uname -r` after reboot + `<app health check>` — <expected result>
**Rollback:** <snapshot/boot previous kernel from GRUB; package downgrade note>
```

## Rules

- **Review the upgrade list before confirming** — `full-upgrade` can remove packages; show the summary and flag removals.
- **Never remove the running kernel.** Cleanup keeps running + one fallback; `/boot` full is the classic failure — check space first.
- **Arch partial upgrades are forbidden:** always full `-Syu`; `-Sy` alone breaks systems. State this when pacman is in play.
- **Reboot-required is checked, not guessed** (`/var/run/reboot-required`, `needs-restarting`). Kernel/security updates usually need it; say so explicitly.
- **Snapshot before big upgrades** when available (Timeshift/btrfs/zfs) — one-line pointer with the rollback path.
- Exact commands with verification. No invented versions, kernel lists, or reboot states — `<TODO>` placeholders.
