---
name: gas-design-ix-gestures
description: Use for /gas-design-ix-gestures. Use when designing touch gestures (swipe, long press, pinch, pull to refresh) for mobile web or apps, with visible alternatives, thresholds, and scroll conflicts handled.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Touch gestures

## Rules

- **Every gesture has a visible alternative.** Swipe to delete also has a delete button or menu item. Gestures are accelerators.
- **Use standard gestures with standard meanings** on each platform (HIG gestures page lists them for Apple platforms).
- **Thresholds**: commit after a clear distance or velocity; let the user cancel by reversing.
- **Follow the finger**: the element tracks the pointer 1:1, then animates to rest with a spring (`gas-design-ix-springs`).
- **Avoid conflicts** with scrolling and system gestures (edge swipes for back).
- **Multipoint gestures** (pinch) need a single-pointer alternative for WCAG 2.5.1.

```css
.swipe-row { touch-action: pan-y; } /* let vertical scroll through, handle horizontal in JS */
```

## Workflow

1. List gestures and their visible alternatives.
2. Implement with pointer events and `touch-action`.
3. Test with one hand on a real phone, and with assistive touch features.

## Checklist

- [ ] Visible alternative for every gesture
- [ ] Commit threshold and cancel by reversing
- [ ] No conflict with scroll or system gestures
- [ ] Single-pointer alternative for multipoint gestures

## Sources

- HIG, Gestures: https://developer.apple.com/design/human-interface-guidelines/gestures
- MDN, touch-action: https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
- MDN, Pointer events: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
