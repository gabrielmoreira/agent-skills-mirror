---
name: linux-firewall-helper
description: Configure Linux firewalls (ufw, firewalld, nftables basics) — allow/deny ports, default policies, status checks, safe rule changes. Use when the user asks "open port X", "block IP", "check firewall", or needs ufw/firewalld commands.
metadata:
  namespace: linux
  topic: firewall-helper
---

# Linux Firewall Helper

Open only what's needed, verify what's listening, never lock yourself out. Output **only** the Markdown with exact commands.

## Format

```markdown
## Task: <open/block/check> — <ufw|firewalld|nftables>

**Status first**
```bash
sudo ufw status verbose                    # ufw
sudo firewall-cmd --list-all               # firewalld
sudo nft list ruleset                      # nftables
sudo ss -tlnp                              # what is actually listening
```

**Allow a service/port**
```bash
sudo ufw allow <port>/<proto>              # e.g. 22/tcp, 443/tcp
sudo ufw allow from <ip> to any port <port> proto tcp   # restrict by source
sudo firewall-cmd --permanent --add-service=<svc> && sudo firewall-cmd --reload
```

**Default policy (deny inbound, allow outbound)**
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw enable                            # confirm SSH is allowed BEFORE enabling
```

**Verify:** `sudo ufw status` + external check (`nc -vz <host> <port>`) — <expected result>
**Rollback:** `sudo ufw disable` / remove the rule — <exact command>
```

## Rules

- **Never lock yourself out:** before enabling a default-deny policy, confirm SSH (or console access) is allowed and a second session is open. State this check explicitly.
- **Status before changes:** show current rules + listening ports first; open only what a listening service needs.
- **Scope rules narrowly:** prefer source-restricted allows (`from <ip>`) over world-open; flag world-open admin ports (22, 3306, 6379…) as risks.
- **Distro-correct tool:** ufw (Ubuntu/Debian), firewalld (Fedora/RHEL), nftables (generic/modern). State the assumption; don't mix tools.
- **Permanent vs runtime:** firewalld changes need `--permanent` + `--reload` to survive reboot — say which form was used.
- Exact commands with verification + rollback. No invented ports, IPs, or services — `<TODO>` placeholders.
