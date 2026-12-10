---
name: gas-design-tailwind-component-variants
description: Use for /gas-design-tailwind-component-variants. Use when long Tailwind class strings repeat across a codebase and you need component extraction with cva, tailwind-merge, @utility, and Prettier class sorting instead of @apply sprawl.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Managing Tailwind classes at scale

## Order of preference

1. **A component** (React, Vue, Svelte) that owns its classes. Duplication inside one component file is fine.
2. **Variants with cva** for components that have visual options.
3. **`@utility`** in CSS for a small, reusable, single-purpose utility (for example a scrollbar style).
4. **`@apply`** sparingly, for third-party markup you cannot add classes to.

```ts
import { cva, type VariantProps } from 'class-variance-authority';
import { twMerge } from 'tailwind-merge';
import clsx, { type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const badge = cva('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', {
  variants: {
    tone: { neutral: 'bg-muted text-foreground', success: 'bg-success/15 text-success', danger: 'bg-destructive/15 text-destructive' },
  },
  defaultVariants: { tone: 'neutral' },
});
export type BadgeProps = VariantProps<typeof badge>;
```

```css
@utility scrollbar-thin {
  scrollbar-width: thin;
}
```

## Hygiene

- Add `prettier-plugin-tailwindcss` so class order is consistent and diffs are readable.
- Use `cn()` whenever a component accepts `className`, so overrides win predictably.
- Review arbitrary values in code review; each is a missing token or a one-off.

## Pitfalls

- A `globals.css` full of `@apply` classes that recreate Bootstrap.
- Concatenated partial class names the scanner cannot detect.

## Checklist

- [ ] Repeated patterns extracted to components or cva variants
- [ ] `cn()` used for overrides
- [ ] Prettier plugin sorting classes
- [ ] `@apply` limited and justified

## Sources

- Tailwind, styling with utility classes: https://tailwindcss.com/docs/styling-with-utility-classes
- Tailwind, adding custom styles: https://tailwindcss.com/docs/adding-custom-styles
- cva docs: https://cva.style/docs
- prettier-plugin-tailwindcss: https://github.com/tailwindlabs/prettier-plugin-tailwindcss
