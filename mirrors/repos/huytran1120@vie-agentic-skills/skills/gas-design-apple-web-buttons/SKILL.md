---
name: gas-design-apple-web-buttons
description: Use for /gas-design-apple-web-buttons. Use when building Apple-quality buttons on the web (React and Tailwind or plain CSS): pill and rounded shapes, hierarchy, press feedback, focus rings, loading states, 44 px targets, and reduced motion.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Apple-quality buttons on the web

You cannot use system controls on the web, so you rebuild the qualities that make them feel right: clear hierarchy, generous target, immediate press feedback, and calm motion.

## Recipe

```tsx
const button = cva(
  'relative inline-flex min-h-11 min-w-11 select-none items-center justify-center gap-2 rounded-full px-5 ' +
  'text-[15px] font-medium tracking-[-0.01em] transition-[transform,background-color,box-shadow] duration-150 ease-out ' +
  'active:scale-[0.97] motion-reduce:active:scale-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
  'disabled:opacity-40 disabled:pointer-events-none',
  {
    variants: {
      kind: {
        prominent: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
        secondary: 'bg-foreground/[0.06] text-foreground hover:bg-foreground/10',
        plain: 'bg-transparent text-primary hover:bg-primary/10',
        destructive: 'bg-destructive/10 text-destructive hover:bg-destructive/15',
      },
    },
    defaultVariants: { kind: 'secondary' },
  }
);

export function Button({ kind, loading, children, ...props }: Props) {
  return (
    <button className={button({ kind })} aria-busy={loading || undefined} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner className="size-4" aria-hidden />}
      <span>{children}</span>
    </button>
  );
}
```

## Details that matter

- **Target:** `min-h-11` (44 px) even when the visual pill is smaller; extend with padding or a pseudo-element.
- **Press:** a small scale (0.96 to 0.98) and a darker fill, starting instantly on pointer down.
- **Hierarchy:** one prominent button per view; others secondary or plain, as in `gas-design-apple-buttons`.
- **Type:** system font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui`) only where licensing allows; SF Pro is licensed for Apple-platform UI mockups, so check the font license before shipping it as a web font.
- **Translucent buttons** over imagery: `backdrop-filter: blur()` plus a tint, with a solid fallback when `prefers-reduced-transparency` or no support (`gas-design-apple-materials`).
- **Loading:** keep width stable, show spinner and a present-participle label.

## Pitfalls

- Removing focus outlines for looks.
- Using `div` instead of `button`, which loses keyboard and form behavior.
- A press animation that waits for the click event instead of pointer down.

## Checklist

- [ ] 44 px minimum target
- [ ] Press feedback on pointer down, reduced-motion safe
- [ ] Visible focus ring on every variant
- [ ] Loading state keeps width and announces busy
- [ ] Font license checked

## Sources

- HIG, Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- WCAG 2.2 Understanding Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- MDN, backdrop-filter: https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
- Apple Fonts: https://developer.apple.com/fonts/
- WAI-ARIA APG, button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/button/
