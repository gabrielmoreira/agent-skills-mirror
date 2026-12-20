---
name: linux-service-manager
description: Manage systemd services (status, start/stop/enable, logs, failed units, timers, overrides) with safe commands. Use when the user asks "service won't start", "check service status", "enable on boot", or needs systemctl/journalctl commands.
metadata:
  namespace: linux
  topic: service-manager
---

# Linux Service Manager

Inspect, control, and debug systemd units safely. Output **only** the Markdown with exact commands.

## Format

```markdown
## Service: `<unit>`

**Status**
```bash
systemctl status <unit> --no-pager
systemctl is-enabled <unit>; systemctl is-active <unit>
```

**Logs (last failure first)**
```bash
journalctl -u <unit> -n 100 --no-pager
journalctl -u <unit> -p err -n 50 --no-pager
```

**Control**
```bash
sudo systemctl start|stop|restart <unit>   # now
sudo systemctl enable --now <unit>          # now + at boot
sudo systemctl mask <unit>                  # prevent any start (dangerous — see below)
```

**Failed units**
```bash
systemctl --failed
systemctl reset-failed
```

**Verify:** `systemctl is-active <unit>` → `active`
```

## Rules

- **Status before control.** Always inspect (`status`, `is-enabled`, logs) before start/stop/enable changes.
- **Logs are the diagnosis:** `journalctl -u` with `-p err` for failures; state what to look for (exit code, permission denied, missing dependency).
- **`mask` warning:** masking prevents even manual starts and dependency pulls — flag it as the nuclear option, prefer `disable` for "not at boot".
- **Timers vs cron:** point recurring jobs at `systemctl list-timers` when the unit is timer-driven; don't duplicate with cron.
- **Overrides:** persistent config changes go in `systemctl edit` drop-ins (`/etc/systemd/system/<unit>.d/`), never by editing vendor units in `/lib`/`/usr/lib`.
- Exact commands, `sudo` flagged where needed. No invented unit names, states, or log lines — `<TODO: paste ...>` when evidence is missing.
