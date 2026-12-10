---
name: gas-design-ds-component-api
description: Use for /gas-design-ds-component-api. Use when designing the props API of design-system components: naming, variants versus composition, controlled and uncontrolled state, polymorphism and asChild, accessibility by default, and stability.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Component API design

## Principles

1. **Accessible by default**: correct semantics, keyboard, and focus without extra props.
2. **Few props, clear names**: `variant`, `size`, `disabled`, `onValueChange`. Match HTML names where they exist.
3. **Variants for visual options, composition for structure** (`gas-design-react-composition`).
4. **Controlled and uncontrolled**: `value` plus `onValueChange`, or `defaultValue`.
5. **Extensible**: forward refs, spread native props, accept `className` merged with `cn()`.
6. **Polymorphism** with `asChild` (render the child element) instead of `as` props that complicate types.
7. **No layout margins** on components; parents control spacing.
8. **Stable**: renaming a prop is a breaking change (`gas-design-ds-governance`).

```tsx
type ButtonProps = React.ComponentPropsWithoutRef<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };
```

## Review questions

- Can a consumer achieve the top ten use cases without overrides?
- Is any prop a boolean that should be a variant?
- Does every interactive part have an accessible name path?

## Checklist

- [ ] Semantics and keyboard built in
- [ ] Variant versus composition decisions explicit
- [ ] Controlled and uncontrolled supported where state exists
- [ ] Refs, native props, and className pass through

## Sources

- Radix Primitives, Composition: https://www.radix-ui.com/primitives/docs/guides/composition
- cva docs: https://cva.style/docs
- GitHub Primer: https://primer.style/
