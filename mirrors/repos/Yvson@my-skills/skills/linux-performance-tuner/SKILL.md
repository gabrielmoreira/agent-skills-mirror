---
name: linux-performance-tuner
description: Tune Linux performance safely (sysctl, I/O scheduler, swappiness, CPU governor, limits) with before/after measurements and rollback. Use when the user asks "make it faster", "tune sysctl", "high load", or needs measured kernel-parameter changes.
metadata:
  namespace: linux
  topic: performance-tuner
---

# Linux Performance Tuner

Measure first, tune one knob at a time, keep the rollback. Output **only** the Markdown plan with exact commands.

## Format

```markdown
## Bottleneck: <CPU | memory | disk I/O | network> — <evidence>

**Baseline (before any change)**
```bash
uptime; vmstat 1 5            # load, run queue, swap activity
free -h; swapon --show        # memory/swap pressure
iostat -xz 1 3                # disk await/util (sysstat)
```

**Tuning (one change at a time, measure between)**
```bash
# Example: reduce swap tendency under memory pressure
sudo sysctl vm.swappiness=10
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-tuning.conf   # persist
sudo sysctl --system                                               # reload
```

**Measure after each change:** `<same baseline command>` — <before → after>

**Rollback**
```bash
sudo sysctl -w vm.swappiness=60   # restore default
sudo rm /etc/sysctl.d/99-tuning.conf
```

**Verify:** <workload benchmark/latency before → after, same conditions>
```

## Rules

- **Baseline first, one knob at a time.** Changing five parameters at once makes attribution impossible. Each change gets its own before/after measurement under comparable load.
- **Persist via `/etc/sysctl.d/*.conf`**, never only runtime `sysctl -w` (lost on reboot) — and show both forms.
- **Know the defaults** before overriding (`sysctl <key>` to read current). State the default alongside the new value.
- **Risk flags:** kernel parameters that can destabilize (OOM behavior, dirty-page ratios, network buffers) get explicit warnings and conservative values.
- **Workload verification, not vibes:** rerun the same benchmark/query/request mix; report numbers, not "feels faster".
- Exact commands with rollback. No invented metrics, defaults, or hardware — `<TODO: measure ...>` when evidence is missing.
