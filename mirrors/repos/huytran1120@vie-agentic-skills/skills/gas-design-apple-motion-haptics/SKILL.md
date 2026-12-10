---
name: gas-design-apple-motion-haptics
description: Use for /gas-design-apple-motion-haptics. Use when adding motion and haptics to Apple-platform UI: purposeful, interruptible spring animations, Reduce Motion, and sensory feedback that confirms actions without noise.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Motion and haptics

## Motion rules from the HIG

- Add motion to communicate: status, feedback, spatial relationships. Not decoration.
- Make motion **optional**: honor Reduce Motion with cross-fades or no motion.
- Prefer brief, realistic, **interruptible** animations. People should be able to act mid-animation.
- Avoid gratuitous motion in frequently repeated interactions.

```swift
withAnimation(.spring(duration: 0.35, bounce: 0.15)) { expanded.toggle() }

@Environment(\.accessibilityReduceMotion) var reduceMotion
.animation(reduceMotion ? nil : .snappy, value: selection)
```

## Haptics rules

- Use haptics to confirm and to signal outcomes (success, warning, error, selection change), consistent with system usage.
- Do not overuse; a haptic on every tap becomes noise.
- Pair haptics with visual and, when relevant, audio feedback; some people turn haptics off.

```swift
Button("Save") { save() }
    .sensoryFeedback(.success, trigger: saveCount)
```

## Web carry-over

- Springs for UI motion (`gas-design-ix-springs`), `prefers-reduced-motion` fallbacks.
- `navigator.vibrate` is not supported on iOS Safari; never depend on it.

## Checklist

- [ ] Every animation has a purpose
- [ ] Reduce Motion path implemented
- [ ] Animations are interruptible
- [ ] Haptics used for outcomes, not every touch

## Sources

- HIG, Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- HIG, Playing haptics: https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- SwiftUI sensoryFeedback: https://developer.apple.com/documentation/swiftui/view/sensoryfeedback(_:trigger:)
