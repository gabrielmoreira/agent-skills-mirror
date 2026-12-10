---
name: gas-design-3d-accessibility
description: Use for /gas-design-3d-accessibility. Use when making WebGL and 3D experiences accessible: text alternatives, keyboard-operable 3D controls, reduced motion and low-power fallbacks, focus in canvas, and not trapping scroll.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Accessible 3D

A canvas is a picture to assistive technology unless you add semantics.

## Workflow

1. **Text alternative**: describe what the scene shows next to or behind the canvas (`aria-label` on a wrapper with `role="img"`, or visible descriptive text).
2. **Controls are HTML**: rotate, zoom, and select controls as real buttons in the DOM, not only drag on canvas.
3. **Interactive 3D objects**: expose them as focusable DOM proxies (react-three-a11y provides this for R3F) with names and actions.
4. **Reduced motion**: stop auto-rotation and camera flights; show a static frame.
5. **No scroll trapping**: OrbitControls zoom on wheel can hijack page scroll; require a modifier or click to engage.
6. **Fallback** when WebGL is unavailable or fails: image, video, or the same content as HTML.
7. **Contrast** for any text drawn in 3D, and prefer HTML text.

```tsx
<div role="img" aria-label="Running shoe in blue mesh, rotating slowly">
  <Canvas>...</Canvas>
</div>
<div className="controls">
  <button onClick={rotateLeft}>Rotate left</button>
  <button onClick={rotateRight}>Rotate right</button>
</div>
```

## Checklist

- [ ] Text alternative present
- [ ] All interactions possible with keyboard via DOM controls
- [ ] Reduced-motion and no-WebGL fallbacks
- [ ] Page scroll never trapped

## Sources

- react-three-a11y: https://github.com/pmndrs/react-three-a11y
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- MDN, prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
