# Primitive accessibility

Each primitive ships with these. Visual states and `aria-*` states change together, never one without the other.

| Primitive | Role and name | Keyboard map | Focus | States that must follow the visuals |
|---|---|---|---|---|
| Button | Native `<button>`. Name from its text, or `aria-label` for icon-only | Enter and Space activate | Visible focus ring from a token | `disabled` (native), `aria-pressed` for toggles, `aria-busy` while loading |
| Input | Native `<input>` with a `<label>` | Native | Visible focus ring | `aria-invalid` and `aria-describedby` pointing at the error text |
| Select | Native `<select>` where possible. A custom one is a listbox | Arrows move, Enter picks, Escape closes, type to jump | Focus stays on the trigger or the active option | `aria-expanded`, `aria-activedescendant`, `aria-selected` |
| Dialog | `role="dialog"`, `aria-modal="true"`, named by its title | Escape closes. Tab cycles inside | Focus moves into the dialog on open, is trapped inside, returns to the opener on close | Background content inert while open |
| Menu | Trigger button plus `role="menu"` with `menuitem` children | Arrows move, Enter activates, Escape closes and returns focus | Roving focus inside the menu | `aria-expanded` on the trigger |
| Tabs | `role="tablist"`, `tab`, `tabpanel` | Left and Right move between tabs. Home and End jump | Only the active tab is in the tab order | `aria-selected`, `aria-controls` |
| Tooltip | `role="tooltip"`, linked by `aria-describedby` | Shows on focus as well as hover. Escape hides | Never takes focus | Never the only place important text lives |

## Checks per primitive

1. Walk it with the keyboard only.
2. Check the accessible name in the browser's accessibility tree.
3. Toggle each visual state and confirm the matching `aria-*` state changes.
4. Run the project's automated accessibility scanner on its specimen page.
