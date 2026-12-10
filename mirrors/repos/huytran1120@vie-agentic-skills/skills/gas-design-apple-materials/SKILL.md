---
name: gas-design-apple-materials
description: Use for /gas-design-apple-materials. Use when applying Liquid Glass or standard materials (blur, vibrancy) in Apple-platform UI, or recreating frosted and glass surfaces on the web without hurting legibility.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Liquid Glass and materials

Per the HIG, Apple platforms have two kinds of material: **Liquid Glass**, a dynamic material for the functional layer (controls and navigation such as tab bars and sidebars) that floats over content, and **standard materials** for differentiation within the content layer.

## Rules from the HIG

- **Do not use Liquid Glass in the content layer.** Use standard materials for content-layer elements such as backgrounds. Transient interactive controls (sliders, toggles) take on glass while active.
- **Use Liquid Glass effects sparingly** on custom controls; system components adopt it automatically.
- **Regular** variant: blurs and adjusts luminosity for legibility; use for text-heavy components (alerts, sidebars, popovers).
- **Clear** variant: highly translucent, for components over rich media. If the content beneath is bright, consider a dark dimming layer of about 35% opacity.
- Use **vibrant colors** on top of materials for legible labels.
- Choose materials by **semantic meaning**, not by the color they appear to give, because system settings (Reduce Transparency, Increase Contrast) change them.

## SwiftUI

```swift
HStack { /* toolbar controls */ }
    .padding()
    .glassEffect()                 // Liquid Glass on supported OS versions
Text("Caption").padding().background(.regularMaterial)   // standard material in content
```

## On the web

```css
.glass {
  background: color-mix(in oklch, var(--surface) 70%, transparent);
  backdrop-filter: blur(20px) saturate(1.4);
  border: 1px solid color-mix(in oklch, white 20%, transparent);
}
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--surface); backdrop-filter: none; } }
@supports not (backdrop-filter: blur(1px)) { .glass { background: var(--surface); } }
```

- Verify text contrast against the worst-case content behind the glass (`gas-design-contrast`).
- Large blurred areas are expensive on low-end devices; measure scroll performance.

## Checklist

- [ ] Glass only on the functional layer
- [ ] Regular versus clear chosen by legibility
- [ ] Dimming layer over bright media when needed
- [ ] Reduced transparency and no-support fallbacks
- [ ] Contrast checked over worst-case backgrounds

## Sources

- HIG, Materials: https://developer.apple.com/design/human-interface-guidelines/materials
- Apple, Liquid Glass overview: https://developer.apple.com/documentation/technologyoverviews/liquid-glass
- SwiftUI, Applying Liquid Glass to custom views: https://developer.apple.com/documentation/SwiftUI/Applying-Liquid-Glass-to-custom-views
- MDN, backdrop-filter: https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
