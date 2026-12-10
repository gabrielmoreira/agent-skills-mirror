---
name: gas-design-shadcn-registry
description: Use for /gas-design-shadcn-registry. Use when sharing your own components, blocks, hooks, or themes across projects through a shadcn registry so teams install them with the same CLI.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Your own shadcn registry

A registry is a set of JSON items the shadcn CLI can install. It is how a team distributes its customized components without publishing an npm design-system package.

## Workflow

1. Create `registry.json` at the repo root listing items. Each item has a `name`, a `type` (for example `registry:ui`, `registry:block`, `registry:hook`, `registry:lib`, `registry:style`), `files`, and `dependencies` / `registryDependencies`.
2. Build the item JSON files:

```bash
npx shadcn@latest build   # writes public/r/<name>.json by default
```

3. Host the output on any static host.
4. Install from a URL in a consuming app:

```bash
npx shadcn@latest add https://design.example.com/r/data-card.json
```

5. Optionally configure a namespace in the consumer's `components.json` so people can type a short name, as the registry docs describe.

```json
{
  "name": "data-card",
  "type": "registry:block",
  "registryDependencies": ["card", "badge"],
  "dependencies": ["lucide-react"],
  "files": [{ "path": "registry/blocks/data-card.tsx", "type": "registry:component" }]
}
```

## Rules

- Items depend on semantic theme tokens, not hard-coded colors, so they adopt the consumer's theme.
- Version the registry in git and record breaking changes (`gas-design-ds-governance`).
- Keep one item per meaningful unit. A block can pull in several ui items via `registryDependencies`.

## Pitfalls

- Absolute import paths that do not match the consumer's aliases.
- Private registries without an auth plan.
- Shipping demo data inside the component file.

## Checklist

- [ ] `registry.json` validates and builds
- [ ] One item installs cleanly into a fresh app
- [ ] Items use theme tokens only
- [ ] Changelog for item changes

## Sources

- shadcn/ui registry docs: https://ui.shadcn.com/docs/registry
- shadcn/ui CLI: https://ui.shadcn.com/docs/cli
