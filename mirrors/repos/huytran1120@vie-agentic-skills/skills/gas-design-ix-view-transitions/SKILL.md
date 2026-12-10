---
name: gas-design-ix-view-transitions
description: Use for /gas-design-ix-view-transitions. Use when animating between states or pages with the View Transition API: same-document and cross-document transitions, shared-element naming, and fallbacks.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# View transitions

The View Transition API snapshots the old and new state and animates between them, including shared elements, with CSS.

## Same-document

```js
function show(next) {
  if (!document.startViewTransition) return render(next);
  document.startViewTransition(() => render(next));
}
```

```css
.card-thumb { view-transition-name: hero-image; }   /* unique per page at a time */
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 200ms; }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
```

## Cross-document (multi-page apps)

Opt in on both pages with CSS where supported:

```css
@view-transition { navigation: auto; }
```

## Rules

- Each `view-transition-name` must be unique among elements on the page at the moment of capture; assign it dynamically to the clicked item.
- The update callback should be fast; slow updates freeze the screenshot.
- Feature-detect and fall back to instant updates.

## Checklist

- [ ] Feature detection and fallback
- [ ] Shared elements named uniquely
- [ ] Reduced-motion disables movement
- [ ] Update callback is fast

## Sources

- MDN, View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
