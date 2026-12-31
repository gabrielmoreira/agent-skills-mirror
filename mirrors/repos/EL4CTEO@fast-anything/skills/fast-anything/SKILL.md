---
name: fast-anything
description: Coordinate Fast Anything for broad requests like “make this project faster” when the user has not picked a tool.
---

# Start with the workload

For a known speed task call `fast_diagnose` once with argv, test if supplied, remaining budget in seconds and compact:true. For an unknown workload use `fast_inspect` first. Resolve ambiguity. Run trusted commands on disposable data only. Copies can affect external systems.

| Goal | Route |
|---|---|
| Explain time | Read hot, evidence and warnings. Stop after diagnosis. |
| Speed up | Inspect the measured source. Follow fast-optimize. Verify a joint change with session, whole:true and edits. Configure a compiled workload's build before scanning. |
| CPU, RAM, GPU, I/O, leaks or size | Follow fast-resources. |
| Review or resume | Use fast_status with a session or action history. Follow fast-verify. |

Reuse the session. Follow a relevant actions[coach.next] when available, including index 0. No index means decide or stop. Load only the relevant guide. Read [workload selection](references/diagnostics.md) if blocked. Report limits. Apply or undo only on request.
