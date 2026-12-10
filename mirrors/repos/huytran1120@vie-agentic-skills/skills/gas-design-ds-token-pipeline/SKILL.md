---
name: gas-design-ds-token-pipeline
description: Use for /gas-design-ds-token-pipeline. Use when generating platform outputs from one token source: Style Dictionary transforms and formats to CSS variables, Tailwind @theme, TypeScript, iOS, and Android, plus syncing with Figma variables.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Token pipeline

## Workflow

1. Keep tokens in DTCG JSON in the repo (`gas-design-ds-tokens`).
2. Configure Style Dictionary with one platform per output.

```js
// style-dictionary.config.mjs
export default {
  source: ['tokens/**/*.json'],
  platforms: {
    css: { transformGroup: 'css', buildPath: 'dist/css/', files: [{ destination: 'tokens.css', format: 'css/variables' }] },
    ts: { transformGroup: 'js', buildPath: 'dist/ts/', files: [{ destination: 'tokens.ts', format: 'javascript/es6' }] },
    ios: { transformGroup: 'ios-swift', buildPath: 'dist/ios/', files: [{ destination: 'Tokens.swift', format: 'ios-swift/class' }] },
  },
};
```

3. For Tailwind v4, add a custom format that writes an `@theme { ... }` block, or import the CSS variables and map them with `@theme inline` (`gas-design-tailwind-theme-tokens`).
4. Run the build in CI; fail on unresolved references.
5. Sync with Figma variables through the Figma API or a plugin, choosing one direction of truth (code to Figma or Figma to code) and sticking to it.
6. Publish outputs as a package versioned with semver (`gas-design-ds-governance`).

## Checklist

- [ ] One source, generated outputs, no hand edits to outputs
- [ ] CI build fails on broken references
- [ ] Tailwind and native outputs generated
- [ ] Figma sync direction documented

## Sources

- Style Dictionary: https://styledictionary.com/
- Figma, working with variables (plugin API): https://developers.figma.com/docs/plugins/working-with-variables/
- Figma REST API: https://www.figma.com/developers/api
