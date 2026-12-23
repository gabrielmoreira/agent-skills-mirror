# SwiftlyS2 Toolkit Agent Guidance

- Repository root is the standard agent skill root (`SKILL.md`). Keep `SKILL.md` frontmatter `name` (`swiftlys2-toolkit`) stable and vendor-neutral, and ensure every `./`-relative path resolves inside this repository.
- Public skill content may reference only public SwiftlyS2 sources (official docs, official repo, `sw2-mdwiki`, `llms-full.txt`). Keep workspace-specific rules, private repositories, paths, and credentials in downstream `AGENTS.md` files.
- Do not add IDE-vendor-specific prompt/agent wrappers or rigid multi-step boilerplate workflows.
- Before committing toolkit changes, verify `SKILL.md` frontmatter and confirm zero broken relative paths across `SKILL.md`, `README.md`, `references/`, and `assets/README.md`.
