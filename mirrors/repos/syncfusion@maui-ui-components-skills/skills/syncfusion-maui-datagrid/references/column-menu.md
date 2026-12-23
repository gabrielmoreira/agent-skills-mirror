# Column Menu

`SfDataGrid` can show a menu icon in column headers that opens a popup of column-specific actions. It builds on the DataGrid context menu infrastructure.

## Table of Contents
- [Properties](#properties)
- [Enable with Custom Menu Items](#enable-with-custom-menu-items)
- [Disable for a Specific Column](#disable-for-a-specific-column)
- [Menu Items with Commands](#menu-items-with-commands)
- [Icon Appearance](#icon-appearance)
- [Events](#events)
- [Gotchas](#gotchas)

## Properties

| Property | Description |
|----------|-------------|
| `SfDataGrid.ShowColumnMenu` | Shows the column menu for all columns |
| `DataGridColumn.ShowColumnMenu` | Shows/hides the column menu for one column |
| `SfDataGrid.ColumnMenuItems` | Collection of menu items shown in the menu |
| `DataGridStyle.ColumnMenuIconColor` | Menu icon color |
| `DataGridStyle.ColumnMenuIconHoverBackground` | Icon background on pointer hover |

## Enable with Custom Menu Items

Set `ShowColumnMenu="True"` and add `MenuItem` objects to `ColumnMenuItems`. Tapping the header icon opens the popup with those items.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowColumnMenu="True">
    <syncfusion:SfDataGrid.ColumnMenuItems>
        <syncfusion:MenuItemCollection>
            <syncfusion:MenuItem Text="Sort Ascending">
                <syncfusion:MenuItem.Icon>
                    <Label Text="&#xe791;" FontFamily="MaterialAssets"
                           HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
                </syncfusion:MenuItem.Icon>
            </syncfusion:MenuItem>
            <syncfusion:MenuItem Text="Sort Descending">
                <syncfusion:MenuItem.Icon>
                    <Label Text="&#xe792;" FontFamily="MaterialAssets"
                           HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
                </syncfusion:MenuItem.Icon>
            </syncfusion:MenuItem>
            <syncfusion:MenuItem Text="Clear Sorting" />
            <syncfusion:MenuItem Text="Search" />
        </syncfusion:MenuItemCollection>
    </syncfusion:SfDataGrid.ColumnMenuItems>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ShowColumnMenu = true;

dataGrid.ColumnMenuItems = new Syncfusion.Maui.DataGrid.MenuItemCollection
{
    new Syncfusion.Maui.DataGrid.MenuItem
    {
        Text = "Sort Ascending",
        Icon = new Label
        {
            Text = "\ue791",
            FontFamily = "MaterialAssets",
            HorizontalTextAlignment = TextAlignment.Center,
            VerticalTextAlignment = TextAlignment.Center
        }
    },
    new Syncfusion.Maui.DataGrid.MenuItem { Text = "Sort Descending" },
    new Syncfusion.Maui.DataGrid.MenuItem { Text = "Clear Sorting" },
    new Syncfusion.Maui.DataGrid.MenuItem { Text = "Search" }
};
```

## Disable for a Specific Column

Columns inherit `SfDataGrid.ShowColumnMenu`. Override with `DataGridColumn.ShowColumnMenu`; `False` hides the menu for that column regardless of the grid value.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ShowColumnMenu="True" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn HeaderText="Order ID" MappingName="OrderID" ShowColumnMenu="False"/>
        <syncfusion:DataGridTextColumn HeaderText="Customer" MappingName="CustomerName"/>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.Columns.Add(new DataGridNumericColumn()
{
    MappingName = "OrderID",
    HeaderText = "Order ID",
    ShowColumnMenu = false
});
```

## Menu Items with Commands

When a `MenuItem` is bound to a `Command`, the command parameter is a `HeaderContextInfo` with `DataGrid`, `Column`, `RowIndex`, and `ColumnIndex`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ShowColumnMenu="True">
    <syncfusion:SfDataGrid.ColumnMenuItems>
        <syncfusion:MenuItemCollection>
            <syncfusion:MenuItem Text="Sort Ascending"
                                 BindingContext="{x:Reference viewmodel}"
                                 Command="{Binding SortAscendingCommand}" />
        </syncfusion:MenuItemCollection>
    </syncfusion:SfDataGrid.ColumnMenuItems>
</syncfusion:SfDataGrid>
```

```csharp
public class OrderInfoViewModel
{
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
            context.DataGrid.SortColumnDescriptions.Add(new SortColumnDescription()
            {
                ColumnName = context.Column.MappingName,
                SortDirection = System.ComponentModel.ListSortDirection.Ascending
            });
        }
    }
}
```

## Icon Appearance

```xaml
<syncfusion:SfDataGrid.DefaultStyle>
    <syncfusion:DataGridStyle ColumnMenuIconColor="#CB7087"
                              ColumnMenuIconHoverBackground="#FFF1E4"/>
</syncfusion:SfDataGrid.DefaultStyle>
```

```csharp
dataGrid.DefaultStyle.ColumnMenuIconColor = Color.FromArgb("#CB7087");
dataGrid.DefaultStyle.ColumnMenuIconHoverBackground = Color.FromArgb("#FFF1E4");
```

## Events

| Event | Raised | Args |
|-------|--------|------|
| `ColumnMenuOpening` | Before the menu shows | `ColumnMenuOpeningEventArgs`: `Cancel`, `Column`, `MenuItems` |
| `ColumnMenuOpened` | After the menu shows | `ColumnMenuOpenedEventArgs`: `Column`, `MenuItems` |
| `ColumnMenuItemClicked` | A menu item is selected | `ColumnMenuItemClickedEventArgs`: `MenuItem`, `Column` |
| `ColumnMenuClosing` | Before the menu closes | `ColumnMenuClosingEventArgs`: `Cancel` (keep open), `Column`, `MenuItems` |
| `ColumnMenuClosed` | After the menu closes | `ColumnMenuClosedEventArgs`: `Column`, `MenuItems` |

### Customize items per column in ColumnMenuOpening

Show, hide (`MenuItem.IsVisible`), add, remove, or replace items per column; set `e.Cancel = true` to suppress the menu.

```csharp
dataGrid.ColumnMenuOpening += DataGrid_ColumnMenuOpening;

private void DataGrid_ColumnMenuOpening(object sender, ColumnMenuOpeningEventArgs e)
{
    // Hide items
    if (e.Column.MappingName == "OrderID")
    {
        e.MenuItems[0].IsVisible = false;
        if (e.MenuItems.Count > 2)
            e.MenuItems[2].IsVisible = false;
    }

    // Add an item
    if (e.Column.MappingName == "City")
        e.MenuItems.Add(new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Locate" });

    // Remove an item
    if (e.Column.MappingName == "CustomerName")
        e.MenuItems.RemoveAt(1);

    // Replace all items
    if (e.Column.MappingName == "Country")
    {
        e.MenuItems = new System.Collections.ObjectModel.ObservableCollection<Syncfusion.Maui.DataGrid.MenuItem>()
        {
            new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Menu Item 1" },
            new Syncfusion.Maui.DataGrid.MenuItem() { Text = "Menu Item 2" }
        };
    }
}
```

## Gotchas

- `MenuItem` here is `Syncfusion.Maui.DataGrid.MenuItem`; qualify it in code-behind to avoid clashing with the MAUI `MenuItem`.
- `DataGridColumn.ShowColumnMenu="False"` wins over `SfDataGrid.ShowColumnMenu="True"`.
- Command parameter type is `HeaderContextInfo`; cast it before use.
- Set `ColumnMenuClosing` `Cancel = true` to keep the menu open.
