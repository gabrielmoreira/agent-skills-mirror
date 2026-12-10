---
name: gas-design-tailwind-motion
description: Use for /gas-design-tailwind-motion. Use when adding transitions and keyframe animations in Tailwind (transition, duration, ease tokens, @keyframes in @theme, starting styles) with reduced-motion fallbacks.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Motion with Tailwind

## Transitions

```html
<button class="transition-[background-color,transform] duration-150 ease-out hover:bg-primary/90 active:scale-[0.98] motion-reduce:transition-none">
```

- Transition only the properties that change. `transition-all` animates layout properties and costs performance.
- Define easing tokens once: `--ease-snappy`, `--ease-emphasized` in `@theme` (`gas-design-ix-motion-timing`).

## Keyframes as theme variables

```css
@theme {
  --animate-fade-up: fade-up 220ms var(--ease-snappy) both;
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
}
```

```html
<li class="animate-fade-up motion-reduce:animate-none">...</li>
```

## Enter transitions without JS

Use the `starting:` variant (CSS `@starting-style`) for elements that appear, such as popovers and dialogs:

```html
<div popover class="opacity-100 transition-opacity starting:open:opacity-0">...</div>
```

## Rules

- Respect `prefers-reduced-motion`: remove movement, keep fades or nothing.
- Durations for UI feedback around 100 to 300 ms; longer only for large spatial changes.
- Scroll-linked effects go through `gas-design-ix-scroll-driven`.

## Checklist

- [ ] Only changed properties transitioned
- [ ] Easing and duration from tokens
- [ ] `motion-reduce:` fallback on every animation
- [ ] No animation blocks input

## Sources

- Tailwind animation: https://tailwindcss.com/docs/animation
- Tailwind transition-property: https://tailwindcss.com/docs/transition-property
- MDN, prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
