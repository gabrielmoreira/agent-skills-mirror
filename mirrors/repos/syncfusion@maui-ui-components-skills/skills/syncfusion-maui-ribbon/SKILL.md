---
name: syncfusion-maui-ribbon
description: Build and configure the Syncfusion .NET MAUI Ribbon (SfRibbon), a tabbed command bar with tabs, groups, command items, a Quick Access Toolbar, a backstage (File menu), galleries, screen tips, and Normal or Simplified layouts. Use this skill whenever the user mentions SfRibbon, Syncfusion ribbon, MAUI ribbon, ribbon tabs or groups, SfRibbonTab, SfRibbonGroup, SfRibbonButton, SfRibbonToggleButton, SfRibbonSplitButton, SfRibbonDropDownButton, SfRibbonMenuItem, SfRibbonComboBox, SfRibbonItemHost, SfRibbonItemsHost, SfRibbonGallery, SfRibbonBackstage, File menu or backstage view, Quick Access Toolbar or QAT, pinning items, ScreenTip, Simplified layout, contextual tab groups, minimize or AllowMinimize, RightPane, group Priority, tab selection (SelectedTab or SelectedIndex), gallery colors, ExportState or ImportState, StateStore, PersistenceId, or saving ribbon state. Also use it for an Office-style command bar in a .NET MAUI app. Do not use it for the plain Toolbar or Tab View controls.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing Ribbon in .NET MAUI

The .NET MAUI Ribbon (`SfRibbon`) is a tabbed command bar. On Windows and Mac Catalyst it shows the full ribbon. On Android and iOS it shows a compact bar with the selected tab's name, and opens a sheet with that tab's commands.

The hierarchy is always the same:

- **Tabs** (`SfRibbonTab`) hold the groups shown when the tab is selected.
- **Groups** (`SfRibbonGroup`) hold related items under a header.
- **Items** (buttons, toggle buttons, split and drop-down buttons, combo boxes, galleries, and hosted controls) hold the commands.

Several features, such as the Simplified layout, screen tips, the Quick Access Toolbar, minimizing, and state persistence, work only on desktop. Each reference file states the platform support.

## When to Use This Skill

Use this skill when you need to:

- **Build a ribbon:** Add tabs, groups, and command items to a .NET MAUI page
- **Add commands:** Use buttons, toggle buttons, split and drop-down buttons, combo boxes, and menu items
- **Show galleries:** Display gallery items with columns, grouping, selection, and hover preview
- **Configure the File menu:** Add a backstage with tab items, button items, and footer items
- **Customize the Quick Access Toolbar:** Pin items, set the position, and set command labels
- **Control layout:** Switch between the Normal and Simplified layouts, or hide items with `DisplayOptions`
- **Manage contextual tabs and minimizing:** Show tabs for a context, select tabs, or collapse the ribbon
- **Save ribbon state:** Export and import the customization, or save it automatically with `StateStore`

Do not use this skill for the plain Toolbar or Tab View controls. Use the Toolbar and Tab View skills for those controls.

## Component Overview

The Syncfusion .NET MAUI Ribbon (`SfRibbon`) offers:

- **Tabbed command structure:** Tabs, groups, and items organized in a fixed hierarchy
- **Item types:** Buttons, toggle buttons, split buttons, drop-down buttons, menu items, combo boxes, galleries, and hosted controls
- **Layouts:** Normal and Simplified layouts on desktop
- **Quick Access Toolbar:** Pinned commands that stay visible above the ribbon
- **Backstage:** A File menu view with tab items, button items, and footer items
- **Screen tips:** Title and text tips with template customization
- **Contextual tab groups:** Tabs that appear only for a selected context
- **Minimizing and right pane:** Collapse the ribbon and show extra content (desktop)
- **State persistence:** Export and import the customization, or save it automatically

## Documentation and Navigation Guide

Read only the reference that matches the task.

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- NuGet package, handler registration in `MauiProgram.cs`, namespaces
- Building a first ribbon in XAML or C#
- Handling button clicks

### Tabs, Groups, and Items
📄 **Read:** [references/tabs-groups-items.md](references/tabs-groups-items.md)
- Tab and group properties, launcher button, group priority
- Button, toggle, split, drop-down, and menu item types
- Combo box, item host, and items host (multi-row blocks)
- Size modes and desktop versus mobile behavior

### Layouts
📄 **Read:** [references/layouts.md](references/layouts.md)
- Normal versus Simplified layout (desktop only)
- Setting the layout at startup and switching at run time
- Item visibility with `DisplayOptions` and the overflow menu

### Backstage (File Menu)
📄 **Read:** [references/backstage.md](references/backstage.md)
- Tab items, button items, separators, footer items
- Opening and closing the backstage
- Selection and the back button

### Quick Access Toolbar
📄 **Read:** [references/quick-access-toolbar.md](references/quick-access-toolbar.md)
- Adding items, pinning and unpinning in code and in the UI
- Position, command labels, and the customize menu

### Gallery
📄 **Read:** [references/gallery.md](references/gallery.md)
- Gallery items, item size, columns, grouping
- Selection, disabled items, data binding, hover preview

### Screen Tips
📄 **Read:** [references/screen-tips.md](references/screen-tips.md)
- Title and text of a screen tip
- Customizing the title and text with templates

### Events and Methods
📄 **Read:** [references/events-and-methods.md](references/events-and-methods.md)
- Event arguments for each event
- `ExportState`, `ImportState`, `SelectItem`, and `Pin`, `Unpin`, `IsPinned`

### Advanced Features
📄 **Read:** [references/advanced-features.md](references/advanced-features.md)
- Contextual tab groups that appear for a context (desktop)
- Tab selection rules for `SelectedTab` and `SelectedIndex`
- Minimizing the ribbon with `AllowMinimize` and `IsMinimized` (desktop)
- Right pane content and group resize priority (desktop)

### State Persistence
📄 **Read:** [references/state-persistence.md](references/state-persistence.md)
- `ExportState` and `ImportState` for saving the customization
- `StateStore`, `PersistenceId`, and `StateKey` for automatic save
- `RibbonState` fields (desktop)

### Customization
📄 **Read:** [references/customization.md](references/customization.md)
- Colors for contextual tab groups and gallery items
- Selected gallery item colors
- Screen tip title and text templates
- Theme behavior
