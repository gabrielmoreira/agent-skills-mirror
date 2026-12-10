---
name: gas-design-tailwind-theme-tokens
description: Use for /gas-design-tailwind-theme-tokens. Use when turning a design system's tokens (color, type, spacing, radius, shadow, breakpoints) into Tailwind v4 @theme variables so utilities and CSS share one source.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Design tokens as Tailwind theme variables

In v4, every `@theme` variable creates utilities and is also a CSS variable you can use anywhere.

## Namespaces

| Namespace | Generates |
|---|---|
| `--color-*` | `bg-*`, `text-*`, `border-*`, `fill-*` ... |
| `--font-*` | `font-*` families |
| `--text-*` | font sizes (with optional `--text-*--line-height`) |
| `--spacing` | the base for `p-4`, `gap-3`, `w-10` ... |
| `--radius-*` | `rounded-*` |
| `--shadow-*` | `shadow-*` |
| `--breakpoint-*` | responsive variants |
| `--ease-*`, `--animate-*` | transitions and animations |

```css
@import "tailwindcss";
@theme {
  --color-*: initial;          /* drop the default palette if the brand replaces it */
  --color-ink: oklch(0.2 0.02 260);
  --color-paper: oklch(0.99 0.005 90);
  --color-accent: oklch(0.65 0.2 30);
  --text-display: 3.5rem;
  --text-display--line-height: 1.05;
  --radius-card: 1rem;
  --ease-snappy: cubic-bezier(0.2, 0, 0, 1);
}
```

## Workflow

1. Get tokens from the source of truth (`gas-design-ds-tokens`). If they come from a token pipeline, generate this CSS rather than hand-copying (`gas-design-ds-token-pipeline`).
2. Separate primitive tokens (ramps) from semantic tokens (surface, text, border). Semantic tokens referencing primitives can use `@theme inline`.
3. Reset namespaces you replace so stray default utilities do not leak in.
4. Use `var(--color-accent)` in custom CSS instead of hex values.

## Pitfalls

- Arbitrary values (`text-[17px]`, `bg-[#3b82f6]`) spreading because a token was missing. Add the token.
- Semantic names in the primitive layer (`--color-blue: var(--danger)`).

## Checklist

- [ ] All brand tokens in `@theme`
- [ ] Unused default namespaces reset
- [ ] No hard-coded hex in components
- [ ] Arbitrary values reviewed and replaced by tokens

## Sources

- Tailwind theme variables: https://tailwindcss.com/docs/theme
- Tailwind colors: https://tailwindcss.com/docs/colors
- Adding custom styles: https://tailwindcss.com/docs/adding-custom-styles
