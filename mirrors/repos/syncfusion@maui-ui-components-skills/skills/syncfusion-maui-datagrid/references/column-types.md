# Column Types

Usage of the basic column types: Text, CheckBox, Image, Template, Date, Numeric, Percent, Currency, TimePicker, Hyperlink, CheckBoxSelector, and the row header. For ComboBox, Picker, and MultiColumnComboBox columns see [column-types-advanced.md](column-types-advanced.md). For the column/renderer table see [columns.md](columns.md); for shared `DataGridColumn` properties see [column-properties.md](column-properties.md).

## Table of Contents
- [DataGridTextColumn](#datagridtextcolumn)
- [DataGridCheckBoxColumn](#datagridcheckboxcolumn)
- [DataGridImageColumn](#datagridimagecolumn)
- [DataGridTemplateColumn](#datagridtemplatecolumn)
- [DataGridDateColumn](#datagriddatecolumn)
- [DataGridNumericColumn](#datagridnumericcolumn)
- [DataGridPercentColumn](#datagridpercentcolumn)
- [DataGridCurrencyColumn](#datagridcurrencycolumn)
- [DataGridTimePickerColumn](#datagridtimepickercolumn)
- [DataGridHyperlinkColumn](#datagridhyperlinkcolumn)
- [DataGridCheckBoxSelectorColumn](#datagridcheckboxselectorcolumn)
- [Row Header](#row-header)
- [Gotchas](#gotchas)

## DataGridTextColumn

Hosts textual content; each cell shows the property named by `MappingName`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "OrderID", HeaderText = "Order ID" });
```

## DataGridCheckBoxColumn

Loads a `CheckBox` in each cell. Auto-generated for `bool` properties.

```xaml
<syncfusion:DataGridCheckBoxColumn MappingName="IsOnline" HeaderText="Is Online" />
```

```csharp
dataGrid.Columns.Add(new DataGridCheckBoxColumn() { MappingName = "IsOnline", HeaderText = "Is Online" });
```

> **Note:** The column is read-only by default. Set `AllowEditing="True"` on the column or on `SfDataGrid` to let users toggle it.

```xaml
<syncfusion:DataGridCheckBoxColumn MappingName="IsOnline" AllowEditing="True" />
<!-- or grid level -->
<syncfusion:SfDataGrid AllowEditing="True" />
```

## DataGridImageColumn

Displays an image per cell. The bound property must be `ImageSource`. Images can be loaded `FromFile`, `FromResource` (embedded resource), `FromStream` (`byte[]`), or `FromURI`.

```xaml
<syncfusion:DataGridImageColumn MappingName="DealerImage" HeaderText="Dealer" Aspect="AspectFit" />
```

```csharp
dataGrid.Columns.Add(new DataGridImageColumn() { MappingName = "DealerImage", HeaderText = "Dealer" });
```

`DataGridImageColumn.Aspect` values:

- `AspectFit` (default) - scale to fit, keep aspect ratio
- `AspectFill` - scale to fill, keep aspect ratio; content may be clipped
- `Fill` - stretch to fill, ignore aspect ratio

## DataGridTemplateColumn

Extends the column with your own view via `CellTemplate`. The record is the template's `BindingContext`.

```xaml
<syncfusion:DataGridTemplateColumn MappingName="CustomerID" HeaderText="Customer ID">
    <syncfusion:DataGridTemplateColumn.CellTemplate>
        <DataTemplate>
            <StackLayout>
                <Label Text="{Binding CustomerID}" TextColor="Blue" />
            </StackLayout>
        </DataTemplate>
    </syncfusion:DataGridTemplateColumn.CellTemplate>
</syncfusion:DataGridTemplateColumn>
```

### Edit template

Load any view in edit mode with `EditTemplate`:

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       SelectionMode="Multiple" NavigationMode="Cell"
                       AllowEditing="True" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTemplateColumn HeaderText="Is Confirmed" MappingName="IsOnline" Width="100">
            <syncfusion:DataGridTemplateColumn.CellTemplate>
                <DataTemplate>
                    <Label HorizontalTextAlignment="Center" VerticalTextAlignment="Center"
                           Text="{Binding IsOnline}" TextColor="Black" />
                </DataTemplate>
            </syncfusion:DataGridTemplateColumn.CellTemplate>
            <syncfusion:DataGridTemplateColumn.EditTemplate>
                <DataTemplate>
                    <CheckBox IsChecked="{Binding IsOnline}" />
                </DataTemplate>
            </syncfusion:DataGridTemplateColumn.EditTemplate>
        </syncfusion:DataGridTemplateColumn>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

### Template selector

Assign a selector to `CellTemplate`:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="low">
            <Label Text="{Binding UnitPrice}" TextColor="White" BackgroundColor="Red"
                   HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
        </DataTemplate>
        <DataTemplate x:Key="average">
            <Label Text="{Binding UnitPrice}" TextColor="Black" BackgroundColor="Yellow"
                   HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
        </DataTemplate>
        <DataTemplate x:Key="high">
            <Label Text="{Binding UnitPrice}" TextColor="White" BackgroundColor="Green"
                   HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
        </DataTemplate>
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:DataGridTemplateColumn MappingName="UnitPrice" HeaderText="Unit Price">
    <syncfusion:DataGridTemplateColumn.CellTemplate>
        <local:FreightTemplateSelector High="{StaticResource high}"
                                       Average="{StaticResource average}"
                                       Low="{StaticResource low}" />
    </syncfusion:DataGridTemplateColumn.CellTemplate>
</syncfusion:DataGridTemplateColumn>
```

```csharp
public class FreightTemplateSelector : DataTemplateSelector
{
    public DataTemplate Low { get; set; }
    public DataTemplate Average { get; set; }
    public DataTemplate High { get; set; }

    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        var value = double.Parse((item as OrderInfo).UnitPrice);
        if (value > 750) return High;
        else if (value > 500) return Average;
        else return Low;
    }
}
```

> **Note:** Template selectors can cause performance issues because converting template views takes time.

### DatePicker in a cell

```xaml
<syncfusion:DataGridTemplateColumn MappingName="ShippingDate" HeaderText="Shipping Date">
    <syncfusion:DataGridTemplateColumn.CellTemplate>
        <DataTemplate>
            <StackLayout Margin="10">
                <DatePicker Date="{Binding ShippedDate}" TextColor="Black" />
            </StackLayout>
        </DataTemplate>
    </syncfusion:DataGridTemplateColumn.CellTemplate>
</syncfusion:DataGridTemplateColumn>
```

## DataGridDateColumn

Displays dates; the property must be `DateTime`.

```xaml
<syncfusion:DataGridDateColumn Format="d" HeaderText="Date" MappingName="ShippedDate" />
```

```csharp
dataGrid.Columns.Add(new DataGridDateColumn() { MappingName = "ShippedDate", HeaderText = "Date", Format = "d" });
```

## DataGridNumericColumn

Displays numeric data (`int`, `double`, `float`, ...).

```xaml
<syncfusion:DataGridNumericColumn Format="C" HeaderText="Order ID" MappingName="OrderID" />
```

```csharp
dataGrid.Columns.Add(new DataGridNumericColumn() { MappingName = "OrderID", HeaderText = "Order ID", Format = "C" });
```

### AllowNullValue

`AllowNullValue` lets the cell commit `null` on end edit.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" AutoGenerateColumnsMode="None"
                       AllowEditing="True" SelectionMode="Single" NavigationMode="Cell">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn HeaderText="Order ID" MappingName="OrderID" AllowNullValue="True" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.SelectionMode = DataGridSelectionMode.Single;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
dataGrid.Columns.Add(new DataGridNumericColumn() { MappingName = "OrderID", HeaderText = "OrderID", AllowNullValue = true });
```

### Number formatting

Culture-aware formatting with these properties:

- `Minimum` / `Maximum` - value bounds
- `ShowClearButton` - clear button for the value
- `Placeholder` - shown when the cell value is null
- `NullValue` - value used when the cell value is null
- `NumberDecimalDigits` - digits after the decimal point

```xaml
<syncfusion:DataGridNumericColumn MappingName="UnitPrice" HeaderText="Unit Price" NumberDecimalDigits="4" />
```

```csharp
dataGrid.Columns.Add(new DataGridNumericColumn() { MappingName = "UnitPrice", HeaderText = "Unit Price", NumberDecimalDigits = 4 });
```

## DataGridPercentColumn

Displays and edits percentage values across platforms with two modes, culture-aware formatting, numeric filtering, and serialization. `PercentEditMode` (`DataGridPercentEditMode`) controls interpretation:

- `PercentMode` - display values as percentages
- `DoubleMode` - treat the cell value as a plain double

```xaml
<syncfusion:DataGridPercentColumn MappingName="Discount" HeaderText="Discount" PercentEditMode="DoubleMode" />
```

```csharp
dataGrid.Columns.Add(new DataGridPercentColumn()
{
    MappingName = "Discount",
    HeaderText = "Discount",
    PercentEditMode = DataGridPercentEditMode.DoubleMode
});
```

Set `AllowNullValue="True"` to allow nulls (works only when the underlying property is nullable).

## DataGridCurrencyColumn

Displays numeric values with a currency symbol. Add it manually; the property must be numeric.

```xaml
<syncfusion:DataGridCurrencyColumn HeaderText="Unit Price" MappingName="UnitPrice" CurrencySymbol="€" />
```

```csharp
dataGrid.Columns.Add(new DataGridCurrencyColumn() { MappingName = "UnitPrice", HeaderText = "Unit Price", CurrencySymbol = "€" });
```

- `CurrencySymbol` - defaults to the current culture's symbol.
- `AllowNullValue="True"` - allows nulls (nullable property types only).

## DataGridTimePickerColumn

Displays a time span; hosts `SfTimePicker` in edit mode.

```xaml
<syncfusion:DataGridTimePickerColumn HeaderText="Delivery Time" MappingName="DeliveryTime" Format="hh\:mm" />
```

```csharp
dataGrid.Columns.Add(new DataGridTimePickerColumn()
{
    MappingName = "DeliveryTime",
    HeaderText = "Delivery Time",
    Format = @"hh\:mm"
});
```

- `AllowNull` - restrict or allow null values.
- `NullValue` - hint text shown instead of null; does not work when `AllowNull` is `false`.
- `Minimum` / `Maximum` - restrict the input range.
- `Format` - format of the time span value.

## DataGridHyperlinkColumn

Inherits `DataGridTextColumn` and renders clickable link text in each cell.

```xaml
<syncfusion:DataGridHyperlinkColumn HeaderText="Country" MappingName="Country" />
```

```csharp
dataGrid.Columns.Add(new DataGridHyperlinkColumn() { MappingName = "Country", HeaderText = "Country" });
```

Navigate when the cell value is a valid URI, or handle `CurrentCellRequestNavigating` (raised on click). `DataGridCurrentCellRequestNavigatingEventArgs.NavigateText` returns the column `DisplayBinding` value if defined, otherwise the `MappingName` value.

```csharp
dataGrid.CurrentCellRequestNavigating += dataGrid_CurrentCellRequestNavigating;

private void dataGrid_CurrentCellRequestNavigating(object sender, DataGridCurrentCellRequestNavigatingEventArgs e)
{
    string address = "https://en.wikipedia.org/wiki/" + e.NavigateText;
    Launcher.OpenAsync(new Uri(address));
}
```

Cancel navigation with `e.Cancel = true`.

### HyperlinkTextColor

`DataGridStyle.HyperlinkTextColor` sets the link color. It takes precedence over a `DataGridCell` `TextColor`; if it is not set, cell styles decide.

```xaml
<syncfusion:SfDataGrid.DefaultStyle>
    <syncfusion:DataGridStyle HyperlinkTextColor="Yellow"/>
</syncfusion:SfDataGrid.DefaultStyle>
```

```csharp
dataGrid.DefaultStyle = new DataGridStyle { HyperlinkTextColor = Colors.Yellow };
```

## DataGridCheckBoxSelectorColumn

Selects/deselects rows with an `SfCheckBox`. It is not bound to a data object, is added like any column, supports only row selection, and follows `SelectionMode`. The header shows a checkbox that selects/deselects all rows by default.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" SelectionMode="Multiple">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridCheckBoxSelectorColumn MappingName="SelectorColumn" Width="50" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.SelectionMode = DataGridSelectionMode.Multiple;
dataGrid.Columns.Add(new DataGridCheckBoxSelectorColumn() { MappingName = "SelectorColumn", Width = 50 });
```

### Text in the header

Set `AllowCheckboxOnHeader="False"` to show `HeaderText` instead of the header checkbox:

```xaml
<syncfusion:DataGridCheckBoxSelectorColumn MappingName="SelectorColumn" Width="100"
                                           AllowCheckboxOnHeader="False" HeaderText="Selector" />
```

### Cancel or change the checkbox state

Handle `SfDataGrid.CheckboxSelectorChecked`. In `DataGridCheckboxSelectorCheckedEventArgs`, set `Cancel = true` to leave selection unchanged, or set `NewValue` (`CheckState`) to apply that state. `RowIndex` identifies the row.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" SelectionMode="Multiple"
                       CheckboxSelectorChecked="OnCellCheckBoxClick" />
```

```csharp
dataGrid.CheckboxSelectorChecked += OnCellCheckBoxClick;

void OnCellCheckBoxClick(object sender, DataGridCheckboxSelectorCheckedEventArgs e)
{
    if (e.RowIndex == 1)
        e.Cancel = true;
    else if (e.RowIndex == 2)
        e.NewValue = CheckState.Checked;
}
```

### Limitations

- No cell selection.
- No sorting, filtering, or grouping.
- Excluded from printing and exporting.
- No filter row support.

## Row Header

The row header is a frozen first cell in each row. Set `SfDataGrid.ShowRowHeader="True"`; width is `SfDataGrid.RowHeaderWidth` (default `30`). Load a template with `SfDataGrid.RowHeaderTemplate`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       ShowRowHeader="True"
                       RowHeaderWidth="40"
                       GridLinesVisibility="Both"
                       HeaderGridLinesVisibility="Both">
    <syncfusion:SfDataGrid.RowHeaderTemplate>
        <DataTemplate>
            <Label Text="{Binding ID}" HorizontalTextAlignment="Center" VerticalTextAlignment="Center"/>
        </DataTemplate>
    </syncfusion:SfDataGrid.RowHeaderTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ShowRowHeader = true;
dataGrid.GridLinesVisibility = GridLinesVisibility.Both;
dataGrid.HeaderGridLinesVisibility = GridLinesVisibility.Both;
```

## Gotchas

- `DataGridCheckBoxColumn` is read-only until `AllowEditing` is `true`.
- `AllowNullValue` on Numeric, Percent, and Currency columns works only with nullable property types.
- `DataGridTimePickerColumn.NullValue` is ignored when `AllowNull` is `false`.
- `DataGridCheckBoxSelectorColumn` is not exported or printed and cannot be sorted, filtered, or grouped.
- `HyperlinkTextColor` overrides cell `TextColor`.
