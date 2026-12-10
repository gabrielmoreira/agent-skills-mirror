---
name: gas-design-ix-motion-timing
description: Use for /gas-design-ix-motion-timing. Use when choosing durations and easing curves for UI motion: duration by distance and size, ease-out for entering, ease-in for exiting, motion tokens, and reduced-motion rules.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Motion timing and easing

## Duration

- Small feedback (button press, toggle): about 100 to 150 ms.
- Small elements entering or leaving (tooltip, menu): about 150 to 250 ms.
- Large surfaces (sheet, page transition): about 250 to 400 ms.
- Longer only for deliberate storytelling. Frequent actions must stay short.

## Easing

| Movement | Curve |
|---|---|
| Entering (appear, expand) | Ease-out: fast start, gentle stop |
| Exiting (dismiss) | Ease-in, and usually shorter than entering |
| Moving on screen | Ease-in-out, or a spring |
| Linear | Only for continuous loops (spinners, progress) or opacity |

```css
:root {
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --ease-in: cubic-bezier(0.3, 0, 1, 1);
  --dur-fast: 120ms; --dur-base: 200ms; --dur-slow: 320ms;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}
```

The blanket reduced-motion rule is a safety net; better is designing a specific alternative (fade instead of slide).

## Checklist

- [ ] Durations from tokens, scaled by size and distance
- [ ] Ease-out in, ease-in out
- [ ] Reduced-motion alternative designed

## Sources

- Material Design 3, Motion: https://m3.material.io/styles/motion/overview
- Nielsen Norman Group, Executing UX Animations: Duration and Motion Characteristics: https://www.nngroup.com/articles/animation-duration/
- MDN, easing functions: https://developer.mozilla.org/en-US/docs/Web/CSS/easing-function
- Easing functions cheat sheet: https://easings.net/
