---
name: gas-design-ix-toasts
description: Use for /gas-design-ix-toasts. Use when designing toasts and transient notifications: what deserves one, placement, duration, actions like undo, stacking, and live-region announcements.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Toasts and notifications

## What deserves a toast

- Confirmation of a background action ("Saved", "Archived, Undo").
- Not errors that need fixing (put those inline), and not critical information.

## Rules

- Short text, one optional action (Undo, View).
- Duration long enough to read and act: several seconds, longer with an action; pause on hover and focus.
- Consistent placement (often bottom center on mobile, a bottom or top corner on desktop), away from primary controls.
- Stack at most a few; collapse older ones.
- Announce politely: `role="status"` (polite) for confirmations; reserve `role="alert"` for urgent messages.
- Keyboard reachable action, and a way to dismiss.

```tsx
<div role="status" aria-live="polite" className="fixed bottom-4 left-1/2 -translate-x-1/2">
  {toast && <div className="rounded-lg bg-foreground px-4 py-3 text-background">{toast.text} <button onClick={toast.undo}>Undo</button></div>}
</div>
```

Render the live region once at app start; then change its content.

## Pitfalls

- Toasts for every click.
- Error toasts that vanish before the user reads them.
- A live region created at the same moment as its message, which some screen readers miss.

## Checklist

- [ ] Toast used only for transient confirmations
- [ ] Duration and pause on hover or focus
- [ ] Polite live region present from load
- [ ] Action reachable by keyboard

## Sources

- WAI-ARIA APG, Alert Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/alert/
- MDN, aria-live: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live
- Nielsen Norman Group, Indicators, Validations, and Notifications: https://www.nngroup.com/articles/indicators-validations-notifications/
