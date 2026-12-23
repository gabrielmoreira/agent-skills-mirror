# Column Properties (DataGridColumn)

`DataGridColumn` is the base type of every column, so these properties apply to all column types.

## Table of Contents
- [Binding: MappingName and DisplayBinding](#binding-mappingname-and-displaybinding)
- [Cell Templates](#cell-templates)
- [Text Alignment](#text-alignment)
- [Header Customization](#header-customization)
- [Width and Visibility](#width-and-visibility)
- [Padding](#padding)
- [Formatting](#formatting)
- [Line Break Modes](#line-break-modes)
- [Gotchas](#gotchas)

## Binding: MappingName and DisplayBinding

`MappingName` associates the column with a data-source property. If you set only `MappingName`, `DisplayBinding` is generated automatically. Sorting and filtering use `MappingName`.

Use a converter on `DisplayBinding` to change the displayed content:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <local:DisplayBindingConverter x:Key="displayBindingConverter" />
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="CustomerID"
                                       DisplayBinding="{Binding CustomerID,
                                       Converter={StaticResource displayBindingConverter}}" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
public class DisplayBindingConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
        => value != null ? "Customer : " + value.ToString() : null;

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        => throw new NotImplementedException();
}
```

## Cell Templates

Set `DataGridColumn.CellTemplate` to render a cell with MAUI controls and conditional styling (`DataTrigger` or binding). In edit mode, the editor for the column type is loaded.

```xaml
<syncfusion:DataGridNumericColumn HeaderText="Order ID" MappingName="OrderID">
    <syncfusion:DataGridNumericColumn.CellTemplate>
        <DataTemplate>
            <Label Text="{Binding OrderID}" TextColor="Red"
                   HorizontalOptions="Center" VerticalOptions="Center"/>
        </DataTemplate>
    </syncfusion:DataGridNumericColumn.CellTemplate>
</syncfusion:DataGridNumericColumn>
```

### DataTemplateSelector

Assign a `DataTemplateSelector` to `CellTemplate` to choose a template per record:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="DefaultTemplate">
            <Grid Background="#FFF3E0" Padding="5">
                <Label Text="{Binding OrderID}" TextColor="#E65100" FontAttributes="Bold"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
            </Grid>
        </DataTemplate>
        <DataTemplate x:Key="AlternateTemplate">
            <Grid Background="#E3F2FD" Padding="5">
                <Label Text="{Binding OrderID}" TextColor="#0D47A1" FontAttributes="Bold"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
            </Grid>
        </DataTemplate>
        <selector:CustomCellTemplateSelector x:Key="OrderTemplateSelector"
                                             DefaultTemplate="{StaticResource DefaultTemplate}"
                                             AlternateTemplate="{StaticResource AlternateTemplate}" />
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:DataGridNumericColumn HeaderText="Order ID" MappingName="OrderID"
                                  CellTemplate="{StaticResource OrderTemplateSelector}"/>
```

```csharp
public class CustomCellTemplateSelector : DataTemplateSelector
{
    public DataTemplate DefaultTemplate { get; set; }
    public DataTemplate AlternateTemplate { get; set; }

    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        if (item is OrderModel order)
            return order.OrderID % 2 == 0 ? AlternateTemplate : DefaultTemplate;
        return DefaultTemplate;
    }
}
```

### Reuse one template across columns

Set `SetCellBoundValue="True"`. The `BindingContext` becomes a helper object with `Value` (the column's mapped value) and `Record` (the original data object).

```xaml
<DataTemplate x:Key="cellTemplate">
    <Label Text="{Binding Path=Value}" HorizontalOptions="Center" VerticalOptions="Center" TextColor="#E65100"/>
</DataTemplate>

<syncfusion:DataGridNumericColumn MappingName="OrderID" SetCellBoundValue="True"
                                  CellTemplate="{StaticResource cellTemplate}"/>
<syncfusion:DataGridTextColumn MappingName="City" SetCellBoundValue="True"
                               CellTemplate="{StaticResource cellTemplate}" />
```

> **Note:** `CellTemplate` is not supported by `DataGridCheckBoxColumn`, `DataGridImageColumn`, and `DataGridUnboundColumn`. Complex templates can hurt scrolling performance on large datasets.

## Text Alignment

Use `HeaderTextAlignment` and `CellTextAlignment`. Defaults depend on column type: numeric and date columns are right-aligned; text columns are left-aligned.

```xaml
<syncfusion:DataGridNumericColumn MappingName="OrderID"
                                  CellTextAlignment="End"
                                  HeaderTextAlignment="Center" />
```

### Vertical Text Alignment

`DataGridColumn.VerticalTextAlignment` aligns text vertically in data cells; useful when `RowHeight` is increased or rows are auto-sized. It takes the MAUI `TextAlignment` enum and is independent of `CellTextAlignment`.

| Value | Description |
|-------|-------------|
| `Start` | Top of the cell |
| `Center` | Vertical center (default) |
| `End` | Bottom of the cell |

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       AutoGenerateColumnsMode="None" RowHeight="70">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn MappingName="OrderID" VerticalTextAlignment="Start" />
        <syncfusion:DataGridTextColumn MappingName="ShipCountry"
                                       CellTextAlignment="End" VerticalTextAlignment="End" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.Columns.Add(new DataGridTextColumn()
{
    MappingName = "ShipCountry",
    CellTextAlignment = TextAlignment.End,
    VerticalTextAlignment = TextAlignment.End
});

// Change at runtime; cells realign
dataGrid.Columns[0].VerticalTextAlignment = TextAlignment.End;
```

#### Through CellStyle

Add a setter for `DataGridCell.VerticalTextAlignment` (value or binding) in `DataGridColumn.CellStyle`. When present, it takes precedence over `DataGridColumn.VerticalTextAlignment`; otherwise the column value is used.

```xaml
<syncfusion:DataGridTextColumn MappingName="CustomerID" HeaderText="Customer ID">
    <syncfusion:DataGridTextColumn.CellStyle>
        <Style TargetType="syncfusion:DataGridCell">
            <Setter Property="VerticalTextAlignment" Value="End" />
        </Style>
    </syncfusion:DataGridTextColumn.CellStyle>
</syncfusion:DataGridTextColumn>
```

```csharp
customerID.CellStyle = new Style(typeof(DataGridCell))
{
    Setters =
    {
        new Setter { Property = DataGridCell.VerticalTextAlignmentProperty, Value = TextAlignment.End }
    }
};
```

## Header Customization

- `HeaderText` - header content; falls back to `MappingName` when not set.
- `HeaderTemplate` - custom header view.

```xaml
<syncfusion:DataGridTextColumn MappingName="OrderID">
    <syncfusion:DataGridTextColumn.HeaderTemplate>
        <DataTemplate>
            <Label Text="Order ID" TextColor="Black" BackgroundColor="Yellow" />
        </DataTemplate>
    </syncfusion:DataGridTextColumn.HeaderTemplate>
</syncfusion:DataGridTextColumn>
```

### Bind a view model property in the header template

Set the `BindingContext` of the element inside the template to the view model:

```xaml
<syncfusion:DataGridTextColumn MappingName="OrderID">
    <syncfusion:DataGridColumn.HeaderTemplate>
        <DataTemplate>
            <StackLayout>
                <Label BindingContext="{StaticResource viewModel}"
                       Text="{Binding Headertext}"
                       VerticalOptions="CenterAndExpand" HorizontalOptions="CenterAndExpand"
                       TextColor="Blue" IsVisible="{Binding Visibility}" />
            </StackLayout>
        </DataTemplate>
    </syncfusion:DataGridColumn.HeaderTemplate>
</syncfusion:DataGridTextColumn>
```

## Width and Visibility

`Width` is unset by default; columns then render with `SfDataGrid.DefaultColumnWidth`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       AutoGenerateColumnsMode="None"
                       DefaultColumnWidth="120">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" Width="100" />
        <syncfusion:DataGridTextColumn MappingName="Hidden" Visible="False" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
// Auto-generated columns
private void DataGrid_AutoGeneratingColumn(object sender, DataGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "OrderID")
    {
        e.Column.Width = 100;
        e.Column.Visible = false;
    }
}

// Manual columns
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "OrderID", Width = 100, Visible = false });
```

> **Note:** Hide a column with `Visible="False"` (default `True`); do not set `Width` to `0`.

See [column-sizing.md](column-sizing.md) for `ColumnWidthMode`, `MinimumWidth`, and `MaximumWidth`.

## Padding

`CellPadding` and `HeaderPadding` set padding in display mode:

```xaml
<syncfusion:DataGridTextColumn MappingName="OrderID" CellTextAlignment="Start"
                               CellPadding="10,0,0,0" HeaderPadding="10,0,0,0" />
```

```csharp
orderID.CellPadding = new Thickness(10, 0, 0, 0);
orderID.HeaderPadding = new Thickness(10, 0, 0, 0);
```

## Formatting

`DataGridColumn.Format` applies a format string to the underlying data type:

- `C` / `C2` - currency (e.g. $1,234.56)
- `N` / `N2` - number with decimals (e.g. 1,234.56)
- `P` / `P2` - percentage (e.g. 123.46%)
- `d` - short date
- `dd/MM/yyyy` - custom date
- `hh\:mm` - time

```xaml
<syncfusion:DataGridTextColumn MappingName="Freight" Format="C2" />
<syncfusion:DataGridTextColumn MappingName="ShippingDate" Format="dd/MM/yyyy" />
<syncfusion:DataGridTextColumn MappingName="Discount" Format="P2" />
```

```csharp
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "Freight", Format = "C2" });
```

### Format with a converter

```xaml
<syncfusion:DataGridTextColumn HeaderText="Freight" MappingName="Freight"
                               DisplayBinding="{Binding Freight, Converter={StaticResource summaryConverter}}" />
```

```csharp
public class SummaryConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
        => value != null ? string.Format("$ {0}", value) : null;

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
        => throw new NotImplementedException();
}
```

> **Note:** For auto-generated columns, apply format by handling `SfDataGrid.AutoGeneratingColumn`.

### Different culture per column

Set `DataGridColumn.CultureInfo`; the column formats values by the property type:

```csharp
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "Customer", CultureInfo = new CultureInfo("en-US") });
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "OrderID", Format = "C", CultureInfo = new CultureInfo("en-GB") });

// Auto-generated columns
private void dataGrid_AutoGeneratingColumn(object sender, DataGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "OrderID")
    {
        e.Column.Format = "C";
        e.Column.CultureInfo = new CultureInfo("en-US");
    }
}
```

## Line Break Modes

- `HeaderLineBreakMode` - wrapping/truncation of header text.
- `LineBreakMode` - wrapping/truncation of cell values. Values include `WordWrap`, `NoWrap`, `CharacterWrap`.

```xaml
<syncfusion:DataGridTextColumn MappingName="CustomerName"
                               HeaderLineBreakMode="NoWrap"
                               LineBreakMode="WordWrap" />
```

```csharp
dataGrid.Columns.Add(new DataGridTextColumn()
{
    MappingName = "CustomerName",
    HeaderLineBreakMode = LineBreakMode.NoWrap,
    LineBreakMode = LineBreakMode.WordWrap,
});
```

> **Note:** Truncation modes do not work on Windows. There, text is truncated by default and cannot be wrapped or configured through `LineBreakMode`.

## Gotchas

- `CellTemplate` is not supported by the CheckBox, Image, and Unbound columns.
- With `SetCellBoundValue="True"`, bind to `Value`/`Record`, not to the data property directly.
- Hide columns with `Visible="False"`, not `Width="0"`.
- A `CellStyle` setter for `VerticalTextAlignment` overrides the column's `VerticalTextAlignment`.
- `LineBreakMode` truncation is ignored on Windows.
