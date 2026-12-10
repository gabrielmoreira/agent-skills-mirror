---
name: gas-design-ix-dialogs
description: Use for /gas-design-ix-dialogs. Use when choosing between modal dialogs, non-modal panels, sheets, and inline expansion, and building accessible dialogs with the native dialog element or a primitive.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dialogs

## Choose

| Need | Pattern |
|---|---|
| Must decide before continuing | Modal dialog |
| Side task while seeing the page | Non-modal panel or drawer |
| Short choice tied to a control | Popover or menu |
| More detail of one item | Inline expansion or a new page |

Modals interrupt. Use them sparingly.

## Accessible modal requirements

- Focus moves into the dialog on open, is trapped inside, and returns to the trigger on close.
- Escape closes (unless data would be lost; then confirm).
- `role="dialog"` with `aria-modal="true"` and an accessible name from the title.
- The page behind is inert.

The native element handles much of this:

```html
<button onclick="dlg.showModal()">Edit profile</button>
<dialog id="dlg" aria-labelledby="dlg-title">
  <h2 id="dlg-title">Edit profile</h2>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="save">Save</button>
  </form>
</dialog>
```

## Pitfalls

- Modals on page load.
- Nested modals.
- Close button only, no Escape, no visible title.

## Checklist

- [ ] Modal justified over inline or non-modal options
- [ ] Focus in, trapped, and restored
- [ ] Escape and explicit close
- [ ] Named by its title

## Sources

- WAI-ARIA APG, Dialog (Modal) Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- MDN, dialog element: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
- Nielsen Norman Group, Modal and Nonmodal Dialogs: https://www.nngroup.com/articles/modal-nonmodal-dialog/
