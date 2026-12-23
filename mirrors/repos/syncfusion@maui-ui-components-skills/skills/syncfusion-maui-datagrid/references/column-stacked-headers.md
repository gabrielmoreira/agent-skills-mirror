# Stacked Headers

`SfDataGrid` can show extra unbound, multi-level header rows (`StackedHeaderRows`) that span grid columns. Each `DataGridStackedHeaderRow` has `Columns` of `DataGridStackedColumn`.

## Table of Contents
- [Add Stacked Headers](#add-stacked-headers)
- [Add and Remove Child Columns](#add-and-remove-child-columns)
- [Row Height](#row-height)
- [Appearance](#appearance)
- [Template in a Stacked Column](#template-in-a-stacked-column)
- [Gotchas](#gotchas)

## Add Stacked Headers

`DataGridStackedColumn` properties:

- `ColumnMappingNames` - comma-separated `MappingName`s of the grouped columns
- `MappingName` - unique name of the stacked column within the row
- `Text` - text shown in the stacked header

Steps: create a `DataGridStackedHeaderRow`, add `DataGridStackedColumn` objects (set `ColumnMappingNames`) to its `Columns`, then add the row to `SfDataGrid.StackedHeaderRows`.

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridHeaderCell">
        <Setter Property="FontFamily" Value="Roboto-Medium" />
    </Style>
    <Style TargetType="syncfusion:DataGridStackedHeaderCell">
        <Setter Property="FontFamily" Value="Roboto-Medium" />
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" LineBreakMode="NoWrap" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer" LineBreakMode="NoWrap" />
        <syncfusion:DataGridTextColumn MappingName="City" HeaderText="Ship City" LineBreakMode="NoWrap" />
        <syncfusion:DataGridTextColumn MappingName="Country" HeaderText="Ship Country" Width="133" LineBreakMode="NoWrap" />
    </syncfusion:SfDataGrid.Columns>
    <syncfusion:SfDataGrid.StackedHeaderRows>
        <syncfusion:DataGridStackedHeaderRow>
            <syncfusion:DataGridStackedHeaderRow.Columns>
                <syncfusion:DataGridStackedColumn ColumnMappingNames="OrderID,Customer,City,Country"
                                                  Text="Order Shipment Details"
                                                  MappingName="SalesDetails" />
            </syncfusion:DataGridStackedHeaderRow.Columns>
        </syncfusion:DataGridStackedHeaderRow>
        <syncfusion:DataGridStackedHeaderRow>
            <syncfusion:DataGridStackedHeaderRow.Columns>
                <syncfusion:DataGridStackedColumn ColumnMappingNames="OrderID,Customer"
                                                  Text="Order Details"
                                                  MappingName="OrderDetails" />
                <syncfusion:DataGridStackedColumn ColumnMappingNames="City,Country"
                                                  Text="Shipping Details"
                                                  MappingName="ShippingDetails" />
            </syncfusion:DataGridStackedHeaderRow.Columns>
        </syncfusion:DataGridStackedHeaderRow>
    </syncfusion:SfDataGrid.StackedHeaderRows>
</syncfusion:SfDataGrid>
```

```csharp
var stackedHeaderRow = new DataGridStackedHeaderRow();
stackedHeaderRow.Columns.Add(new DataGridStackedColumn()
{
    ColumnMappingNames = "OrderID,Customer,City,Country",
    Text = "Order Shipment Details",
    MappingName = "SalesDetails",
});
dataGrid.StackedHeaderRows.Add(stackedHeaderRow);

var stackedHeaderRow1 = new DataGridStackedHeaderRow();
stackedHeaderRow1.Columns.Add(new DataGridStackedColumn()
{
    ColumnMappingNames = "OrderID,Customer",
    Text = "Order Details",
    MappingName = "OrderDetails",
});
stackedHeaderRow1.Columns.Add(new DataGridStackedColumn()
{
    ColumnMappingNames = "City,Country",
    Text = "Shipping Details",
    MappingName = "ShippingDetails",
});
dataGrid.StackedHeaderRows.Add(stackedHeaderRow1);
```

## Add and Remove Child Columns

Edit `ColumnMappingNames` on an existing stacked column.

```csharp
// Add the "Product" column
var childColumn = dataGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames;
dataGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames = childColumn + "," + "Product";

// Remove the "OrderID" column
var names = dataGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames.Split(',').ToList();
names.Remove("OrderID");
dataGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames = string.Join(",", names);
```

## Row Height

`SfDataGrid.HeaderRowHeight` sets the height of the header rows, including stacked headers.

```csharp
dataGrid.HeaderRowHeight = 60;
```

For per-row control, handle `QueryRowHeight`:

```csharp
dataGrid.QueryRowHeight += DataGrid_QueryRowHeight;

void DataGrid_QueryRowHeight(object sender, DataGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex <= dataGrid.GetHeaderIndex())
    {
        e.Height = 60;
        e.Handled = true;
    }
}
```

## Appearance

`DataGridStyle` properties (via `SfDataGrid.DefaultStyle`):

- `StackedHeaderRowFontSize` (default 14)
- `StackedHeaderRowFontFamily`
- `StackedHeaderRowFontAttributes` (default normal)
- `StackedHeaderRowBackground`
- `StackedHeaderRowTextColor`

```xaml
<syncfusion:SfDataGrid.DefaultStyle>
    <syncfusion:DataGridStyle StackedHeaderRowFontSize="20"
                              StackedHeaderRowFontFamily="Helvetica Neue"
                              StackedHeaderRowFontAttributes="Bold"
                              StackedHeaderRowBackground="#778da9"
                              StackedHeaderRowTextColor="White" />
</syncfusion:SfDataGrid.DefaultStyle>
```

```csharp
dataGrid.DefaultStyle.StackedHeaderRowFontSize = 20;
dataGrid.DefaultStyle.StackedHeaderRowFontFamily = "Helvetica Neue";
dataGrid.DefaultStyle.StackedHeaderRowFontAttributes = FontAttributes.Bold;
dataGrid.DefaultStyle.StackedHeaderRowBackground = Color.FromArgb("#778da9");
dataGrid.DefaultStyle.StackedHeaderRowTextColor = Color.FromArgb("#FFFFFF");
```

### Conditional styling

Style `DataGridStackedHeaderCell` with a converter that reads `CellValue`:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <style:CellStyleConverter x:Key="cellStyleConverter"/>
        <Style TargetType="syncfusion:DataGridStackedHeaderCell">
            <Setter Property="Background"
                    Value="{Binding Source={RelativeSource Mode=Self}, Converter={StaticResource Key=cellStyleConverter}}"/>
            <Setter Property="FontFamily" Value="Roboto-Medium" />
        </Style>
    </ResourceDictionary>
</ContentPage.Resources>
```

```csharp
public class CellStyleConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is DataGridStackedHeaderCell cell && cell.CellValue != null)
        {
            return cell.CellValue.ToString() switch
            {
                "Order Shipment Details" => Color.FromArgb("#BEBFC5"),
                "Order Details" => Color.FromArgb("#91A3B0"),
                "Shipping Details" => Color.FromArgb("#E6E6FA"),
                _ => Color.FromArgb("#FFFFFF")
            };
        }
        return Color.FromArgb("#FFFFFF");
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        => throw new NotImplementedException();
}
```

## Template in a Stacked Column

Load any view with `DataGridStackedColumn.Template`. Place image resources in `Resources/Images` and reference them by file name only.

```xaml
<syncfusion:DataGridStackedColumn ColumnMappingNames="City,Country">
    <syncfusion:DataGridStackedColumn.Template>
        <DataTemplate>
            <Grid BackgroundColor="#7d8597" Padding="5">
                <Label Text="Shipping Details" TextColor="#FFFFFF"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center"
                       FontAttributes="Bold"/>
                <Image Source="Image0.png" HeightRequest="20" Margin="5" />
            </Grid>
        </DataTemplate>
    </syncfusion:DataGridStackedColumn.Template>
</syncfusion:DataGridStackedColumn>
```

```csharp
stackedHeaderRow1.Columns.Add(new DataGridStackedColumn()
{
    ColumnMappingNames = "City,Country",
    Text = "Shipping Details",
    MappingName = "ShippingDetails",
    Template = new DataTemplate(() =>
    {
        var grid = new Grid { BackgroundColor = Color.FromArgb("#7d8597"), Padding = new Thickness(5) };
        grid.Children.Add(new Label
        {
            Text = "Shipping Details",
            TextColor = Colors.White,
            HorizontalTextAlignment = TextAlignment.Center,
            VerticalTextAlignment = TextAlignment.Center,
            FontAttributes = FontAttributes.Bold
        });
        grid.Children.Add(new Image { Source = "Image0.png", HeightRequest = 20, Margin = new Thickness(5) });
        return grid;
    })
});
```

## Gotchas

- `ColumnMappingNames` must contain the `MappingName`s of existing grid columns.
- `HeaderRowHeight` applies to all header rows; use `QueryRowHeight` for per-row heights.
- Stacked rows are added in order: the first `DataGridStackedHeaderRow` is the topmost level.
- For annotation-based grouping, use `[Display(GroupName = "...")]` (see [columns.md](columns.md)).
