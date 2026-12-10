---
name: gas-design-apple-typography
description: Use for /gas-design-apple-typography. Use when setting type for Apple-platform UI: San Francisco and New York, text styles, Dynamic Type support, minimum sizes, and how to carry those rules to the web.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Typography on Apple platforms

## Rules from the HIG

- Use the built-in **text styles** (Large Title, Title, Headline, Body, Callout, Subheadline, Footnote, Caption) so text scales with **Dynamic Type**.
- Support the full range of Dynamic Type sizes, including accessibility sizes. Layouts must reflow, not truncate.
- Prefer the system fonts (SF Pro, SF Compact, SF Mono, New York). The system applies optical sizing and tracking per size.
- Keep weights moderate for body text; use weight and size together for hierarchy rather than many sizes.

```swift
Text("Order summary").font(.headline)
Text(details).font(.body)
    .dynamicTypeSize(...DynamicTypeSize.accessibility3)  // cap only when layout truly cannot adapt
```

## On the web

- Map a type scale to roles, not raw sizes (`gas-design-type-scale`).
- Respect user font size: size text in `rem`, never lock `html { font-size: 10px }`.
- The `system-ui` / `-apple-system` font stack renders San Francisco on Apple devices without shipping the font.
- Tighten tracking slightly at large display sizes and loosen at small sizes, which SF does automatically on device.

## Pitfalls

- Fixed point sizes that ignore Dynamic Type.
- Truncating labels at large sizes instead of wrapping or stacking.
- Light weights for small text.

## Checklist

- [ ] Text styles used instead of fixed sizes
- [ ] Layout tested at the largest accessibility size
- [ ] Web text sized in rem and honors user settings

## Sources

- HIG, Typography: https://developer.apple.com/design/human-interface-guidelines/typography
- Apple Fonts: https://developer.apple.com/fonts/
