# Quick Access Toolbar in the .NET MAUI Ribbon

The Quick Access Toolbar (QAT) holds copies of frequently used ribbon items, so users can run them in one click. It is an `SfRibbonQuickAccessToolbar` assigned to `SfRibbon.QuickAccessToolbar`.

N> The Quick Access Toolbar is supported only on Windows and Mac Catalyst.

## Table of Contents

- [Add items](#add-items)
- [Pin and unpin in code](#pin-and-unpin-in-code)
- [Pin and unpin in the UI](#pin-and-unpin-in-the-ui)
- [Customize menu and More Commands](#customize-menu-and-more-commands)
- [Position](#position)
- [Command labels](#command-labels)
- [Remove items](#remove-items)

## Add items

The `QuickAccessToolbar` property always holds a toolbar, but a toolbar with no items is not shown. Items can come from three places:

- The `Items` collection of the toolbar.
- Code that calls `Pin`.
- The user, at run time.

N> `SfRibbonGallery`, `SfRibbonItemHost`, `SfRibbonItemsHost`, and `SfRibbonComboBox` cannot be used in the toolbar.

Items inside an `SfRibbonItemsHost` must be added to the toolbar's `Items` by hand. They do not appear in the customize menu, so users cannot pin them from there. If they are removed, add them again manually.

```xml
<ribbon:SfRibbon>
    <ribbon:SfRibbon.QuickAccessToolbar>
        <ribbon:SfRibbonQuickAccessToolbar>
            <ribbon:SfRibbonButton Text="Save" Icon="save.png" Command="{Binding SaveCommand}" />
            <ribbon:SfRibbonButton Text="Undo" Icon="undo.png" Command="{Binding UndoCommand}" />
        </ribbon:SfRibbonQuickAccessToolbar>
    </ribbon:SfRibbon.QuickAccessToolbar>
</ribbon:SfRibbon>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbonQuickAccessToolbar quickAccessToolbar = new SfRibbonQuickAccessToolbar();
quickAccessToolbar.Items.Add(new SfRibbonButton { Text = "Save", Icon = "save.png", Command = viewModel.SaveCommand });
quickAccessToolbar.Items.Add(new SfRibbonButton { Text = "Undo", Icon = "undo.png", Command = viewModel.UndoCommand });

SfRibbon ribbon = new SfRibbon { QuickAccessToolbar = quickAccessToolbar };
```

## Pin and unpin in code

`SfRibbonQuickAccessToolbar` has three methods for items that already exist in the ribbon:

- **Pin**: Adds a copy to the end of the toolbar. Returns `true` if a copy was added.
- **Unpin**: Removes the copy. Returns `true` if one was removed.
- **IsPinned**: Returns `true` if the item has a copy in the toolbar.

```csharp
SfRibbonButton pasteButton = new SfRibbonButton { Text = "Paste", Icon = "paste.png" };

bool isPinned = ribbon.QuickAccessToolbar.Pin(pasteButton);
bool hasCopy = ribbon.QuickAccessToolbar.IsPinned(pasteButton);
bool isUnpinned = ribbon.QuickAccessToolbar.Unpin(pasteButton);
```

The copy runs the source item's command and stays in sync with its `Text`, `Icon`, and `IsEnabled`. For a toggle button, `IsChecked` syncs both ways.

`Pin` returns `false` when the item is already pinned, is `null`, is an unsupported type, or has the same text as a pinned item (ignoring case). Give each item a unique `Text`.

## Pin and unpin in the UI

- **Add:** Right-click a ribbon item and select **Add to Quick Access Toolbar**.
- **Remove:** Right-click the item in the toolbar and select **Remove from Quick Access Toolbar**.

These entries appear only when the toolbar is not hidden.

## Customize menu and More Commands

The customize menu lists the pinnable ribbon items that have text. Selecting an entry pins or unpins it. Pinned items have a check mark.

The menu can also show:

- Your own `MenuItems`, placed after the ribbon entries.
- The **More Commands** entry, shown when `ShowMoreCommands` is `true`. This is the default.

```xml
<ribbon:SfRibbonQuickAccessToolbar>
    <ribbon:SfRibbonQuickAccessToolbar.MenuItems>
        <ribbon:SfRibbonMenuItem Text="Reset Toolbar" Command="{Binding ResetToolbarCommand}" />
    </ribbon:SfRibbonQuickAccessToolbar.MenuItems>
</ribbon:SfRibbonQuickAccessToolbar>
```

When the user selects **More Commands**, the ribbon opens its own **Customize quick access toolbar** dialog. Users can add and remove commands, reorder them with **Up** and **Down**, restore defaults with **Reset**, and change the position and command labels. Changes apply on **OK**.

To use your own dialog, handle `MoreCommandsRequested`. To hide the entry, set `ShowMoreCommands` to `false`.

```csharp
ribbon.QuickAccessToolbar.MoreCommandsRequested += OnMoreCommandsRequested;

private void OnMoreCommandsRequested(object? sender, EventArgs e)
{
    // Open the application's customization dialog.
}
```

## Position

`Position` (`RibbonQatPosition`) sets where the toolbar appears:

- `AboveRibbon`: Default.
- `BelowRibbon`: Below the ribbon.
- `Hide`: Hidden. Items are kept and reappear when the position changes.

```csharp
ribbon.QuickAccessToolbar.Position = RibbonQatPosition.BelowRibbon;
```

## Command labels

By default, toolbar items show only icons. Set `ShowCommandLabels` to `true` to show text beside the icon.

```csharp
ribbon.QuickAccessToolbar.ShowCommandLabels = true;
```

## Remove items

- Call `Unpin` with the source ribbon item.
- Remove the item from the `Items` collection.
- Select **Remove from Quick Access Toolbar** in the item's context menu.
- Select the pinned entry in the customize menu.

## Troubleshooting

- **The toolbar does not appear:** It has no items, or `Position` is `Hide`.
- **A gallery or combo box is not pinned:** These types are not supported in the toolbar. Pin a button that runs the same command.
- **`Pin` returns `false`:** The item is already pinned, is `null`, or shares its text with a pinned item.
