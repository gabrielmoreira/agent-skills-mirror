---
name: gas-design-react-motion
description: Use for /gas-design-react-motion. Use when adding animation to React components with Motion (formerly Framer Motion): enter and exit, layout animation, shared elements, and gestures, with reduced-motion support.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Motion in React

Animation should explain change: where something came from, where it went, what is connected.

## Workflow

1. Write the motion intent in a sentence: "The card expands into the detail view so the user keeps their place."
2. Choose the mechanism:
   - Simple hover or state changes: CSS transitions (`gas-design-tailwind-motion`).
   - Enter and exit of conditional elements: `AnimatePresence`.
   - Size or position changes: `layout` prop.
   - Shared element between views: `layoutId`, or the View Transition API (`gas-design-ix-view-transitions`).
   - Drag, tap, hover with physics: gesture props and springs (`gas-design-ix-springs`).
3. Animate `transform` and `opacity`. Avoid animating width, height, top, left directly.
4. Respect reduced motion.

```tsx
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

function Toast({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
          role="status"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

## Pitfalls

- Animating every list item on every render.
- Exit animations that block the next interaction.
- Long durations on frequent actions. Keep UI transitions roughly 150 to 300 ms (`gas-design-ix-motion-timing`).

## Checklist

- [ ] Each animation has a stated purpose
- [ ] Only transform and opacity animated in hot paths
- [ ] Reduced motion swaps movement for fades or nothing
- [ ] No animation delays input

## Sources

- Motion for React docs: https://motion.dev/docs/react
- Motion transitions: https://motion.dev/docs/react-transitions
- MDN, prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
