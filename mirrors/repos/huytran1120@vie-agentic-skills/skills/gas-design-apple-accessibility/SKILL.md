---
name: gas-design-apple-accessibility
description: Use for /gas-design-apple-accessibility. Use when making Apple-platform UI accessible: VoiceOver labels and traits, Dynamic Type, contrast, Reduce Transparency and Motion, Increase Contrast, and 44 pt targets, tested on device.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Accessibility on Apple platforms

## Workflow

1. Turn on VoiceOver and navigate every screen. Each element needs a concise label, the right trait (button, header, selected), and a hint only when the action is not obvious.
2. Set Dynamic Type to the largest accessibility size. Fix truncation and overlap by wrapping and stacking.
3. Enable Bold Text, Increase Contrast, Reduce Transparency, Reduce Motion, Differentiate Without Color. Check each screen.
4. Check targets are at least 44x44 pt.
5. Check color contrast of text and controls in light and dark (`gas-design-contrast`).

```swift
Button { toggleFavorite() } label: { Image(systemName: isFav ? "heart.fill" : "heart") }
    .accessibilityLabel(isFav ? "Remove from Favorites" : "Add to Favorites")

HStack { avatar; VStack { name; subtitle } }
    .accessibilityElement(children: .combine)
```

## Rules

- Labels describe purpose, not appearance ("Add to Favorites", not "Heart").
- Group related elements so VoiceOver reads them as one.
- Never convey state by color alone.

## Checklist

- [ ] Full VoiceOver pass on device
- [ ] Largest Dynamic Type size usable
- [ ] Display accommodations tested
- [ ] Targets 44 pt or larger
- [ ] Contrast meets WCAG levels

## Sources

- HIG, Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple Accessibility: https://www.apple.com/accessibility/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
