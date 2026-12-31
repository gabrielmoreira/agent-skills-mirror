---
name: fast-profile
description: Use Fast Anything to explain a slow path, attribute time across files and callers, diagnose a misleading profile, or trace how cost grows with input size.
---

# Locate the cost

For a trusted command call `fast_diagnose` with argv, test and remaining budget in seconds. It runs in a copy. Use disposable data. Inspect first only if the workload is unknown. For saved evidence use fast_status with the session or action history.

Read hot, evidence and warnings. Check output matches. Separate build from runtime. Compare selfShare with share. Follow costly callees to their callers. Treat repeatedInputs as early samples only. Never sum nested shares, including importSites. Unsampled files have no function timing.

Use fast_status with action context for deeper caller and line evidence. Use fast_scan for explicit profilers, replay configuration or growth studies. See [attribution](references/attribution.md) or [recovery](references/recovery.md) when needed.

Report the command, measured scope, location, hypothesis and confidence limits. Stop after diagnosis unless improvement was requested. Pass the session to fast-optimize.
