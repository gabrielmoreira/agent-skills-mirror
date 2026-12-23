# Column Sizing

Set column widths with `SfDataGrid.ColumnWidthMode` (all columns) or `DataGridColumn.ColumnWidthMode` (one column), and customize calculation with `DataGridColumnSizer`.

## Table of Contents
- [ColumnWidthMode Options](#columnwidthmode-options)
- [Default Column Width](#default-column-width)
- [Retrieve Calculated Width](#retrieve-calculated-width)
- [Per-Column ColumnWidthMode](#per-column-columnwidthmode)
- [Minimum and Maximum Width](#minimum-and-maximum-width)
- [Refresh ColumnSizer at Runtime](#refresh-columnsizer-at-runtime)
- [Custom DataGridColumnSizer](#custom-datagridcolumnsizer)
- [Gotchas](#gotchas)

## ColumnWidthMode Options

| Type | Column width |
|------|--------------|
| `Fill` | Divides total width equally across columns |
| `Auto` | Based on header and cell content, so neither is truncated |
| `LastColumnFill` | Uses `SfDataGrid.DefaultColumnWidth`; the last column fills any unoccupied space |
| `FitByCell` | Based on cell content only |
| `FitByHeader` | Based on header content only |
| `None` | Default width, or the width defined on the column |

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ColumnWidthMode="Fill"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.ColumnWidthMode = ColumnWidthMode.Fill;
```

> **Note:** `ColumnWidthMode` does not apply when the column width is set explicitly. Calculation respects `MinimumWidth` and `MaximumWidth`.

## Default Column Width

`DefaultColumnWidth` sets one width for all columns.

```xaml
<syncfusion:SfDataGrid DefaultColumnWidth="120" ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.DefaultColumnWidth = 120d;
```

## Retrieve Calculated Width

Read `DataGridColumn.ActualWidth`. It is accurate only after the grid is loaded and laid out.

```csharp
private void Button_Clicked(object sender, EventArgs e)
{
    double width = dataGrid.Columns["OrderID"].ActualWidth;
}
```

## Per-Column ColumnWidthMode

`DataGridColumn.ColumnWidthMode` overrides the grid value. If unset, the column uses `SfDataGrid.ColumnWidthMode`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ColumnWidthMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="Customer" ColumnWidthMode="Auto" HeaderText="Customer" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ColumnWidthMode = ColumnWidthMode.None;
dataGrid.Columns.Add(new DataGridTextColumn()
{
    MappingName = "Customer",
    HeaderText = "Customer",
    ColumnWidthMode = ColumnWidthMode.Auto
});
```

## Minimum and Maximum Width

`MinimumWidth` and `MaximumWidth` bound the calculated width for every mode (`Auto`, `Fill`, `FitByCell`, `FitByHeader`, `LastColumnFill`).

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ColumnWidthMode="Auto">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID"
                                       MinimumWidth="80" MaximumWidth="150" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer"
                                       MinimumWidth="100" MaximumWidth="250" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
orderIdColumn.MinimumWidth = 80;
orderIdColumn.MaximumWidth = 150;
```

## Refresh ColumnSizer at Runtime

After data changes with `ColumnWidthMode.Auto`, recalculate with `ColumnSizer.Refresh`.

```csharp
private void ColumnSizerChanged(object sender, EventArgs e)
{
    dataGrid.ColumnSizer.Refresh(true);
}
```

## Custom DataGridColumnSizer

Derive from `DataGridColumnSizer` and assign it to `SfDataGrid.ColumnSizer`:

- Override `OnComputeCellWidth()` to return a custom auto width for cells.
- Override `OnComputeHeaderCellWidth()` to change only the header cell's auto width.

```csharp
public class CustomColumnSizer : DataGridColumnSizer
{
    protected override double OnComputeHeaderCellWidth(string cellValue, DataGridColumn column = null)
    {
        if (column.MappingName == "Customer")
        {
            // return width based on your logic
            return 150;
        }
        return base.OnComputeHeaderCellWidth(cellValue, column);
    }
}
```

```xaml
<ContentPage.Resources>
    <local:CustomColumnSizer x:Key="CustomColumnSizer"/>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       ColumnWidthMode="Auto"
                       ColumnSizer="{x:StaticResource CustomColumnSizer}" />
```

```csharp
dataGrid.ColumnWidthMode = ColumnWidthMode.Auto;
dataGrid.ColumnSizer = new CustomColumnSizer();
```

## Gotchas

- An explicit `Width` disables `ColumnWidthMode` for that column.
- `ActualWidth` is valid only after load and layout.
- Call `ColumnSizer.Refresh(true)` after underlying values change under `Auto`.
- `MinimumWidth`/`MaximumWidth` bound all `ColumnWidthMode` values.
