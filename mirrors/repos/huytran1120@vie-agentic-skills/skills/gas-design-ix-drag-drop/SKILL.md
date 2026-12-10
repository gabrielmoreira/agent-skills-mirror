---
name: gas-design-ix-drag-drop
description: Use for /gas-design-ix-drag-drop. Use when building drag and drop (reorder lists, kanban, file upload): pointer and touch handling, drop indicators, auto-scroll, and keyboard and screen reader alternatives.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Drag and drop

## Workflow

1. **Signal draggability**: a handle (grip icon) and a `grab` cursor.
2. **Lift feedback**: the dragged item elevates; the origin shows a placeholder.
3. **Drop indicators**: a line or slot where it will land; invalid targets look invalid.
4. **Auto-scroll** near container edges.
5. **Keyboard alternative**: focus the handle, Space to pick up, arrows to move, Space to drop, Escape to cancel, with live-region announcements. WCAG 2.2 also requires a single-pointer alternative to dragging (for example "Move up" and "Move down" buttons, or a menu).
6. **Persist** the order optimistically with rollback (`gas-design-ix-optimistic-ui`).

```tsx
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';

const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
);
```

## Pitfalls

- Drag-only reordering with no other way.
- Drag that starts on any tiny movement and breaks scrolling on touch (use activation constraints and `touch-action`).

## Checklist

- [ ] Handle and cursor signal draggability
- [ ] Drop target and placeholder visible
- [ ] Keyboard and single-pointer alternatives
- [ ] Announcements during keyboard drag

## Sources

- dnd kit: https://dndkit.com/
- MDN, Pointer events: https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
