---
name: linux-package-manager
description: Install, update, search, and remove packages across apt/dnf/pacman/zypper (plus snap/flatpak notes) with exact commands. Use when the user asks "how do I install X", "update all packages", "remove package Y", or needs distro package commands.
metadata:
  namespace: linux
  topic: package-manager
---

# Linux Package Manager

Distro-correct package operations. Ask/flag the distro when unknown; default examples use apt with equivalents noted. Output **only** the Markdown with exact commands.

## Format

```markdown
## Task: <install/update/remove/search> — <distro>

**Refresh indexes first**
```bash
sudo apt update        # Debian/Ubuntu (dnf: check-update / makecache · pacman: -Sy)
```

**Install**
```bash
sudo apt install <pkg>                 # dnf install · pacman -S
sudo apt install ./<file>.deb          # local .deb (resolves deps via apt)
```

**Search / info**
```bash
apt search <term>                      # dnf search · pacman -Ss
apt show <pkg>                         # dnf info · pacman -Si
dpkg -L <pkg>                          # files owned by a package
```

**Update all**
```bash
sudo apt update && sudo apt upgrade    # dnf upgrade · pacman -Syu
sudo apt autoremove                    # orphaned deps (review the list first)
```

**Remove**
```bash
sudo apt remove <pkg>                  # keep config
sudo apt purge <pkg>                   # remove config too
```

**Verify:** `<pkg> --version` or `which <binary>` — <expected result>
```

## Rules

- **Distro first:** apt (Debian/Ubuntu), dnf (Fedora/RHEL), pacman (Arch), zypper (openSUSE). State the assumption; give equivalents in one line, don't write four full sections.
- **Refresh before install** (`apt update` / `pacman -Sy` partial-upgrade warning on Arch: never `-Sy` alone for installs — use `-Syu`).
- **Review before autoremove/purge:** show the removal list; `purge` deletes config — flag it.
- **Snap/flatpak:** note when the package exists there instead, with the trade-off (confinement, size, update cadence) in one line.
- **Never** `curl | sudo bash` installers without flagging the risk and offering the package-manager alternative.
- Exact commands with verification. No invented package names/versions — `<TODO>` placeholders.
