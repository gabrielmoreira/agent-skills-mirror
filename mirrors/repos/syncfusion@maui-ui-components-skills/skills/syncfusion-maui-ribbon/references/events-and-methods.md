# Events and Methods in the .NET MAUI Ribbon

Use this reference to handle ribbon interactions and to save or restore ribbon state.

N> Prerequisite: install the `Syncfusion.Maui.Ribbon` package and configure the Ribbon as described in the Getting Started section of this skill.

## Table of Contents

- [Events](#events)
- [Methods](#methods)

## Events

| Event | Raised by | Event args |
|-------|-----------|------------|
| `SelectedTabChanged` | `SfRibbon` | `OldTab`, `NewTab` (may be `null`) |
| `LauncherButtonClick` | `SfRibbonGroup` | `Group`, `Handled` |
| `Click` | `SfRibbonButton`, `SfRibbonSplitButton`, `SfRibbonBackstageButtonItem` | `EventArgs` |
| `Checked` / `Unchecked` | `SfRibbonToggleButton` | `EventArgs` |
| `SelectionChanged` | `SfRibbonGallery`, `SfRibbonBackstage` | `OldItem`, `NewItem` |
| `ItemPointerEnter` / `ItemPointerExit` | `SfRibbonGallery` | `Item` |
| `MoreCommandsRequested` | `SfRibbonQuickAccessToolbar` | `EventArgs` |
| `BackButtonClick` | `SfRibbonBackstage` | `Backstage`, `Handled` |

### SelectedTabChanged

Raised once for each change of the selected tab. It is not raised when the same tab is assigned again.

```xml
<ribbon:SfRibbon x:Name="ribbon" SelectedTabChanged="OnSelectedTabChanged">
    <ribbon:SfRibbonTab Header="Home" />
    <ribbon:SfRibbonTab Header="Insert" />
</ribbon:SfRibbon>
```

```csharp
ribbon.SelectedTabChanged += OnSelectedTabChanged;

private void OnSelectedTabChanged(object? sender, SfRibbonSelectedTabChangedEventArgs e)
{
    SfRibbonTab? oldTab = e.OldTab;
    SfRibbonTab? newTab = e.NewTab;
}
```

### LauncherButtonClick

Raised before `LauncherButtonCommand` runs. Not raised when `ShowLauncherButton` is `false`. Set `e.Handled = true` to skip the command.

```csharp
fontGroup.LauncherButtonClick += OnFontLauncherButtonClick;

private void OnFontLauncherButtonClick(object? sender, SfRibbonLauncherClickedEventArgs e)
{
    // Open the font dialog.
    e.Handled = true;
}
```

### Click

- **SfRibbonButton**: Raised before the command runs.
- **SfRibbonSplitButton**: Raised for the primary part only. Opening the drop-down does not raise it.
- **SfRibbonBackstageButtonItem**: Raised after the command runs.

The event does not fire when the element is disabled.

```xml
<ribbon:SfRibbonButton x:Name="pasteButton" Text="Paste" Click="OnPasteButtonClick" />
```

```csharp
pasteButton.Click += OnPasteButtonClick;

private void OnPasteButtonClick(object? sender, EventArgs e)
{
    // Handle the click action.
}
```

### Checked and Unchecked

Raised when `IsChecked` becomes `true` or `false`, from a click or from code.

```csharp
boldButton.Checked += OnBoldButtonChecked;
boldButton.Unchecked += OnBoldButtonUnchecked;
```

### SelectionChanged

Available on `SfRibbonGallery` and `SfRibbonBackstage`. Both provide `OldItem` and `NewItem`. The value is `null` when nothing was selected.

```csharp
gallery.SelectionChanged += OnGallerySelectionChanged;
backstage.SelectionChanged += OnBackstageSelectionChanged;
```

For the details of each control's selection behavior, see the Gallery and Backstage sections of this skill.

### ItemPointerEnter and ItemPointerExit

Available on `SfRibbonGallery`. They support hover preview without changing the selection. `ItemPointerExit` also fires when the popup closes. These events are supported only on Windows and Mac Catalyst.

```csharp
gallery.ItemPointerEnter += this.OnItemPointerEnter;
gallery.ItemPointerExit += this.OnItemPointerExit;
```

### MoreCommandsRequested

Raised when the user selects **More Commands**. If it is not handled, the ribbon opens its own dialog. Supported only on Windows and Mac Catalyst.

```csharp
ribbon.QuickAccessToolbar.MoreCommandsRequested += OnMoreCommandsRequested;
```

### BackButtonClick

Raised after `BackButtonCommand` runs. Set `e.Handled = true` to keep the backstage open.

```csharp
backstage.BackButtonClick += OnBackButtonClick;

private void OnBackButtonClick(object? sender, SfRibbonBackstageBackButtonEventArgs e)
{
    // Keep the backstage open.
    e.Handled = true;
}
```

## Methods

### ExportState

`SfRibbon.ExportState()` returns a `RibbonState` with the current customization: the quick access toolbar position, its pinned items, whether command labels are shown, whether the ribbon is minimized, and the active layout mode. The selected tab is not included. Only elements with a `StateKey` are saved as pinned items.

```csharp
RibbonState state = ribbon.ExportState();
```

### ImportState

`SfRibbon.ImportState(state)` applies a saved state.

- Pinned items replace the current ones. They are matched by state key, in the saved order. Unknown keys are ignored.
- The minimized state is restored only when `AllowMinimize` is `true`.
- Quick access toolbar settings are not applied when the application sets `QuickAccessToolbar` itself.
- A `null` state changes nothing.

```csharp
RibbonState state = ribbon.ExportState();

// Apply the saved state later.
ribbon.ImportState(state);
```

The layout mode, minimized state, and toolbar settings apply only on Windows and Mac Catalyst. To save and load state automatically, set the `StateStore` property.

### SelectItem

`SfRibbonBackstage.SelectItem(item)` selects an enabled tab item in `Items`. It returns `true` if the selection changed, and `false` otherwise. Unlike setting `SelectedItem`, it does not throw for an item that cannot be selected.

```csharp
bool isChanged = backstage.SelectItem(printItem);
```

### Pin, Unpin, and IsPinned

`SfRibbonQuickAccessToolbar` has three methods for copies of ribbon items.

- **Pin**: Returns `true` if a copy was added. Returns `false` for `null`, an already-pinned item, an unsupported item (such as a gallery or item host), or a duplicate text (ignoring case).
- **Unpin**: Returns `true` if a copy was removed.
- **IsPinned**: Returns `true` if the item has a copy.

```csharp
bool isPinned = ribbon.QuickAccessToolbar.Pin(pasteButton);
bool hasCopy = ribbon.QuickAccessToolbar.IsPinned(pasteButton);
bool isUnpinned = ribbon.QuickAccessToolbar.Unpin(pasteButton);
```

## Troubleshooting

- **A handler never runs on a button:** The button is disabled. Disabled elements raise no events.
- **`ImportState` throws:** The saved layout is not allowed by `LayoutModeOptions`.
- **`SelectionChanged` does not fire for the same item:** This is by design. It fires only when the selection changes.
