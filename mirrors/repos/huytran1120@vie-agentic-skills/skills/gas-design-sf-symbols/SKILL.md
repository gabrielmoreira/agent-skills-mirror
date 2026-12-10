---
name: gas-design-sf-symbols
description: Use for /gas-design-sf-symbols. Use when choosing and configuring SF Symbols (weights, scales, rendering modes, variable values, animations) for Apple-platform UI, and when matching icon weight to text.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# SF Symbols

SF Symbols are Apple's icon set designed to align with the San Francisco system font. They scale with Dynamic Type and match text weight.

## Workflow

1. Search the SF Symbols app for the action. Prefer the symbol Apple uses for the same action elsewhere (share, trash, plus).
2. Match **weight** to adjacent text and **scale** (small, medium, large) to the context.
3. Pick a **rendering mode**: monochrome, hierarchical, palette, or multicolor. Hierarchical often reads best in toolbars.
4. Use **variable values** for symbols that show a level (Wi-Fi strength, volume).
5. Use **symbol effects** (bounce, pulse, replace) to confirm an action, sparingly, and respect Reduce Motion.
6. Give icon-only buttons an accessibility label.

```swift
Label("Share", systemImage: "square.and.arrow.up")
Image(systemName: "speaker.wave.3.fill", variableValue: volume)
    .symbolRenderingMode(.hierarchical)
    .font(.title2)
```

## Rules

- Symbols are licensed for use in apps on Apple platforms; check the license before using them elsewhere (for example on a marketing website).
- Custom symbols should be built from the symbol template so they scale and align like system ones.
- Do not use a symbol to mean something different from its standard meaning.

## Checklist

- [ ] Standard symbol chosen for standard actions
- [ ] Weight and scale match nearby text
- [ ] Rendering mode chosen deliberately
- [ ] Icon-only controls labeled
- [ ] License checked for non-Apple-platform use

## Sources

- HIG, SF Symbols: https://developer.apple.com/design/human-interface-guidelines/sf-symbols
- SF Symbols app and license: https://developer.apple.com/sf-symbols/
