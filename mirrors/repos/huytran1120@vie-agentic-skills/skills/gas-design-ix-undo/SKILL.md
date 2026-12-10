---
name: gas-design-ix-undo
description: Use for /gas-design-ix-undo. Use when deciding between confirmation dialogs and undo for destructive or bulk actions, and implementing soft delete with an undo window.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Undo over confirm

Confirmation dialogs become habit; people click through them. Undo lets people act fast and recover.

## Decide

| Action | Pattern |
|---|---|
| Reversible (archive, move, delete to trash) | Do it, show an undo toast for several seconds |
| Irreversible and costly (delete account, wipe data) | Confirmation that names the object and consequence, possibly typed confirmation |
| Bulk on many items | Undo plus a clear count ("12 emails archived") |

## Implementing undo

1. Soft delete: mark the record, hide it, schedule the hard delete.
2. Toast with "Undo" button, keyboard reachable, long enough to act (`gas-design-ix-toasts`).
3. If the user navigates away, keep the undo available or commit.

## Confirmation dialogs that work

- Title states the action and object: "Delete project Apollo?"
- Explain consequences in one line.
- Button labels are verbs ("Delete project"), not "OK".
- Destructive button not the default focus.

## Checklist

- [ ] Reversible actions use undo, not confirm
- [ ] Irreversible actions confirm with specific labels
- [ ] Undo window long enough and keyboard reachable

## Sources

- Aza Raskin, Never Use a Warning When You Mean Undo (A List Apart): https://alistapart.com/article/neveruseawarning/
- Nielsen Norman Group, Confirmation Dialogs: https://www.nngroup.com/articles/confirmation-dialog/
