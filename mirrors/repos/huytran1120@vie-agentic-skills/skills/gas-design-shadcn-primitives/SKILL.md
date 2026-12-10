---
name: gas-design-shadcn-primitives
description: Use for /gas-design-shadcn-primitives. Use when you need to understand or swap the headless primitives under shadcn/ui (Radix or Base UI) to fix focus, portal, keyboard, or composition behavior.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# The primitives under shadcn/ui

Dialogs, popovers, menus, selects, and tooltips in shadcn are thin styled wrappers over headless primitives. Behavior bugs are usually primitive questions.

## Workflow

1. Open the component file and see which primitive it imports (for example `@radix-ui/react-dialog`, or the Base UI equivalent in newer styles).
2. Read that primitive's docs for the part you are changing: `Portal`, `asChild`, controlled `open`, `modal`, focus props.
3. Fix behavior with primitive props, not custom event hacks.

Common fixes:

| Symptom | Primitive-level fix |
|---|---|
| Focus returns to the wrong element on close | Use the close-auto-focus handler the primitive exposes, or restore focus to a ref |
| Dialog inside a dropdown closes both | Open the dialog from state after the menu closes |
| Popover clipped by overflow | Render in the primitive's `Portal` |
| Custom trigger loses a11y props | Use `asChild` and forward ref and props |
| Non-modal side panel | Set the primitive's `modal={false}` |

## Rules

- Keep the WAI-ARIA pattern intact: roles, `aria-expanded`, focus trap for modal dialogs (`gas-design-ix-dialogs`).
- Do not nest two interactive triggers.
- Mixing Radix and Base UI components in one app is possible but doubles concepts; pick one per project when you can.

## Pitfalls

- `onClick` with `preventDefault` sprinkled to stop unwanted closes.
- Removing `Portal` and then fighting z-index.

## Checklist

- [ ] Primitive identified for the component in question
- [ ] Fix uses documented primitive props
- [ ] Keyboard and focus re-tested after the fix

## Sources

- Radix Primitives introduction: https://www.radix-ui.com/primitives/docs/overview/introduction
- Radix composition guide: https://www.radix-ui.com/primitives/docs/guides/composition
- Base UI: https://base-ui.com/
- WAI-ARIA APG, modal dialog pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
