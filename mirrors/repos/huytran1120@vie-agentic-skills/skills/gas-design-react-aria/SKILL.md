---
name: gas-design-react-aria
description: Use for /gas-design-react-aria. Use when a custom React widget (select, combobox, date picker, menu, tabs) must be fully accessible and you want tested hooks or primitives instead of hand-written ARIA.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Accessible widgets with tested primitives

Custom widgets fail accessibility more than any other UI. Use a library whose behavior was tested with real assistive tech, then style it.

## Choose a foundation

| Need | Good options |
|---|---|
| Unstyled primitives you style with Tailwind | Radix Primitives, Base UI, React Aria Components |
| Hooks for full control of markup | React Aria hooks |
| Already using shadcn/ui | Its components wrap Radix or Base UI (`gas-design-shadcn-primitives`) |

## Workflow

1. Find the matching WAI-ARIA Authoring Practices pattern (combobox, dialog, tabs, menu button). Read its keyboard table.
2. Pick the primitive that implements that pattern.
3. Style only. Do not remove focus rings, roles, or keyboard handlers.
4. Test with keyboard only, then a screen reader (`gas-design-hcd-screen-readers`).

```tsx
import { ComboBox, Input, ListBox, ListBoxItem, Popover, Label } from 'react-aria-components';

<ComboBox>
  <Label>Country</Label>
  <Input className="rounded-md border px-3 py-2" />
  <Popover><ListBox>{countries.map(c => <ListBoxItem key={c.id}>{c.name}</ListBoxItem>)}</ListBox></Popover>
</ComboBox>
```

## Rules

- Native HTML first: a `<select>` or `<dialog>` may be all you need.
- No ARIA is better than wrong ARIA.
- Every control has a visible label or an accessible name.

## Pitfalls

- A `div` with `onClick` and no role, tabIndex, or key handling.
- Restyling `:focus` to `outline: none` with no replacement.
- Testing only with a mouse.

## Checklist

- [ ] APG pattern identified and followed
- [ ] Built on a tested primitive or native element
- [ ] Keyboard table from APG verified by hand
- [ ] Screen reader announces name, role, and state

## Sources

- React Aria: https://react-spectrum.adobe.com/react-aria/
- WAI-ARIA Authoring Practices Guide, Patterns: https://www.w3.org/WAI/ARIA/apg/patterns/
- Radix Primitives introduction: https://www.radix-ui.com/primitives/docs/overview/introduction
- Base UI: https://base-ui.com/
