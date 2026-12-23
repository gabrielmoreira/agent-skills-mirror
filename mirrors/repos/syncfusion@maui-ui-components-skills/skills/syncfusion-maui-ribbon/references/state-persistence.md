# Saving and Restoring Ribbon State

Use this reference when the user wants to keep the Quick Access Toolbar, the minimized state, or the active layout between app sessions.

N> State export and import apply the layout, minimized state, and Quick Access Toolbar settings only on Windows and Mac Catalyst.

## Table of Contents

- [What the state contains](#what-the-state-contains)
- [Export and import](#export-and-import)
- [Automatic save with StateStore](#automatic-save-with-statestore)
- [Pinned items and state keys](#pinned-items-and-state-keys)
- [RibbonState fields](#ribbonstate-fields)

## What the state contains

The customization state covers:

- The position of the Quick Access Toolbar.
- The pinned items of the Quick Access Toolbar.
- Whether the toolbar shows command labels.
- Whether the ribbon is minimized.
- The active layout mode.

The selected tab is not part of the state.

## Export and import

`ExportState` returns a `RibbonState` that holds the current customization. `ImportState` applies a saved `RibbonState`.

```csharp
RibbonState state = ribbon.ExportState();

// Later, apply the saved state.
ribbon.ImportState(state);
```

`ImportState` behaves as follows:

- The pinned items replace the current pinned items. They are matched by `StateKey` in the saved order. Keys that no longer exist are ignored.
- The minimized state is restored only when `AllowMinimize` is `true`.
- The Quick Access Toolbar settings are not applied when the application sets `QuickAccessToolbar` itself.
- A `null` state changes nothing.

## Automatic save with StateStore

To load and save the state without calling the methods yourself, set `StateStore` to an object that implements `IRibbonStateStore`. The state is loaded once, when the ribbon is loaded. When `StateStore` is `null`, the ribbon uses a store backed by the application preferences.

`PersistenceId` (`string`) scopes the key of that default store. It applies only when `StateStore` is `null`. Give each ribbon in the same app a different `PersistenceId`. Otherwise the ribbons share one saved state and overwrite each other.

```xml
<ribbon:SfRibbon PersistenceId="DocumentRibbon" />
```

```csharp
ribbon.PersistenceId = "DocumentRibbon";
```

## Pinned items and state keys

The state identifies ribbon elements only by their `StateKey`. An element without a state key is not included in the pinned items, so it cannot be restored from the saved state.

Set a unique `StateKey` on every item that users can pin, and keep it stable across app versions.

## RibbonState fields

`RibbonState` is read-only. Its fields are:

| Property | Type | Description |
|----------|------|-------------|
| `ActiveLayoutMode` | `RibbonLayoutMode` | The layout that was active when the state was captured. |
| `IsMinimized` | `bool` | Whether the ribbon was minimized. |
| `PinnedItemKeys` | `IReadOnlyList<string>` | State keys of the pinned items, in toolbar order. |
| `QatPosition` | `RibbonQatPosition` | The Quick Access Toolbar position. |
| `ShowCommandLabels` | `bool` | Whether the toolbar showed command labels. |
