# Layouts in the .NET MAUI Ribbon

The Normal and Simplified layouts are supported only on Windows and Mac Catalyst. They are not supported on Android and iOS.

## Table of Contents

- [Differences between the layouts](#differences-between-the-layouts)
- [Enable the layouts](#enable-the-layouts)
- [Set the layout at startup](#set-the-layout-at-startup)
- [Switch between the layouts](#switch-between-the-layouts)
- [Item visibility](#item-visibility)
- [Overflow menu](#overflow-menu)

## Differences between the layouts

| Behavior | Normal layout | Simplified layout |
|----------|---------------|-------------------|
| Item arrangement | Up to three rows per group. | A single row. |
| Item visibility | Every item is shown. | Based on `DisplayOptions`. |
| Overflow | Not used. | Overflow items go in a menu. |

The Simplified layout uses less vertical space.

## Enable the layouts

`LayoutModeOptions` on `SfRibbon` sets the allowed layouts. It is a flags enumeration of `RibbonLayoutModeOptions`:

- `Normal`: Only the Normal layout.
- `Simplified`: Only the Simplified layout.
- `Normal, Simplified`: Both. This is the default.

If the active layout is removed from the options, the remaining layout becomes active.

## Set the layout at startup

`ActiveLayoutMode` sets the layout in use. The default is `Normal`.

```xml
<ribbon:SfRibbon LayoutModeOptions="Simplified" ActiveLayoutMode="Simplified">
    <ribbon:SfRibbon.Tabs>
        <ribbon:SfRibbonTab Header="Home">
            <ribbon:SfRibbonGroup Header="Clipboard">
                <ribbon:SfRibbonButton Text="Paste" />
                <ribbon:SfRibbonButton Text="Cut" />
                <ribbon:SfRibbonButton Text="Copy" />
            </ribbon:SfRibbonGroup>
        </ribbon:SfRibbonTab>
    </ribbon:SfRibbon.Tabs>
</ribbon:SfRibbon>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbon ribbon = new SfRibbon
{
    LayoutModeOptions = RibbonLayoutModeOptions.Simplified,
    ActiveLayoutMode = RibbonLayoutMode.Simplified
};
```

## Switch between the layouts

When `LayoutModeOptions` allows both layouts, the ribbon shows a toggle at the end of the tab strip. Users select it to switch. To switch in code, set `ActiveLayoutMode`. It supports two-way binding.

```csharp
ribbon.LayoutModeOptions = RibbonLayoutModeOptions.Normal | RibbonLayoutModeOptions.Simplified;
ribbon.ActiveLayoutMode = RibbonLayoutMode.Simplified;
```

The toggle is hidden when only one layout is allowed, unless `AllowMinimize` is `true`. In that case, the toggle minimizes and restores the ribbon.

## Item visibility

`DisplayOptions` on an item sets where it appears. It is a flags enumeration of `RibbonDisplayOptions`:

- `Normal`: Shown only in the Normal layout.
- `Simplified`: Shown in the single row. This is the default.
- `Overflow`: Shown only in the overflow menu of the Simplified layout.

The Normal layout always shows every item. The valid combinations are:

| DisplayOptions | Normal layout | Simplified layout |
|----------------|---------------|-------------------|
| `Normal` | Shown. | Not shown. |
| `Simplified` | Shown. | Shown in the row. |
| `Overflow` | Shown. | In the overflow menu only. |
| `Simplified, Overflow` | Shown. | In the row and the overflow menu. |

```xml
<ribbon:SfRibbonGroup Header="Clipboard">
    <ribbon:SfRibbonButton Text="Paste" DisplayOptions="Simplified" />
    <ribbon:SfRibbonButton Text="Cut" DisplayOptions="Normal" />
    <ribbon:SfRibbonButton Text="Copy" DisplayOptions="Overflow" />
</ribbon:SfRibbonGroup>
```

## Overflow menu

In the Simplified layout, the overflow menu appears when at least one item has `Overflow`. By default, all groups share one tab-level menu, with a section per group. Set `OverflowItemDisplayMode` to `RibbonOverflowMode.GroupLevel` to give each group its own menu.

```xml
<ribbon:SfRibbonGroup Header="Clipboard" OverflowItemDisplayMode="GroupLevel">
    <ribbon:SfRibbonButton Text="Copy" DisplayOptions="Overflow" />
</ribbon:SfRibbonGroup>
```

## Troubleshooting

- **No layout toggle:** Only one layout is allowed and `AllowMinimize` is `false`. Allow both layouts, or set `AllowMinimize` to `true`.
- **An item is missing in the Simplified layout:** Its `DisplayOptions` lacks `Simplified`. Add the flag, or add `Overflow`.
