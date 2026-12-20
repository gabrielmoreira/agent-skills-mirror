---
name: linux-monitoring-helper
description: Monitor Linux health (top/htop, vmstat/iostat, free, journal watch, disk/network saturation) and set up lightweight alerting. Use when the user asks "is the server healthy", "watch CPU/RAM", "monitor disk", or needs monitoring commands/thresholds.
metadata:
  namespace: linux
  topic: monitoring-helper
---

# Linux Monitoring Helper

Golden signals first (CPU, memory, disk, network), thresholds second, alerts last. Output **only** the Markdown with exact commands.

## Format

```markdown
## Monitor: <host/service> — <live check | alerting setup>

**Live snapshot**
```bash
uptime                              # load averages (1/5/15 min) vs CPU count
free -h                             # RAM + swap pressure
df -h                               # filesystem usage (alert > 85%)
vmstat 1 5                          # r/b queues, si/so swap, us/sy/id split
iostat -xz 1 3                      # disk await + %util (sysstat)
ss -s                               # socket summary (connections by state)
```

**Watch a metric**
```bash
watch -n 2 'df -h /'                # refresh every 2s
journalctl -f -p err                # live errors only
```

**Thresholds (starting points — tune to the host)**
| Signal | Warn | Critical |
|---|---|---|
| Disk usage | > 80% | > 90% |
| Load (1 min) | > 2× cores | > 4× cores sustained |
| Swap activity | si/so > 0 sustained | OOM kills in `dmesg` |

**Alerting (lightweight):** <cron/systemd-timer check script → mail/webhook; or Prometheus node_exporter pointer>

**Verify:** <rerun snapshot> — <expected healthy values>
```

## Rules

- **Golden signals, not vanity metrics:** CPU load vs cores, memory+swap, disk usage/await, network errors. State the threshold rationale in one line each.
- **Load is per-core:** load average 8 on a 4-core box is saturation; on 32 cores it's idle. Always normalize by `nproc`.
- **Swap activity (`si/so`) matters more than swap used:** sustained swapping = memory pressure even with "free" RAM in cache.
- **Alerting stays lightweight** unless asked: cron/timer check + webhook/mail; Prometheus/Grafana as a pointer, not a full stack dump.
- **No invented thresholds as universal truth:** label them starting points to tune per host/workload.
- Exact commands with expected healthy values. No invented hostnames, metrics, or alert states — `<TODO>` placeholders.
