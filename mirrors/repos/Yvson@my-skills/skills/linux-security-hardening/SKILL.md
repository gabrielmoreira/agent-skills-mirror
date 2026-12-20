---
name: linux-security-hardening
description: Harden a Linux system step by step (SSH, updates, firewall, fail2ban, auditd, file permissions, unnecessary services) with verification and rollback. Use when the user asks to "harden this server", "secure SSH", "security checklist", or needs a baseline hardening procedure.
metadata:
  namespace: linux
  topic: security-hardening
---

# Linux Security Hardening

Apply controls in risk order, verify each, keep a rollback. Output **only** the Markdown hardening plan.

## Format

```markdown
## Hardening: <host/role> — <date>

**Baseline checks (read-only)**
```bash
sudo ss -tlnp                  # listening services — close what you don't need
systemctl list-unit-files --state=enabled
sudo grep -E '^(PermitRootLogin|PasswordAuthentication)' /etc/ssh/sshd_config
```

**1. Updates:** `sudo apt update && sudo apt upgrade` (or dnf) — <reboot note if kernel updated>

**2. SSH**
```bash
sudo sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo sshd -t && sudo systemctl reload ssh   # test config BEFORE reload
```

**3. Firewall:** <§linux-firewall-helper — allow only needed ports>

**4. Brute-force protection:** `sudo apt install fail2ban` + jail for sshd — <verify: `fail2ban-client status sshd`>

**5. Audit & logs:** <auditd rules / journal persistence — one-line pointer>

**Verify:** <external port scan expectation, `ss -tlnp` diff, login test from a second session>
**Rollback:** <restore sshd_config backup / re-enable service — exact steps>
```

## Rules

- **Never lock yourself out:** test SSH config (`sshd -t`) before reload, keep a second session open, confirm key-based login works before disabling passwords. State these gates explicitly.
- **Risk order:** patching → SSH → firewall → brute-force → audit. Close unneeded listening services before tuning exotic controls.
- **Backup configs before editing** (`cp file file.bak.<date>`) and show the rollback path for every change.
- **Least privilege:** disable unused services/accounts, restrict sudo, file permissions 600/640 on sensitive configs. Flag world-open ports as findings, not defaults.
- **Verify externally where possible** (port scan from outside, fresh login) — internal checks alone miss firewall mistakes.
- Exact commands, distro-aware (apt/dnf, ssh/sshd unit names). No invented services, versions, or scan results — `<TODO>` placeholders.
