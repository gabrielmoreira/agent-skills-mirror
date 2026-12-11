---
name: swipe-graph
description: "A swipe graph is now a component of a fingerprint: this skill only points to the fingerprint skill, which builds, keeps and draws swipe graphs (the `swipe` command is unchanged). Use when someone names the swipe-graph skill or its installer."
metadata:
  raea-tested-against: 0.1.16
  raea-verbs: ""
---

# Swipe graph: now part of the fingerprint skill

Since 12-04 a swipe graph is one component of a **fingerprint** (a brand's or a concept's taste kept as one file,
with its card and kit, references, rules and swipe graphs). The method, the tools and the artifact moved to the
`fingerprint` skill beside this one. Read its SKILL.md and follow it.

- The `swipe` command is the same: every command works on a graph file of its own, as before, and on a fingerprint
  file. Graphs made before keep working; `fingerprint take FP.json GRAPH.json` puts one in a fingerprint.
- New in it: posts added by hand (`swipe add`, found in the wild or ours, on the map and never counted), the map by
  meaning (`swipe near`), and the brands index (`fingerprint brands`).
- This folder's `install.sh` installs both skills and both commands, so the old install line still works:
  `curl -fsSL https://raw.githubusercontent.com/shinyobjectz/raea-skills/main/skills/swipe-graph/install.sh | sh`
