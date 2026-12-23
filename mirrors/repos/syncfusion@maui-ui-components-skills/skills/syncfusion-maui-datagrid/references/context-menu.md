# Context Menu

`SfDataGrid` shows a context menu on secondary click (Windows, Mac Catalyst) or long-press (Android, iOS). Menu types: header, record (row), group caption, group summary, table summary.

## Table of Contents
- [Menu Collections](#menu-collections)
- [Commands and Context Info](#commands-and-context-info)
- [Group and Summary Menus](#group-and-summary-menus)
- [Separators](#separators)
- [Events](#events)
- [Performance](#performance)
- [Gotchas](#gotchas)

## Menu Collections

Add `MenuItem` objects to a `MenuItemCollection` assigned to one of:

| Property | Shown on |
|---|---|
| `HeaderContextMenu` | column headers |
| `RecordContextMenu` | data rows |
| `GroupCaptionContextMenu` | group caption rows |
| `GroupSummaryContextMenu` | group summary rows |
| `TableSummaryContextMenu` | table summary rows |

Icons: use any view in `MenuItem.Icon` (font-icon `Label` below) or an `ImageSource`. `MenuItemCollection` is static; use `ContextMenuOpening` for dynamic items.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid" ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.HeaderContextMenu>
        <syncfusion:MenuItemCollection>
            <syncfusion:MenuItem Text="Sort Ascending">
                <syncfusion:MenuItem.Icon>
                    <Label Text="&#xe791;" FontFamily="MaterialAssets"
                           HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
                </syncfusion:MenuItem.Icon>
            </syncfusion:MenuItem>
            <syncfusion:MenuItem Text="Sort Descending"/>
            <syncfusion:MenuItem Text="Clear Sorting"/>
            <syncfusion:MenuItem Text="Search"/>
        </syncfusion:MenuItemCollection>
    </syncfusion:SfDataGrid.HeaderContextMenu>

    <syncfusion:SfDataGrid.RecordContextMenu>
        <syncfusion:MenuItemCollection>
            <syncfusion:MenuItem Text="Copy"/>
            <syncfusion:MenuItem Text="Paste"/>
            <syncfusion:MenuItem Text="Cut"/>
            <syncfusion:MenuItem Text="Delete"/>
        </syncfusion:MenuItemCollection>
    </syncfusion:SfDataGrid.RecordContextMenu>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.HeaderContextMenu = new Syncfusion.Maui.DataGrid.MenuItemCollection
{
    new Syncfusion.Maui.DataGrid.MenuItem
    {
        Text = "Sort Ascending",
        Icon = new Label { Text = "\ue791", FontFamily = "MaterialAssets",
                           HorizontalTextAlignment = TextAlignment.Center,
                           VerticalTextAlignment = TextAlignment.Center }
    },
    new Syncfusion.Maui.DataGrid.MenuItem { Text = "Clear Sorting" }
};
```

## Commands and Context Info

Bind `MenuItem.Command` (set `BindingContext` to the view model with `x:Reference`). The command parameter type depends on the menu:

| Menu | Parameter type | Members |
|---|---|---|
| Header | `HeaderContextInfo` | `DataGrid`, `Column`, `RowIndex`, `ColumnIndex` |
| Record | `RowContextMenuInfo` | `DataGrid`, `RowData`, `RowIndex` |
| Group caption | `GroupCaptionContextInfo` | `DataGrid`, `Group`, `RowIndex` |
| Group summary | `GroupSummaryContextInfo` | `DataGrid`, `SummaryRow`, `Group`, `RowIndex` |
| Table summary | `TableSummaryContextInfo` | `DataGrid`, `Column`, `SummaryRow`, `RowIndex` |

```xaml
<ContentPage.BindingContext>
    <local:OrderInfoViewModel x:Name="viewmodel"/>
</ContentPage.BindingContext>

<syncfusion:MenuItem Text="Sort Ascending"
                     BindingContext="{x:Reference viewmodel}"
                     Command="{Binding SortAscendingCommand}"/>
```

```csharp
public ICommand SortAscendingCommand { get; set; }

public OrderInfoViewModel()
{
    SortAscendingCommand = new Command<object>(SortAscending);
}

private void SortAscending(object obj)
{
    if (obj is HeaderContextInfo context && context.Column != null)
    {
        context.DataGrid.SortColumnDescriptions.Clear();
        context.DataGrid.SortColumnDescriptions.Add(new SortColumnDescription
        {
            ColumnName = context.Column.MappingName,
            SortDirection = System.ComponentModel.ListSortDirection.Ascending
        });
    }
}

// Record menu
private void CopyCellContent(object obj)
{
    if (obj is RowContextMenuInfo context && context.RowIndex >= 0)
        context.DataGrid?.CopyPasteController.Copy();
}
```

## Group and Summary Menus

Group caption menu with expand command (`GroupCaptionContextInfo.Group`):

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" AllowGroupExpandCollapse="True" AutoExpandGroups="False">
    <syncfusion:SfDataGrid.GroupColumnDescriptions>
        <syncfusion:GroupColumnDescription ColumnName="Country"/>
    </syncfusion:SfDataGrid.GroupColumnDescriptions>
    <syncfusion:SfDataGrid.GroupCaptionContextMenu>
        <syncfusion:MenuItemCollection>
            <syncfusion:MenuItem Text="Expand this Group"
                                 Command="{Binding ExpandAllCommand}"
                                 BindingContext="{x:Reference viewmodel}"/>
        </syncfusion:MenuItemCollection>
    </syncfusion:SfDataGrid.GroupCaptionContextMenu>
</syncfusion:SfDataGrid>
```

```csharp
private void ExpandAll(object obj)
{
    if (obj is GroupCaptionContextInfo groupInfo && groupInfo.DataGrid != null && groupInfo.Group != null)
        groupInfo.DataGrid.ExpandGroup(groupInfo.Group);
}
```

Group summary menu (needs `GroupSummaryRows`):

```xaml
<syncfusion:SfDataGrid.GroupSummaryRows>
    <syncfusion:DataGridSummaryRow ShowSummaryInRow="True" Title="Total Orders: {Orders}">
        <syncfusion:DataGridSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="Orders" MappingName="OrderID"
                                              Format="{}{Count}" SummaryType="CountAggregate"/>
        </syncfusion:DataGridSummaryRow.SummaryColumns>
    </syncfusion:DataGridSummaryRow>
</syncfusion:SfDataGrid.GroupSummaryRows>
<syncfusion:SfDataGrid.GroupSummaryContextMenu>
    <syncfusion:MenuItemCollection>
        <syncfusion:MenuItem Text="Clear Summary"
                             BindingContext="{x:Reference viewmodel}"
                             Command="{Binding ClearGroupSummaryCommand}"/>
    </syncfusion:MenuItemCollection>
</syncfusion:SfDataGrid.GroupSummaryContextMenu>
```

```csharp
private void ClearSummary(object obj)
{
    if (obj is GroupSummaryContextInfo info && info.DataGrid?.GroupSummaryRows.Count > 0)
        info.DataGrid.GroupSummaryRows.Clear();
}
```

Table summary menu (needs `TableSummaryRows`; items such as Count, Minimum, Maximum, Sum, Average):

```xaml
<syncfusion:SfDataGrid.TableSummaryRows>
    <syncfusion:DataGridTableSummaryRow Title="Total Orders : {Orders}" Position="Top" ShowSummaryInRow="True">
        <syncfusion:DataGridTableSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="Orders" Format="{}{Count}"
                                              MappingName="OrderID" SummaryType="CountAggregate"/>
        </syncfusion:DataGridTableSummaryRow.SummaryColumns>
    </syncfusion:DataGridTableSummaryRow>
</syncfusion:SfDataGrid.TableSummaryRows>
<syncfusion:SfDataGrid.TableSummaryContextMenu>
    <syncfusion:MenuItemCollection>
        <syncfusion:MenuItem Text="Count"
                             BindingContext="{x:Reference viewmodel}"
                             Command="{Binding AddCountSummaryCommand}"/>
    </syncfusion:MenuItemCollection>
</syncfusion:SfDataGrid.TableSummaryContextMenu>
```

```csharp
private void AddCountSummary(object obj)
{
    if (obj is TableSummaryContextInfo context && context.DataGrid != null && context.Column != null)
    {
        var row = new DataGridTableSummaryRow
        {
            ShowSummaryInRow = false,
            Position = SummaryRowPosition.Bottom,
            SummaryColumns = new ObservableCollection<ISummaryColumn>
            {
                new DataGridSummaryColumn
                {
                    Name = "Count",
                    MappingName = context.Column.MappingName,
                    SummaryType = SummaryType.CountAggregate,
                    Format = "Count: {Count}"
                }
            }
        };
        context.DataGrid.TableSummaryRows.Clear();
        context.DataGrid.TableSummaryRows.Add(row);
    }
}
```

## Separators

Set `EnableContextMenuSeparators="True"` to draw separators between items. Style with `DataGridStyle.ContextMenuSeparatorColor` and `ContextMenuSeparatorStroke` (thickness).

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" EnableContextMenuSeparators="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ContextMenuSeparatorColor="Gray" ContextMenuSeparatorStroke="2"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.EnableContextMenuSeparators = true;
dataGrid.DefaultStyle.ContextMenuSeparatorColor = Colors.Gray;
dataGrid.DefaultStyle.ContextMenuSeparatorStroke = 2;
```

## Events

| Event | Args | Members |
|---|---|---|
| `ContextMenuOpening` | `ContextMenuOpeningEventArgs` | `Cancel`, `Column` (null if not a header), `RowType`, `RowData`, `RowIndex`, `MenuItems` |
| `ContextMenuOpened` | `ContextMenuOpenedEventArgs` | `Column`, `MenuItems` |
| `ContextMenuItemClicked` | `ContextMenuItemClickedEventArgs` | `MenuItem` |
| `ContextMenuClosing` | `ContextMenuClosingEventArgs` | `Cancel` (keep open), `Column`, `MenuItems` |
| `ContextMenuClosed` | `ContextMenuClosedEventArgs` | `Column`, `MenuItems` |

Conditional items in `ContextMenuOpening` (`MenuItem.IsVisible`):

```csharp
private void ContextMenu_opening(object sender, ContextMenuOpeningEventArgs e)
{
    if (e.RowIndex % 2 == 0 && e.RowType == RowType.DefaultRow)
    {
        e.MenuItems[0]?.IsVisible = false;
        if (e.MenuItems.Count > 3)
            e.MenuItems[2].IsVisible = false;
    }

    if (e.RowType == RowType.HeaderRow)
    {
        if (e.Column.MappingName == "ShipCity")
            e.MenuItems.Add(new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Locate" });
        if (e.Column.MappingName == "Customer")
            e.MenuItems.RemoveAt(3);
    }

    if (e.RowData is OrderInfo orderInfo && orderInfo.ShipCountry == "Germany")
    {
        e.MenuItems = new ObservableCollection<Syncfusion.Maui.DataGrid.MenuItem>()
        {
            new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Menu Item 1" },
            new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Menu Item 2" }
        };
    }
}
```

## Performance

- Keep menus under about 15 items; more can slow display on mobile.
- `ContextMenuOpening` runs often; avoid heavy work, defer to background tasks or cache.

## Gotchas

- Set the page `BindingContext` to the view model (XAML or `this.BindingContext = new OrderInfoViewModel();`) when using commands.
- In the source, the C# separator sample set `dataGrid.ContextMenuSeparatorColor`/`ContextMenuSeparatorStroke` directly on the grid, while the XAML uses `DataGridStyle`; use `DefaultStyle` (source typo corrected).
- `ContextMenuSeparatorStroke` is a thickness (e.g. `2`), not a color.
- The source's group-summary XAML comment says "group caption"; the menu is `GroupSummaryContextMenu`.
