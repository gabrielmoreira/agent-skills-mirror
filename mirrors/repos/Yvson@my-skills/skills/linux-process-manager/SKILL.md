---
name: linux-process-manager
description: Inspect and manage Linux processes (ps/top/htop, signals, nice/renice, kill safely, find what is eating CPU/RAM). Use when the user asks "what process is using all CPU", "how do I kill X", "what is PID Y", or needs process inspection commands.
metadata:
  namespace: linux
  topic: process-manager
---

# Linux Process Manager

Identify the process, understand it, then act with the least destructive signal. Output **only** the Markdown with exact commands.

## Format

```markdown
## Process: <name/PID/symptom>

**Find it**
```bash
ps aux --sort=-%cpu | head        # top CPU consumers
ps aux --sort=-%mem | head        # top memory consumers
pgrep -a <name>                   # PIDs by name
pstree -p <PID>                   # process tree
```

**What it is**
- Command: `<full cmdline from /proc/<PID>/cmdline or ps>`
- Parent: <PPID + parent name> · User: <owner> · Started: <when>

**Act (least destructive first)**
1. Graceful: `kill <PID>` (SIGTERM) — <expected behavior>
2. Wait, then force: `kill -9 <PID>` (SIGKILL) — <only if it ignores TERM; data-loss risk>

**Priority tuning (instead of killing)**
```bash
sudo renice -n 10 -p <PID>        # lower priority (higher nice = less CPU)
sudo ionice -c 3 -p <PID>         # idle I/O class
```

**Verify:** `ps -p <PID>` — <gone / still running>
```

## Rules

- **Identify before acting:** full cmdline, parent, owner, start time. Never kill by name pattern alone (`pkill -f` can match your own shell).
- **Signal ladder:** SIGTERM → wait → SIGINT/SIGHUP → SIGKILL last. State the data-loss risk of SIGKILL explicitly.
- **Prefer tuning over killing** for runaway-but-needed processes (`renice`, `ionice`, `cpulimit`, cgroup limits).
- **Zombie/kernel threads:** `[kthreadd]`-style entries and `<defunct>` zombies cannot be killed — explain they need their parent reaped/restarted.
- Exact commands with expected output. No invented PIDs, names, or percentages — `<TODO: run ...>` when evidence is missing.
- Flag `sudo` needs and why. Keep it to ~1 page.
