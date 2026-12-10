---
name: stdlib-first
description: Prefer the language standard library before adding packages. Use when install, pip, crates, or npm creep appear.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
Use the language standard library for I/O, JSON/CSV when available, HTTP clients when adequate, concurrency primitives, and crypto that the platform already ships.

Add a dependency only when:

- The stdlib cannot meet a stated requirement, or
- A maintained library is required for security/correctness the team already uses.

Do not install a package to avoid writing a small project-specific helper. Record why any new dependency exists.
