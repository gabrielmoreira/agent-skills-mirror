# Conditional Styling

Style rows, cells, row headers, summary cells and unbound row cells with implicit styles plus `IValueConverter`s. Basic cell/row conversions are in [styling-customization.md](styling-customization.md).

## Table of Contents
- [Rows](#rows)
- [Column and Cell Styles](#column-and-cell-styles)
- [Row Header](#row-header)
- [Cell Border Color](#cell-border-color)
- [Summary Cells](#summary-cells)
- [Unbound Row Cell](#unbound-row-cell)
- [Gotchas](#gotchas)

All converters implement `IValueConverter` (`Convert` returns a `Color`; `ConvertBack` returns `null`). The binding source decides what `value` is:

| Binding | `value` | Use for |
|---|---|---|
| `{Binding Converter=...}` on `DataGridRow` | the record | style by data |
| `{Binding Source={RelativeSource Mode=Self}, Converter=...}` | the `DataGridRow` / `DataGridCell` itself | style by index, `RowData`, mapping name, `CellValue` |
| `{Binding OrderID, Converter=...}` on `DataGridCell` | that property value | style by one property |

## Rows

By record (`DataGridRow`, BindingContext = data object):

```xaml
<ContentPage.Resources>
    <local:ColorConverter x:Key="converter"/>
    <Style TargetType="syncfusion:DataGridRow">
        <Setter Property="Background" Value="{Binding Converter={StaticResource converter}}"/>
    </Style>
</ContentPage.Resources>
```

```csharp
public class ColorConverter : IValueConverter
{
    object? IValueConverter.Convert(object? value, Type targetType, object? parameter, CultureInfo? info)
    {
        if (value is not OrderInfo orderInfo) return Colors.White;
        if (orderInfo.OrderID < 10003) return Colors.Bisque;
        if (orderInfo.OrderID < 10007) return Colors.LightBlue;
        return Colors.White;
    }
    object? IValueConverter.ConvertBack(object? value, Type targetType, object? parameter, CultureInfo? culture) => null;
}
```

By row index (bind `RelativeSource Self`; `DataGridRow.DataRow.RowIndex`):

```csharp
if (value is not DataGridRow dataGridRow || dataGridRow.DataRow == null) return Colors.White;
return dataGridRow.DataRow.RowIndex == 3 ? Colors.LightBlue : Colors.White;
```

By row data (`DataGridRow.DataRow.RowData`, `DataGridRow.DataGrid?.BindingContext`):

```csharp
var rowData = dataGridRow.DataRow.RowData;
var viewModel = dataGridRow.DataGrid?.BindingContext as OrderInfoViewModel;
return (viewModel?.Orders != null && rowData == viewModel.Orders[5]) ? Colors.LightBlue : Colors.White;
```

## Column and Cell Styles

Per column through `CellStyle`:

```xaml
<syncfusion:DataGridNumericColumn MappingName="OrderID" HeaderText="Order ID" Format="d">
    <syncfusion:DataGridNumericColumn.CellStyle>
        <Style TargetType="syncfusion:DataGridCell">
            <Setter Property="Background" Value="{Binding OrderID, Converter={StaticResource converter}}"/>
        </Style>
    </syncfusion:DataGridNumericColumn.CellStyle>
</syncfusion:DataGridNumericColumn>
```

```csharp
if (value is int orderID && orderID < 10006) return Colors.LightBlue;
return Colors.White;
```

All cells (`DataGridCell`, BindingContext = data object):

```xaml
<Style TargetType="syncfusion:DataGridCell">
    <Setter Property="Background" Value="{Binding OrderID, Converter={StaticResource converter}}"/>
</Style>
```

By `RowIndex`, `ColumnIndex`, `MappingName` (bind `RelativeSource Self` to Background and TextColor; value is `DataGridCell`):

```xaml
<Style TargetType="syncfusion:DataGridCell">
    <Setter Property="Background" Value="{Binding Source={RelativeSource Mode=Self}, Converter={StaticResource converter}}"/>
    <Setter Property="TextColor" Value="{Binding Source={RelativeSource Mode=Self}, Converter={StaticResource foreColorconverter}}"/>
</Style>
```

```csharp
if (value is not DataGridCell gridCell || gridCell.DataColumn?.DataGridColumn == null) return null;
var columnIndex = gridCell.DataColumn.ColumnIndex;
var rowIndex = gridCell.DataColumn.RowIndex;
var mappingName = gridCell.DataColumn.DataGridColumn.MappingName;

if (columnIndex == 0 && rowIndex % 3 == 1) return Colors.BlueViolet;
else if (mappingName == "Country") return Colors.CornflowerBlue;
else if (columnIndex == 1 && rowIndex % 4 == 0) return Colors.YellowGreen;
else if (columnIndex == 2 && rowIndex % 2 == 1) return Colors.PaleVioletRed;
return Colors.White;
```

By `RowIndex` and `ColumnIndex` only: `gridCell.DataColumn.ColumnIndex == 0 && gridCell.DataColumn.RowIndex == 1`. By cell value: `gridCell.DataColumn.CellValue?.Equals("Diego") == true`.

## Row Header

Style `DataGridRowHeaderCell` (needs `ShowRowHeader="True"`, optional `RowHeaderTemplate`); the BindingContext is the data object.

```xaml
<ContentPage.Resources>
    <local:CustomConverter x:Key="converter"/>
    <Style TargetType="syncfusion:DataGridRowHeaderCell">
        <Setter Property="Background" Value="{Binding Converter={StaticResource converter}}"/>
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ShowRowHeader="True" ColumnWidthMode="Auto"
                       GridLinesVisibility="Both" HeaderGridLinesVisibility="Both">
    <syncfusion:SfDataGrid.RowHeaderTemplate>
        <DataTemplate>
            <Label Text="{Binding ID}" HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
        </DataTemplate>
    </syncfusion:SfDataGrid.RowHeaderTemplate>
</syncfusion:SfDataGrid>
```

```csharp
public object? Convert(object? value, Type targetType, object? parameter, CultureInfo? culture)
{
    if (value is not OrderInfo data) return Colors.Transparent;
    return data.ID % 2 == 0 ? Colors.LightGreen : Colors.Beige;
}
```

## Cell Border Color

`DataGridCell.BorderColor` via a converter (value is the `DataGridCell`):

```xaml
<Style TargetType="syncfusion:DataGridCell">
    <Setter Property="BorderColor" Value="{Binding Source={RelativeSource Mode=Self}, Converter={StaticResource converter}}"/>
</Style>
```

```csharp
if (value is not DataGridCell gridCell || gridCell.DataColumn == null) return Colors.Transparent;
if (gridCell.DataColumn.RowIndex == 3 && gridCell.DataColumn.ColumnIndex == 2) return Colors.Blue;
return Colors.Transparent;
```

Use `GridLinesVisibility="Both"` so borders are visible.

## Summary Cells

Converters read `SummaryValues` / `AggregateValues`.

| Cell | TargetType | `value` |
|---|---|---|
| Caption summary | `DataGridCaptionSummaryCell` | `Group` (`group.SummaryDetails.SummaryValues`) |
| Group summary | `DataGridGroupSummaryCell` | `SummaryRecordEntry` |
| Table summary | `DataGridTableSummaryCell` | `SummaryRecordEntry` |

```xaml
<Style TargetType="syncfusion:DataGridCaptionSummaryCell">
    <Setter Property="Background" Value="{Binding Converter={StaticResource converter}}"/>
</Style>
```

Caption:

```csharp
if (value is not Group group || group.SummaryDetails?.SummaryValues == null || group.SummaryDetails.SummaryValues.Count == 0)
    return Colors.LightBlue;
var aggregateValue = group.SummaryDetails.SummaryValues[0].AggregateValues.ElementAt(0);
if (aggregateValue.Value is int intValue && intValue < 3) return Colors.LightGreen;
return Colors.LightBlue;
```

Group (same with `SummaryRecordEntry`):

```csharp
if (value is not SummaryRecordEntry summaryEntry || summaryEntry.SummaryValues == null || summaryEntry.SummaryValues.Count == 0)
    return Colors.LightBlue;
var aggregateValue = summaryEntry.SummaryValues[0].AggregateValues.ElementAt(0);
if (aggregateValue.Value is int intValue && intValue % 2 == 0) return Colors.LightGreen;
return Colors.LightBlue;
```

Table (check `aggregateValue.Key`, e.g. `"Count"` for int, otherwise double):

```csharp
if (aggregateValue.Key == "Count")
    return (aggregateValue.Value is int i && i % 2 == 0) ? Colors.LightGreen : Colors.LightBlue;
return (aggregateValue.Value is double d && d % 2 == 0) ? Colors.LightGreen : Colors.LightBlue;
```

Rows in the examples: group by `City`; `CaptionSummaryRow` with `CountAggregate` on `City`; `GroupSummaryRows` / `TableSummaryRows` with `CountAggregate`/`DoubleAggregate` on `OrderID`. See [summaries.md](summaries.md).

## Unbound Row Cell

Style `DataGridUnboundRowCell`; the converter receives `DataGridUnboundRowEventArgs` (`GridUnboundRow.Position`, `DataGridUnboundRowPosition`).

```xaml
<Style TargetType="syncfusion:DataGridUnboundRowCell">
    <Setter Property="Background" Value="{Binding Converter={StaticResource converter}}"/>
</Style>

<syncfusion:SfDataGrid ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.UnboundRows>
        <syncfusion:DataGridUnboundRow Position="Top"/>
        <syncfusion:DataGridUnboundRow Position="FixedTop"/>
    </syncfusion:SfDataGrid.UnboundRows>
</syncfusion:SfDataGrid>
```

```csharp
if (value is not DataGridUnboundRowEventArgs unboundValue || unboundValue.GridUnboundRow == null)
    return Colors.LightGreen;
return unboundValue.GridUnboundRow.Position == DataGridUnboundRowPosition.Top ? Colors.LightBlue : Colors.LightGreen;
```

## Gotchas

- A converter on `DataGridRow` with no `Source` receives the record; with `RelativeSource Self` it receives the `DataGridRow`.
- Caption summary converters receive a `Group`; group/table summary converters receive `SummaryRecordEntry`.
- Returning `null` from a converter leaves the property unset; return explicit colors in all branches.
