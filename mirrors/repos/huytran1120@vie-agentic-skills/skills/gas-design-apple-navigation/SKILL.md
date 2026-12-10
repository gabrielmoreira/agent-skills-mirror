---
name: gas-design-apple-navigation
description: Use for /gas-design-apple-navigation. Use when choosing navigation structure for Apple-style apps: tab bars, navigation bars and stacks, sidebars, toolbars, sheets, and when each fits on iPhone, iPad, and Mac.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Navigation structures

## Choose by structure of the app

| Structure | Component |
|---|---|
| A few peer top-level sections | Tab bar (iPhone, iPad); sidebar adaptable on iPad |
| Deep hierarchy of content | Navigation stack with navigation bar and back button |
| Many sections or a library on large screens | Sidebar (split view) |
| Actions on the current view | Toolbar |
| A focused, dismissible subtask | Sheet |
| A short list of choices from a control | Menu |

## HIG guidance worth memorizing

- Tab bars are for navigation between sections, not for actions. Keep the tab set stable; do not hide or disable tabs based on context.
- Keep tab and toolbar item counts small; use clear SF Symbols with short labels.
- Sheets present a focused task; give them clear Done or Cancel actions.
- Preserve each tab's navigation state when people switch tabs.

## Web carry-over

- Bottom tab bars on mobile web are fine for 3 to 5 peer destinations; give them `nav` landmarks and `aria-current="page"`.
- A sheet on the web is a dialog (`gas-design-ix-dialogs`).

## Checklist

- [ ] Navigation component chosen from structure, not taste
- [ ] Tabs navigate, toolbars act
- [ ] State preserved per tab
- [ ] Sheets have explicit dismiss actions

## Sources

- HIG, Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- HIG, Navigation bars: https://developer.apple.com/design/human-interface-guidelines/navigation-bars
- HIG, Sidebars: https://developer.apple.com/design/human-interface-guidelines/sidebars
- HIG, Toolbars: https://developer.apple.com/design/human-interface-guidelines/toolbars
- HIG, Sheets: https://developer.apple.com/design/human-interface-guidelines/sheets
