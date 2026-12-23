# Summaries (Caption, Group, Table)

Concise aggregate info over bound data. Basic table/group/caption samples are in [grouping-summaries.md](grouping-summaries.md); this file has the full API: templates, title+column summaries, formatting, aggregates, renderer overrides.

## Table of Contents
- [Summary Types and Model](#summary-types-and-model)
- [Caption Summary](#caption-summary)
- [Group Summary](#group-summary)
- [Table Summary](#table-summary)
- [Title With Column Summaries](#title-with-column-summaries)
- [Summary Templates](#summary-templates)
- [Formatting](#formatting)
- [Aggregate Types and Custom Aggregates](#aggregate-types-and-custom-aggregates)
- [Overriding the Summary Renderer](#overriding-the-summary-renderer)
- [Gotchas](#gotchas)

## Summary Types and Model

- **Caption summary** - in the group caption (`SfDataGrid.CaptionSummaryRow`, single row).
- **Group summary** - at the bottom of each group (`SfDataGrid.GroupSummaryRows`, any number).
- **Table summary** - top and/or bottom of the grid (`SfDataGrid.TableSummaryRows`, `DataGridTableSummaryRow`).

Rows are `DataGridSummaryRow` (implements `ISummaryRow`) holding `SummaryColumns` of `DataGridSummaryColumn` (implements `ISummaryColumn`) with `Name`, `MappingName`, `SummaryType`, `Format`.

> **Note:** Summaries do not refresh with data. Set `SfDataGrid.View.LiveDataUpdateMode` to `AllowDataShaping` or `AllowSummaryUpdate` to update for added rows or modified summary columns.

## Caption Summary

### Group Caption Text

`SfDataGrid.GroupCaptionTextFormat` default: `{ColumnName}: {Key} - {ItemsCount} Items` (`ColumnName`, `Key`, `ItemsCount`).

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       ColumnWidthMode="Fill"
                       GroupCaptionTextFormat="{}{ColumnName}: {Key}">
    <syncfusion:SfDataGrid.GroupColumnDescriptions>
        <syncfusion:GroupColumnDescription ColumnName="UnitPrice" DisplayName="Amount" />
    </syncfusion:SfDataGrid.GroupColumnDescriptions>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.GroupCaptionTextFormat = "{ColumnName}: {Key}";
dataGrid.GroupColumnDescriptions.Add(new GroupColumnDescription { ColumnName = "UnitPrice", DisplayName = "Amount" });
```

`DisplayName` replaces the column name in the caption (null shows the column name).

### Summary in a Row (ShowSummaryInRow = true)

`Title` placeholders use `DataGridSummaryColumn.Name`.

```xaml
<syncfusion:SfDataGrid.CaptionSummaryRow>
    <syncfusion:DataGridSummaryRow Title="Total Price : {TotalPrice} for {ProductCount} items"
                                   ShowSummaryInRow="True">
        <syncfusion:DataGridSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="TotalPrice" Format="{}{Sum:C0}"
                                              MappingName="UnitPrice" SummaryType="Int32Aggregate" />
            <syncfusion:DataGridSummaryColumn Name="ProductCount" Format="{}{Count}"
                                              MappingName="UnitPrice" SummaryType="CountAggregate" />
        </syncfusion:DataGridSummaryRow.SummaryColumns>
    </syncfusion:DataGridSummaryRow>
</syncfusion:SfDataGrid.CaptionSummaryRow>
```

```csharp
var summaryRow = new DataGridSummaryRow
{
    Title = "Total Price : {TotalPrice} for {ProductCount} items",
    ShowSummaryInRow = true
};
summaryRow.SummaryColumns.Add(new DataGridSummaryColumn { Name = "TotalPrice", MappingName = "UnitPrice", Format = "{Sum:c}", SummaryType = SummaryType.DoubleAggregate });
summaryRow.SummaryColumns.Add(new DataGridSummaryColumn { Name = "ProductCount", MappingName = "UnitPrice", Format = "{Count}", SummaryType = SummaryType.CountAggregate });
dataGrid.CaptionSummaryRow = summaryRow;
```

### Summary in a Column (ShowSummaryInRow = false)

The value shows under its column, aligned per `DataGridColumn.TextAlignment`.

```csharp
var summaryRow = new DataGridSummaryRow { ShowSummaryInRow = false };
summaryRow.SummaryColumns.Add(new DataGridSummaryColumn
{
    Name = "CaptionSummary", MappingName = "UnitPrice", Format = "{Sum:c}", SummaryType = SummaryType.DoubleAggregate
});
dataGrid.CaptionSummaryRow = summaryRow;
```

## Group Summary

Add `DataGridSummaryRow` items to `SfDataGrid.GroupSummaryRows`; shown at the bottom of each expanded group. Same in-row/in-column modes as above.

```csharp
dataGrid.GroupSummaryRows.Add(new DataGridSummaryRow
{
    ShowSummaryInRow = true,
    Title = "Total Price: {Price} for {customer} members",
    SummaryColumns = new ObservableCollection<ISummaryColumn>
    {
        new DataGridSummaryColumn { Name = "Price", MappingName = "UnitPrice", SummaryType = SummaryType.DoubleAggregate, Format = "{Sum}" },
        new DataGridSummaryColumn { Name = "customer", MappingName = "Customer", Format = "{Count}", SummaryType = SummaryType.CountAggregate }
    }
});
```

## Table Summary

Add `DataGridTableSummaryRow` to `SfDataGrid.TableSummaryRows`; computed over all records. `Position` is `SummaryRowPosition.Top` or `Bottom`.

```xaml
<syncfusion:SfDataGrid.TableSummaryRows>
    <syncfusion:DataGridTableSummaryRow Title="Total Price :{TotalPrice} for {ProductCount} members"
                                        Position="Top" ShowSummaryInRow="True">
        <syncfusion:DataGridTableSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="TotalPrice" Format="{}{Sum:C0}" MappingName="UnitPrice" SummaryType="DoubleAggregate" />
            <syncfusion:DataGridSummaryColumn Name="ProductCount" Format="{}{Count}" MappingName="UnitPrice" SummaryType="CountAggregate" />
        </syncfusion:DataGridTableSummaryRow.SummaryColumns>
    </syncfusion:DataGridTableSummaryRow>
    <syncfusion:DataGridTableSummaryRow Position="Bottom" ShowSummaryInRow="False">
        <syncfusion:DataGridTableSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="TotalPrice" Format="{}{Sum:C0}" MappingName="UnitPrice" SummaryType="DoubleAggregate" />
        </syncfusion:DataGridTableSummaryRow.SummaryColumns>
    </syncfusion:DataGridTableSummaryRow>
</syncfusion:SfDataGrid.TableSummaryRows>
```

```csharp
var topRow = new DataGridTableSummaryRow { Position = SummaryRowPosition.Top, ShowSummaryInRow = false };
topRow.SummaryColumns.Add(new DataGridSummaryColumn { Name = "TotalPrice", MappingName = "UnitPrice", Format = "{Sum:C0}", SummaryType = SummaryType.DoubleAggregate });
dataGrid.TableSummaryRows.Add(topRow);
```

## Title With Column Summaries

Show a title and per-column summaries together: set `Title` and `TitleColumnCount` (number of columns the title spans) with `ShowSummaryInRow` disabled. Works for `CaptionSummaryRow`, `GroupSummaryRows`, and `DataGridTableSummaryRow`.

```xaml
<syncfusion:SfDataGrid.TableSummaryRows>
    <syncfusion:DataGridTableSummaryRow Title="Total Price: {PriceAmount} for {ProductCount} products"
                                        TitleColumnCount="2" Position="Bottom">
        <syncfusion:DataGridTableSummaryRow.SummaryColumns>
            <syncfusion:DataGridSummaryColumn Name="ProductCount" MappingName="UnitPrice" Format="{}{Count}" SummaryType="CountAggregate" />
            <syncfusion:DataGridSummaryColumn Name="PriceAmount" MappingName="UnitPrice" Format="{}{Sum:C0}" SummaryType="DoubleAggregate"/>
        </syncfusion:DataGridTableSummaryRow.SummaryColumns>
    </syncfusion:DataGridTableSummaryRow>
</syncfusion:SfDataGrid.TableSummaryRows>
```

```csharp
var row = new DataGridSummaryRow   // CaptionSummaryRow / GroupSummaryRows; use DataGridTableSummaryRow for table
{
    Title = "{ColumnName} : {Key} - {ProductCount} Items",
    TitleColumnCount = 2,
    SummaryColumns = new ObservableCollection<ISummaryColumn>
    {
        new DataGridSummaryColumn { Name = "ProductCount", MappingName = "UnitPrice", SummaryType = SummaryType.CountAggregate, Format = "{Count}" }
    }
};
dataGrid.CaptionSummaryRow = row;
```

Limitation: if `FrozenColumnCount` is less than `TitleColumnCount`, the title spans only `FrozenColumnCount` columns.

## Summary Templates

Host any view in a summary. Row templates: `SfDataGrid.CaptionSummaryTemplate`, `SfDataGrid.GroupSummaryTemplate`, `SfDataGrid.TableSummaryTemplate`. Column templates: `DataGridSummaryColumn.Template`. A `DataTemplateSelector` can be assigned directly to the row template properties, but is slow (template conversion cost).

Row template (caption example; the binding context is the `Group` for captions, `SummaryRecordEntry` for group/table):

```xaml
<ContentPage.Resources>
    <local:GroupCaptionConverter x:Key="SummaryConverter" />
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="dataGrid" ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.CaptionSummaryTemplate>
        <DataTemplate>
            <StackLayout Orientation="Horizontal">
                <Label Text="{Binding Converter={StaticResource SummaryConverter}, ConverterParameter={x:Reference dataGrid}}"
                       VerticalTextAlignment="Center" FontAttributes="Bold, Italic" />
            </StackLayout>
        </DataTemplate>
    </syncfusion:SfDataGrid.CaptionSummaryTemplate>
    <syncfusion:SfDataGrid.CaptionSummaryRow>
        <syncfusion:DataGridSummaryRow Name="CaptionSummary" ShowSummaryInRow="True" Title="Total Price: {CaptionSummary}">
            <syncfusion:DataGridSummaryRow.SummaryColumns>
                <syncfusion:DataGridSummaryColumn Name="CaptionSummary" Format="{}{Sum:C0}" MappingName="UnitPrice" SummaryType="DoubleAggregate" />
            </syncfusion:DataGridSummaryRow.SummaryColumns>
        </syncfusion:DataGridSummaryRow>
    </syncfusion:SfDataGrid.CaptionSummaryRow>
</syncfusion:SfDataGrid>
```

Converters via `SummaryCreator`:

```csharp
// Caption
public class GroupCaptionConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is Group group)
        {
            var dataGrid = (SfDataGrid)parameter;
            return SummaryCreator.GetSummaryDisplayTextForRow(group.SummaryDetails, dataGrid.View);
        }
        return null;
    }
    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) => null;
}

// Group and table
public class GroupSummaryConverter : IValueConverter   // same shape for TableSummaryConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is SummaryRecordEntry data)
        {
            var dataGrid = (SfDataGrid)parameter;
            var summaryText = SummaryCreator.GetSummaryDisplayText(data, "UnitPrice", dataGrid.View);
            return "Total Price: " + summaryText.ToString();
        }
        return null;
    }
    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) => null;
}
```

Column template (`ShowSummaryInRow="False"`; same converter pattern):

```xaml
<syncfusion:DataGridSummaryColumn Name="UnitPrice" MappingName="UnitPrice" Format="{}{Sum:C0}" SummaryType="DoubleAggregate">
    <syncfusion:DataGridSummaryColumn.Template>
        <DataTemplate>
            <StackLayout Orientation="Horizontal" BackgroundColor="Gray">
                <Label Text="{Binding Converter={StaticResource SummaryConverter}, ConverterParameter={x:Reference dataGrid}}"
                       TextColor="White" VerticalTextAlignment="Center" />
            </StackLayout>
        </DataTemplate>
    </syncfusion:DataGridSummaryColumn.Template>
</syncfusion:DataGridSummaryColumn>
```

## Formatting

`DataGridSummaryColumn.Format` is `{AggregateFunction:FormatSpecifier}`, with optional literal text:

```csharp
Format = "{Sum:C0}"        // currency, no decimals
Format = "Total: {Sum:C0}" // prefix text
Format = "{Count}"
```

In XAML escape the leading brace: `Format="{}{Sum:C0}"`.

## Aggregate Types and Custom Aggregates

| SummaryType | Built-in functions |
|---|---|
| `CountAggregate` | Count |
| `Int32Aggregate` | Count, Max, Min, Average, Sum |
| `DoubleAggregate` | Count, Max, Min, Average, Sum |
| `Custom` | via `DataGridSummaryColumn.CustomAggregate` |

Implement `ISummaryAggregate`; the `Format` placeholder is the property name on the aggregate (`StdDev`).

```csharp
public class CustomAggregate : ISummaryAggregate
{
    public double StdDev { get; set; }

    public Action<System.Collections.IEnumerable, string, System.ComponentModel.PropertyDescriptor> CalculateAggregateFunc()
    {
        return (items, property, pd) =>
        {
            var enumerableItems = items as IEnumerable<OrderInfo>;
            if (pd.Name == "StdDev")
                this.StdDev = enumerableItems.StdDev<OrderInfo>(q => q.OrderID);
        };
    }
}

public static class LinqExtensions
{
    public static double StdDev<T>(this IEnumerable<T> values, Func<T, double?> selector)
    {
        double value = 0;
        var count = values.Count();
        if (count > 0)
        {
            double? avg = values.Average(selector);
            double sum = values.Select(selector).Sum(d => d.HasValue ? Math.Pow(d.Value - avg.Value, 2) : 0.0);
            value = Math.Sqrt(sum / (count - 1));
        }
        return value;
    }
}
```

```xaml
<syncfusion:DataGridTableSummaryRow Title="Standard Deviation:{TableSummary}" ShowSummaryInRow="True">
    <syncfusion:DataGridTableSummaryRow.SummaryColumns>
        <syncfusion:DataGridSummaryColumn Name="TableSummary"
                                          CustomAggregate="{StaticResource customAggregate}"
                                          Format="{}{StdDev}"
                                          MappingName="OrderID"
                                          SummaryType="Custom" />
    </syncfusion:DataGridTableSummaryRow.SummaryColumns>
</syncfusion:DataGridTableSummaryRow>
```

```csharp
var summaryRow = new DataGridTableSummaryRow { Title = "Standard Deviation:{TableSummary}", ShowSummaryInRow = true };
summaryRow.SummaryColumns.Add(new DataGridSummaryColumn
{
    Name = "TableSummary",
    CustomAggregate = new CustomAggregate(),
    MappingName = "OrderID",
    Format = "{StdDev}",
    SummaryType = Syncfusion.Data.SummaryType.Custom
});
dataGrid.TableSummaryRows.Add(summaryRow);
```

## Overriding the Summary Renderer

Each summary cell has a renderer in `SfDataGrid.CellRenderers`. Remove the key and add your subclass under the same key. Table summary: `DataGridTableSummaryCellRenderer`, key `"TableSummary"`.

```csharp
dataGrid.CellRenderers.Remove("TableSummary");
dataGrid.CellRenderers.Add("TableSummary", new DataGridTableSummaryCellRendererExt());

public class DataGridTableSummaryCellRendererExt : DataGridTableSummaryCellRenderer
{
    protected override void OnSetCellStyle(DataColumnBase dataColumn)
    {
        base.OnSetCellStyle(dataColumn);
        if (dataColumn.ColumnElement != null && dataColumn.ColumnElement.Content is SfDataGridLabel label)
        {
            dataColumn.ColumnElement.Background = Colors.DarkSeaGreen;
            label.HorizontalTextAlignment = TextAlignment.Start;
            label.FontSize = 16;
            label.FontAttributes = FontAttributes.Bold;
            label.TextColor = Colors.FloralWhite;
        }
    }
}
```

## Gotchas

- Source typo fixed: `dataGrid.TableSummaryRows = summaryRow;` (assigning a single row) is invalid; use `TableSummaryRows.Add(summaryRow)`.
- Use `SummaryType.*` (the older `DataGridSummaryType` in the shorter examples is wrong), and `ObservableCollection<ISummaryColumn>`.
- The "Summary for column" XAML samples mention a `Salary` column but use `UnitPrice`; follow the `MappingName`.
- Summary column text alignment follows `DataGridColumn.TextAlignment`.
