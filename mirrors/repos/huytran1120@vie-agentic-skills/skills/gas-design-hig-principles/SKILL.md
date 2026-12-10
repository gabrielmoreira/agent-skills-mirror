---
name: gas-design-hig-principles
description: Use for /gas-design-hig-principles. Use when designing an app or site that should feel native to Apple platforms and you need the Human Interface Guidelines' core ideas (hierarchy, harmony, consistency, deference to content) applied to real screens.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Apple Human Interface Guidelines, applied

The HIG is Apple's own design guidance for iOS, iPadOS, macOS, watchOS, tvOS, and visionOS. Read the current pages before you design; they changed substantially with the Liquid Glass design language in 2025.

## Core ideas to carry into any screen

- **Hierarchy.** Controls and navigation form a functional layer that floats above content. Content is the hero; chrome defers to it.
- **Harmony.** Shapes, corner radii, and spacing relate to the hardware and to each other (concentric corners inside rounded containers).
- **Consistency.** Use system components and behaviors people already know: tab bars, navigation bars, sheets, standard gestures.
- **Clarity.** Legible type with Dynamic Type, precise icons (SF Symbols), and purposeful color.

## Workflow

1. Name the platform and its idioms (`gas-design-apple-navigation`). An iPad app is not a stretched iPhone app.
2. Start from system components. Customize with tint, materials, and type before drawing new controls.
3. Lay out with safe areas and layout margins (`gas-design-apple-layout`).
4. Choose button styles by hierarchy (`gas-design-apple-buttons`).
5. Check accessibility settings: Dynamic Type sizes, Bold Text, Reduce Transparency, Increase Contrast, Reduce Motion, VoiceOver (`gas-design-apple-accessibility`).
6. Compare screens against the matching HIG component page, line by line.

## Pitfalls

- Copying an Android or web pattern (hamburger menu, floating action button) onto iOS where a tab bar or toolbar is expected.
- Custom controls that lose system states, accessibility, and appearance adaptation for free.
- Designing only at the default text size.

## Checklist

- [ ] Platform idioms named and followed
- [ ] System components used wherever they fit
- [ ] Content layer and functional layer clearly separated
- [ ] Accessibility settings exercised

## Sources

- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/
- HIG, Designing for iOS: https://developer.apple.com/design/human-interface-guidelines/designing-for-ios
- Apple Newsroom, new software design (June 2025): https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/
