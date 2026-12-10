---
name: gas-design-ix-springs
description: Use for /gas-design-ix-springs. Use when UI motion should feel physical and interruptible: spring parameters (stiffness, damping, mass, or duration and bounce), gesture velocity handoff, and when springs beat bezier curves.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Spring animation

Springs have no fixed timeline. They settle based on physics, so they can be interrupted and redirected smoothly, which suits gestures and frequently toggled UI.

## Parameters

- **Stiffness**: how strongly it pulls to the target (faster).
- **Damping**: how quickly oscillation dies (less bounce).
- **Mass**: inertia (heavier, slower).
- Many libraries also offer a perceptual form: **duration** and **bounce**.

## Workflow

1. Default to no or low bounce for product UI; reserve visible bounce for playful moments.
2. For gestures, pass the release velocity into the spring so motion continues naturally.
3. Keep springs consistent: define two or three presets as tokens.
4. Under reduced motion, switch to an instant change or a fade.

```tsx
import { motion } from 'motion/react';
<motion.div drag="x" dragConstraints={{ left: 0, right: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
```

```swift
withAnimation(.spring(duration: 0.4, bounce: 0.2)) { offset = .zero }
```

## Checklist

- [ ] Spring presets defined
- [ ] Gesture velocity handed to springs
- [ ] Bounce justified
- [ ] Reduced-motion path

## Sources

- Josh W. Comeau, A Friendly Introduction to Spring Physics: https://www.joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/
- Motion transitions: https://motion.dev/docs/react-transitions
- SwiftUI Animation: https://developer.apple.com/documentation/swiftui/animation
