---
name: gas-design-tailwind-states-variants
description: Use for /gas-design-tailwind-states-variants. Use when styling interactive states in Tailwind (hover, focus-visible, active, disabled, aria-*, data-*, group, peer, has, open, starting) so every state is designed and accessible.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# State variants in Tailwind

Every interactive element has at least these states: default, hover, focus-visible, active, disabled. Many also have selected, open, invalid, and loading (`gas-design-ix-button-states`).

## Useful variants

| Variant | Use |
|---|---|
| `hover:` | Pointer hover. Pair with `focus-visible:` so keyboard users get feedback too |
| `focus-visible:` | Keyboard focus ring |
| `active:` | Pressed |
| `disabled:` / `aria-disabled:` | Disabled controls |
| `aria-[invalid=true]:`, `aria-selected:` , `aria-expanded:` | Style from ARIA state so visuals and semantics agree |
| `data-[state=open]:` | Radix and shadcn component states |
| `group-hover:` / `peer-invalid:` | Style from a parent or sibling |
| `has-[:checked]:` | Style a container from its content |
| `open:` | `<details>` and `<dialog>` open |
| `starting:` | Entry styles with `@starting-style` for enter transitions |
| `motion-reduce:` / `motion-safe:` | Reduced motion |

```html
<button class="rounded-md bg-primary px-4 py-2 text-primary-foreground
  hover:bg-primary/90 active:scale-[0.98]
  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring
  disabled:cursor-not-allowed disabled:opacity-50
  aria-[busy=true]:cursor-progress motion-reduce:transition-none transition">
  Save
</button>
```

## Rules

- Style from semantic attributes (`aria-*`, `data-state`) instead of parallel classes toggled in JS.
- Focus rings at least 2 px and visible against adjacent colors (`gas-design-contrast`).
- On touch devices hover never fires; never hide essential actions behind hover.

## Checklist

- [ ] Default, hover, focus-visible, active, disabled styled
- [ ] Visual state derived from ARIA or data attributes
- [ ] Focus ring visible on every background
- [ ] Nothing essential is hover-only

## Sources

- Tailwind, hover, focus, and other states: https://tailwindcss.com/docs/hover-focus-and-other-states
- MDN, :focus-visible: https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible
- WCAG 2.2 Understanding Focus Appearance: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html
