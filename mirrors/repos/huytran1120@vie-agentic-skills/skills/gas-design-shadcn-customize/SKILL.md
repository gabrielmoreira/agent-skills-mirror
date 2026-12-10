---
name: gas-design-shadcn-customize
description: Use for /gas-design-shadcn-customize. Use when extending a shadcn/ui component with new variants, sizes, or behavior, using cva and cn so the change stays type-safe and merge-friendly.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Customizing shadcn components safely

## Workflow

1. Open the copied component (for example `components/ui/button.tsx`). Find its `cva` definition.
2. Add variants and sizes there, not with one-off `className` overrides at call sites.

```tsx
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        success: 'bg-success text-success-foreground hover:bg-success/90',
      },
      size: { sm: 'h-8 px-3', default: 'h-10 px-4', lg: 'h-11 px-6', icon: 'size-10' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);
```

3. Keep `className` last in `cn(...)` so callers can still adjust layout. `tailwind-merge` resolves conflicts.
4. Wrap rather than fork when behavior differs a lot: `ConfirmButton` composes `Button` and `AlertDialog`.
5. Write a story per variant (`gas-design-ds-storybook`).

## Rules

- Variants describe intent (`destructive`, `success`), not appearance (`red`).
- New colors go through theme variables first (`gas-design-shadcn-theming`).
- Do not remove the focus-visible ring classes.

## Pitfalls

- Call sites full of `className="bg-[#123] px-7"` that drift from the system.
- Editing the component without noting it, so the next CLI update overwrites it.

## Checklist

- [ ] Variant added in `cva`, typed via `VariantProps`
- [ ] Theme token exists for any new color
- [ ] Focus and disabled styles intact
- [ ] Story or example per variant

## Sources

- cva docs: https://cva.style/docs
- tailwind-merge: https://github.com/dcastil/tailwind-merge
- shadcn/ui docs: https://ui.shadcn.com/docs
