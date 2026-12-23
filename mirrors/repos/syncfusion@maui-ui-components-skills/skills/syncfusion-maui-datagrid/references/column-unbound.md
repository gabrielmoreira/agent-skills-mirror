# Unbound Columns

Add columns that are not bound to the data objects in the source using `DataGridUnboundColumn`.

## Table of Contents
- [Create an Unbound Column](#create-an-unbound-column)
- [Populate with Expression](#populate-with-expression)
- [Populate with QueryUnboundColumnValue](#populate-with-queryunboundcolumnvalue)
- [Gotchas](#gotchas)

## Create an Unbound Column

`MappingName` is mandatory (it identifies the column) but does not need to exist in the data object.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer"/>
        <syncfusion:DataGridNumericColumn MappingName="Quantity" HeaderText="Quantity" Format="#"/>
        <syncfusion:DataGridNumericColumn MappingName="UnitPrice" HeaderText="Unit Price" Format="C"/>
        <syncfusion:DataGridUnboundColumn MappingName="TotalPrice"
                                          HeaderText="Total"
                                          Expression="UnitPrice*Quantity"
                                          Format="C" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
dataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "Customer", HeaderText = "Customer" });
dataGrid.Columns.Add(new DataGridNumericColumn() { MappingName = "Quantity", HeaderText = "Quantity", Format = "#" });
dataGrid.Columns.Add(new DataGridNumericColumn() { MappingName = "UnitPrice", HeaderText = "Unit Price", Format = "C" });
dataGrid.Columns.Add(new DataGridUnboundColumn()
{
    MappingName = "TotalPrice",
    HeaderText = "Total",
    Expression = "UnitPrice*Quantity",
    Format = "C"
});
```

Fill values with one of two approaches:

1. `Expression` - simple arithmetic and logical calculations
2. `QueryUnboundColumnValue` event - complex logic and custom data retrieval

## Populate with Expression

`Expression` computes the display value. Evaluation is case-sensitive by default; set `CaseSensitive="False"` to disable.

| Operation | Operator | Example |
|-----------|----------|---------|
| Add | `+` | `UnitPrice + Tax` |
| Subtract | `-` | `Price - Discount` |
| Multiply | `*` | `UnitPrice * Quantity` |
| Divide | `/` | `Total / ItemCount` |
| Power | `^` | `Value ^ 2` |
| Mod | `%` | `Quantity % 12` |
| Greater Than | `>` | `Price > 1000` |
| Less Than | `<` | `Quantity < 10` |
| Equal | `=` | `Status = 'Active'` |
| Greater Than or Equal | `>=` | `Rating >= 4` |
| Less Than or Equal | `<=` | `Age <= 18` |

Logical operators use character codes:

| Operation | Character Code | Example |
|-----------|----------------|---------|
| AND | `(char)135` | `(Quantity > 10)(char)135(UnitPrice > 100)` |
| OR | `(char)136` | `(Quantity > 10)(char)136(UnitPrice > 100)` |
| NOT | `(char)137` | `(char)137(IsApproved)` |

## Populate with QueryUnboundColumnValue

`SfDataGrid.QueryUnboundColumnValue` fires when a value for an unbound cell is requested. `DataGridUnboundColumnEventArgs`:

- `Column` - the `DataGridColumn` of the cell
- `OriginalSender` - the data grid raising the event
- `Record` - the underlying row data object
- `UnboundAction` - the action that triggered the event (`DataGridUnboundActions`, e.g. `QueryData`)
- `Value` - gets or sets the cell value based on `UnboundAction`

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       QueryUnboundColumnValue="DataGrid_QueryUnboundColumnValue"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn MappingName="Quantity" HeaderText="Quantity" Format="#"/>
        <syncfusion:DataGridNumericColumn MappingName="UnitPrice" HeaderText="Unit Price" Format="C"/>
        <syncfusion:DataGridUnboundColumn MappingName="TotalPrice" HeaderText="Total"/>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.QueryUnboundColumnValue += DataGrid_QueryUnboundColumnValue;

private void DataGrid_QueryUnboundColumnValue(object? sender, DataGridUnboundColumnEventArgs e)
{
    if (e.UnboundAction == DataGridUnboundActions.QueryData)
    {
        var recordType = e.Record?.GetType();
        if (recordType == null)
            return;

        var unitPriceProperty = recordType.GetProperty("UnitPrice");
        var quantityProperty = recordType.GetProperty("Quantity");
        if (unitPriceProperty == null || quantityProperty == null)
            return;

        var unitPriceValue = unitPriceProperty.GetValue(e.Record);
        var quantityValue = quantityProperty.GetValue(e.Record);

        if (unitPriceValue != null && quantityValue != null &&
            decimal.TryParse(unitPriceValue.ToString(), out decimal unitPrice) &&
            int.TryParse(quantityValue.ToString(), out int quantity))
        {
            e.Value = (unitPrice * quantity).ToString("C");
        }
    }
}
```

## Gotchas

- `MappingName` is required on `DataGridUnboundColumn`, but it need not exist in the data object.
- Expressions are case-sensitive unless `CaseSensitive` is `false`.
- Logical AND/OR/NOT use `(char)135`/`(char)136`/`(char)137`, not text keywords.
- `CellTemplate` is not supported on `DataGridUnboundColumn`.
- Without `Expression` or a `QueryUnboundColumnValue` handler, the column shows no values.
