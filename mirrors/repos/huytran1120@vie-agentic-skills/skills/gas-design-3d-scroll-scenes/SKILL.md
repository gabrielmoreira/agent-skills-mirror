---
name: gas-design-3d-scroll-scenes
description: Use for /gas-design-3d-scroll-scenes. Use when building scroll-driven 3D storytelling: mapping scroll progress to camera paths and scene states, pinned sections, HTML overlays, and keeping text readable and accessible.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Scroll-driven 3D scenes

## Workflow

1. **Storyboard** the sections: what the user reads and what the 3D shows for each.
2. **Normalize scroll** to a 0..1 progress per section (GSAP ScrollTrigger, drei `ScrollControls`, or CSS scroll timelines feeding a variable).
3. **Map progress** to keyframed camera positions and object states; interpolate with easing.
4. **Damp** values toward targets each frame so motion is smooth, rather than jumping with scroll events.
5. **Keep text in HTML**, layered over the canvas, so it stays selectable, readable, and accessible.
6. **Fallback**: static images per section for reduced motion, no WebGL, or low power.

```js
gsap.timeline({ scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true } })
  .to(camera.position, { x: 2, y: 1, z: 3 })
  .to(model.rotation, { y: Math.PI }, '<');
```

## Rules

- Do not change scroll speed (`gas-design-ix-scroll-driven`).
- Preload the next section's assets before the user reaches it.

## Checklist

- [ ] Storyboard of sections and states
- [ ] Damped motion from normalized progress
- [ ] Text in HTML, readable over the scene
- [ ] Static fallback

## Sources

- GSAP ScrollTrigger: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- drei (ScrollControls): https://drei.docs.pmnd.rs/
- MDN, CSS scroll-driven animations: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations
