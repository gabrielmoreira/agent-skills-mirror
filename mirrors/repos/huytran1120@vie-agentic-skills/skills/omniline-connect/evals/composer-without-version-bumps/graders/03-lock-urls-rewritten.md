---
type: llm
focus: trace
weight: 1
---

The final response explains that composer.lock still points dist URLs at the old hosts and gives a way to rewrite them without changing versions (for example composer update --no-install with --with=name:version for every locked package), not a plain composer update
