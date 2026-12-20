---
name: linux-log-analyzer
description: Find and interpret errors in Linux logs (journalctl, /var/log, dmesg) — filter by time/severity/service and explain findings. Use when the user asks "check the logs", "what errors are in...", "find failures since...", or pastes log output to interpret.
metadata:
  namespace: linux
  topic: log-analyzer
---

# Linux Log Analyzer

Filter to the signal, then explain it. Output **only** the Markdown findings with the exact commands used.

## Format

```markdown
## Logs: <source/service> — <window>

**Commands used**
```bash
journalctl -u <unit> --since "2 hours ago" -p err --no-pager
journalctl -u <unit> -f                      # follow live (Ctrl-C to stop)
sudo grep -iE 'error|fail|denied' /var/log/<file> | tail -50
dmesg -T | tail -50                          # kernel (OOM, hardware)
```

**Findings**
- `<HH:MM:SS>` — <error verbatim> → <meaning + likely cause>
- <pattern: repeated N times / started at HH:MM>

**Next step:** <fix or deeper check command>
```

## Rules

- **Filter before reading:** time window (`--since`), severity (`-p err`), unit/file. Dumping raw logs without filters is not analysis.
- **Quote errors verbatim** (trimmed with `…`), then translate: what it means, what caused it, what to do next.
- **Patterns over lines:** counts, first occurrence, correlation with deploys/reboots. One error line is an anecdote; fifty identical lines are a finding.
- **Kernel vs service logs:** `dmesg` for OOM/hardware/driver issues; `journalctl -u` for services; `/var/log/auth.log`/`secure` for auth. Pick the right source and say why.
- **No invented timestamps, counts, or causes** — work only from pasted/provided output; `<TODO: run ...>` when logs are missing.
- Redact secrets/tokens/PII from quoted lines. Keep findings to ~1 page.
