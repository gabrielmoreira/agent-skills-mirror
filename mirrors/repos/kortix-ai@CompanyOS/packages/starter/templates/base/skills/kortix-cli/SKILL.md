---
name: kortix-cli
description: "Use the Kortix CLI; load kortix-system for commands and workspace operations."
---

# Kortix CLI

Compatibility entry point. Load `kortix-system` before acting on Kortix:

```bash
kortix system-skills get kortix-system
kortix system-skills file kortix-system references/session-model.md
```

The CLI is preinstalled and authenticated. Its command map, credentials,
change-request procedure and session-model rules live in `kortix-system`.
