# Advanced Features in the .NET MAUI Ribbon

This reference covers contextual tab groups, minimizing the ribbon, the right pane, group resize priority, and tab selection rules. Most of these features apply to Windows and Mac Catalyst only.

## Table of Contents

- [Contextual tab groups](#contextual-tab-groups)
- [Tab selection rules](#tab-selection-rules)
- [Minimize the ribbon](#minimize-the-ribbon)
- [Right pane](#right-pane)
- [Group resize priority](#group-resize-priority)

## Contextual tab groups

A contextual tab group is a colored set of extra tabs that appears only when a matching context applies, for example a picture tab when an image is selected. Its tabs are shown after the tabs in `SfRibbon.Tabs`, in the order of the groups.

`SfRibbon.ContextualTabGroups` is an `ObservableCollection<SfRibbonContextualTabGroup>`. Each group has these properties:

| Property | Type | Description |
|----------|------|-------------|
| `Header` | `string` | The header text of the group. Default `null`. |
| `Background` | `Color` | The background color of the tab headers in the group. `null` uses the theme color. |
| `TextColor` | `Color` | The text color of the tab headers in the group. `null` uses the theme color. |
| `IsVisible` | `bool` | Shows or hides the tabs of the group. Default `true`. |
| `SelectFirstTabOnVisible` | `bool` | Selects the first tab of the group when the group becomes visible after it has been added. Default `true`. |
| `Tabs` | `ObservableCollection<SfRibbonTab>` | The tabs of the group. A `null` tab, a duplicate tab, or a tab that already belongs to another parent cannot be added. |

The following example defines a picture tab group and shows it only while a picture is selected. The rest of the page is omitted.

```xml
<ribbon:SfRibbon x:Name="ribbon">
    <ribbon:SfRibbon.Tabs>
        <ribbon:SfRibbonTab Header="Home" />
    </ribbon:SfRibbon.Tabs>
    <ribbon:SfRibbon.ContextualTabGroups>
        <ribbon:SfRibbonContextualTabGroup x:Name="pictureGroup"
                                           Header="Picture Tools"
                                           Background="#2B579A"
                                           TextColor="White"
                                           IsVisible="False">
            <ribbon:SfRibbonContextualTabGroup.Tabs>
                <ribbon:SfRibbonTab Header="Format" />
            </ribbon:SfRibbonContextualTabGroup.Tabs>
        </ribbon:SfRibbonContextualTabGroup>
    </ribbon:SfRibbon.ContextualTabGroups>
</ribbon:SfRibbon>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbonContextualTabGroup pictureGroup = new SfRibbonContextualTabGroup
{
    Header = "Picture Tools",
    Background = Color.FromArgb("#2B579A"),
    TextColor = Colors.White,
    IsVisible = false
};
pictureGroup.Tabs.Add(new SfRibbonTab { Header = "Format" });
ribbon.ContextualTabGroups.Add(pictureGroup);

// Show the group when a picture is selected.
pictureGroup.IsVisible = true;
```

N> A group that is hidden while its tab is selected causes the ribbon to change tabs. The previously selected tab is selected again if it is still enabled. Otherwise the first enabled tab of the ribbon is selected.

N> `SelectedIndex` counts only the tabs of visible contextual groups, so the index of a tab after a contextual group can change when the group is shown or hidden.

## Tab selection rules

- `SelectedTab` (type `SfRibbonTab`) and `SelectedIndex` (type `int`) are kept in sync. The default is `null` and `-1`.
- `SelectedIndex` is `-1` until the ribbon is loaded, and when the ribbon has no tabs.
- A tab that is not displayed is ignored when you set `SelectedTab`. An index outside the displayed tabs is ignored when you set `SelectedIndex`.
- A disabled tab (`IsEnabled="False"`) cannot be selected by pointer or keyboard, but code can still select it.

```csharp
ribbon.SelectedIndex = 1;
ribbon.SelectedTab = insertTab;
```

## Minimize the ribbon

Set `AllowMinimize` to `true` to let users collapse the ribbon to its tab headers. Double-clicking a tab header then minimizes or restores the ribbon. `IsMinimized` gets or sets the current state. It takes effect only when `AllowMinimize` is `true`.

```xml
<ribbon:SfRibbon AllowMinimize="True" />
```

```csharp
ribbon.AllowMinimize = true;
ribbon.IsMinimized = true;
```

While the ribbon is minimized, selecting a tab shows its groups in a popup. Setting `AllowMinimize` back to `false` restores a minimized ribbon. Minimize works only on Windows and Mac Catalyst.

N> When `LayoutModeOptions` allows only one layout, the layout toggle button is hidden unless `AllowMinimize` is `true`. In that case the button minimizes and restores the ribbon instead.

## Right pane

`RightPane` (type `View`) shows custom content at the end of the tab header row, for example Undo and Redo buttons. The content appears for every tab. The default is `null`. It is supported only on Windows and Mac Catalyst.

```xml
<ribbon:SfRibbon>
    <ribbon:SfRibbon.RightPane>
        <HorizontalStackLayout Spacing="4">
            <Button Text="Undo" Clicked="OnUndoClicked" />
            <Button Text="Redo" Clicked="OnRedoClicked" />
        </HorizontalStackLayout>
    </ribbon:SfRibbon.RightPane>
</ribbon:SfRibbon>
```

```csharp
ribbon.RightPane = new HorizontalStackLayout
{
    Spacing = 4,
    Children =
    {
        new Button { Text = "Undo" },
        new Button { Text = "Redo" }
    }
};
```

## Group resize priority

When the window gets smaller, the ribbon shrinks its items and collapses groups. Two group properties control the order:

- **Priority** (`int?`): Groups with no priority (`null`) collapse first, starting from the end of the tab. Groups with a priority collapse next, from the lowest value to the highest. Groups with the same value collapse from the end of the tab toward the start. Groups expand in the reverse order. `null` is not the same as `0`.
- **OverflowItemDisplayMode** (`RibbonOverflowMode`): `TabLevel` (default) lists overflow items in the tab's overflow flyout. `GroupLevel` gives the group its own overflow flyout.

```xml
<ribbon:SfRibbonGroup Header="Font" Priority="1" OverflowItemDisplayMode="GroupLevel">
    <ribbon:SfRibbonToggleButton Text="Bold" />
</ribbon:SfRibbonGroup>
```

N> `Priority` and `OverflowItemDisplayMode` apply only on Windows and Mac Catalyst.
