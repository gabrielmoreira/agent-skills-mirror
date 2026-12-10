---
name: gas-design-ix-command-palette
description: Use for /gas-design-ix-command-palette. Use when adding a command palette (Cmd or Ctrl+K) for power users: command inventory, fuzzy search, grouping, recent items, shortcuts shown inline, and accessible combobox behavior.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Command palettes

## Workflow

1. **Inventory commands**: navigation targets, create actions, settings, and context actions for the current page.
2. **Open with Cmd+K / Ctrl+K** and a visible button or search field that shows the shortcut, so it is discoverable.
3. **Search**: fuzzy match on names and synonyms ("new", "create", "add"). Rank recent and contextual commands first.
4. **Group** results (Navigation, Actions, Recent) with headings.
5. **Show shortcuts** next to commands so people learn them.
6. **Accessibility**: it is a combobox with a listbox; arrow keys move, Enter runs, Escape closes, focus returns to where it was.

```tsx
import { Command } from 'cmdk';

<Command.Dialog open={open} onOpenChange={setOpen} label="Command menu">
  <Command.Input placeholder="Type a command or search" />
  <Command.List>
    <Command.Empty>No results.</Command.Empty>
    <Command.Group heading="Actions">
      <Command.Item onSelect={newProject} keywords={['create', 'add']}>New project <kbd>N</kbd></Command.Item>
    </Command.Group>
  </Command.List>
</Command.Dialog>
```

shadcn/ui ships a `command` component built on cmdk.

## Pitfalls

- A palette as the only way to reach a feature.
- Shortcut that conflicts with the browser or screen reader keys.

## Checklist

- [ ] Discoverable trigger plus shortcut
- [ ] Synonyms and recent items
- [ ] Combobox keyboard behavior and focus restore
- [ ] Every command also reachable elsewhere

## Sources

- cmdk: https://github.com/pacocoursey/cmdk
- WAI-ARIA APG, Combobox Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
