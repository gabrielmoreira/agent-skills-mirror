# Columns

Create, generate, access, and manage `SfDataGrid` columns. Column types, column properties, sizing, menus, and header operations live in sibling files (see [Related References](#related-references)).

## Table of Contents
- [Column Type Overview](#column-type-overview)
- [Automatic Column Generation](#automatic-column-generation)
- [Customize Auto-Generated Columns](#customize-auto-generated-columns)
- [Customize Columns with Data Annotations](#customize-columns-with-data-annotations)
- [Manual Column Definition](#manual-column-definition)
- [Column Manipulation](#column-manipulation)
- [Column Chooser](#column-chooser)
- [Gotchas](#gotchas)
- [Related References](#related-references)

## Column Type Overview

Every column type has a matching cell renderer. See [column-types.md](column-types.md) and [column-types-advanced.md](column-types-advanced.md) for usage.

| Column | Renderer | Key | Purpose |
|--------|----------|-----|---------|
| `DataGridTextColumn` | `DataGridTextBoxCellRenderer` | Text | String or numbers |
| `DataGridCheckBoxColumn` | `DataGridCheckBoxCellRenderer` | CheckBox | CheckBox per row |
| `DataGridImageColumn` | `DataGridImageCellRenderer` | Image | Image per row |
| `DataGridTemplateColumn` | `DataGridCellTemplateRenderer` | Template | Custom cell content |
| `DataGridNumericColumn` | `DataGridNumericCellRenderer` | Numeric | Numeric data |
| `DataGridDateColumn` | `DataGridDateCellRenderer` | DateTime | Date and time value |
| `DataGridComboBoxColumn` | `DataGridComboBoxRenderer` | ComboBox | ComboBox per cell |
| `DataGridPickerColumn` | `DataGridPickerCellRenderer` | Picker | Picker per cell |
| `DataGridPercentColumn` | `DataGridPercentCellRenderer` | Percentage | Display/edit percentages |
| `DataGridMultiColumnComboBoxColumn` | `DataGridMultiColumnComboBoxCellRenderer` | MultiColumnComboBox | `IEnumerable` data in `SfMultiColumnComboBox` |
| `DataGridCurrencyColumn` | `DataGridCurrencyCellRenderer` | Currency | Display/edit currency |
| `DataGridTimePickerColumn` | `DataGridTimePickerCellRenderer` | TimePicker | Time span value |
| `DataGridCheckBoxSelectorColumn` | `DataGridCheckBoxSelectorCellRenderer` | CheckBoxSelector | Row selection, not bound to data |
| `DataGridUnboundColumn` | `DataGridUnboundCellRenderer` | Unbound | Column not bound to data object |

`DataGridHyperlinkColumn` derives from `DataGridTextColumn` (see [column-types.md](column-types.md)).

## Automatic Column Generation

`SfDataGrid` creates columns from the property types of the `ItemsSource` items, controlled by `AutoGenerateColumnsMode` (default `Reset`).

| .NET Type | Column Type |
|-----------|-------------|
| `string`, `object` | `DataGridTextColumn` |
| `int`, `float`, `double`, `decimal` (and nullable) | `DataGridNumericColumn` |
| `DateTime` | `DataGridDateColumn` |
| `bool` | `DataGridCheckBoxColumn` |
| `ImageSource` | `DataGridImageColumn` |

All other types produce `DataGridTextColumn`.

### Auto-Generation Modes

| Mode | Behavior when `ItemsSource` changes |
|------|-------------------------------------|
| `None` | Keeps only columns in `SfDataGrid.Columns`. Sorting retained for explicit columns. |
| `Reset` | **Default.** Keeps explicit columns; creates new columns for all other properties. Sorting retained for explicit columns. |
| `ResetAll` | Clears previous columns and regenerates from the new source, ignoring explicit columns. All sorting cleared. |
| `RetainOld` | Creates columns for all fields if none are defined; if columns are defined explicitly, keeps them and creates no new ones. Sorting retained. |
| `SmartReset` | Keeps explicit columns and columns whose `MappingName` matches a property in the new source; creates columns for the other properties. Sorting retained for those columns. |

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       AutoGenerateColumnsMode="Reset" />
```

```csharp
dataGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.Reset;
```

### Auto-Generate Columns for Custom Types

By default, columns are generated for custom-type properties and for the parent property of complex properties. Use `AutoGenerateColumnsModeForCustomType` to choose:

- `Parent` - generate only the parent property column
- `Child` - generate only the inner/nested property columns
- `Both` - generate parent and nested property columns

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       AutoGenerateColumnsModeForCustomType="Both"
                       NavigationMode="Cell"
                       SelectionMode="Single" />
```

```csharp
dataGrid.AutoGenerateColumnsModeForCustomType = AutoGenerateColumnsModeForCustomType.Both;
```

## Customize Auto-Generated Columns

Handle `AutoGeneratingColumn` (raised per generated column). `DataGridAutoGeneratingColumnEventArgs` exposes:

- `Column` - the created column, which you can customize
- `Cancel` - cancels creation of the column
- `PropertyType` - type of the model property the column was created for

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       AutoGeneratingColumn="DataGrid_AutoGeneratingColumn" />
```

```csharp
dataGrid.AutoGeneratingColumn += DataGrid_AutoGeneratingColumn;

private void DataGrid_AutoGeneratingColumn(object sender, DataGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "Country")
    {
        e.Cancel = true;                 // skip this column
    }
    else if (e.Column.MappingName == "UnitPrice")
    {
        e.Column.Format = "C";
    }
    else if (e.Column.MappingName == "OrderDate")
    {
        e.Column.Format = "MMMM dd";
    }
    else if (e.Column.MappingName == "Quantity")
    {
        e.Column = new DataGridNumericColumn { MappingName = "Quantity" };   // replace column type
    }
}
```

## Customize Columns with Data Annotations

Auto-generated columns honor `System.ComponentModel.DataAnnotations` attributes.

> **Note:** Data annotations apply only when `AutoGenerateColumnsMode` is not `None`. Add `using System.ComponentModel.DataAnnotations;` to the model.

| Goal | Attribute |
|------|-----------|
| Exclude column | `[Display(AutoGenerateField = false)]` |
| Header text | `[Display(Name = "Name of the Customer")]` or `Display.ShortName` |
| Column order (ascending, lower first) | `[Display(Order = 0)]` |
| Read-only | `[ReadOnly(true)]` |
| Enable editing | `[Editable(true)]` |
| Format | `[DisplayFormat(DataFormatString = "yyyy")]` |
| Stacked header group | `[Display(GroupName = "Order Details")]` |

```csharp
public class OrderInfo
{
    [Display(AutoGenerateField = false, Description = "OrderID field is not generated in UI")]
    public int OrderID { get; set; }

    [Display(Name = "Name of the Customer", Order = 0)]
    public string Customer { get; set; }

    [ReadOnly(true)]
    public string City { get; set; }

    [Editable(true)]
    public string Country { get; set; }

    [DisplayFormat(DataFormatString = "yyyy"), Display(Name = "Order Date")]
    public DateTime OrderDate { get; set; }

    [DisplayFormat(DataFormatString = "Country is {0}")]   // {0} = property value
    public string Product { get; set; }
}
```

Group columns under a shared stacked header with `Display.GroupName`. Use `/` to nest groups (for example `"Order Details/Shipping"`):

```csharp
[Display(GroupName = "Order Details")]
public int OrderID { get; set; }

[Display(GroupName = "Order Details")]
public double Qty { get; set; }
```

See [column-stacked-headers.md](column-stacked-headers.md) for explicit stacked headers.

## Manual Column Definition

Add `DataGridColumn` objects to `SfDataGrid.Columns`. Set `AutoGenerateColumnsMode="None"` to show only these columns.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn HeaderText="Order ID" MappingName="OrderID" />
        <syncfusion:DataGridTextColumn HeaderText="Customer" MappingName="Customer" />
        <syncfusion:DataGridTextColumn HeaderText="Ship City" MappingName="City" />
        <syncfusion:DataGridTextColumn HeaderText="Ship Country" MappingName="Country" />
        <syncfusion:DataGridTextColumn HeaderText="Product" MappingName="Product" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
dataGrid.Columns.Add(new DataGridNumericColumn { HeaderText = "Order ID", MappingName = "OrderID" });
dataGrid.Columns.Add(new DataGridTextColumn { HeaderText = "Customer", MappingName = "Customer" });
dataGrid.Columns.Add(new DataGridTextColumn { HeaderText = "Ship City", MappingName = "City" });
```

## Column Manipulation

```csharp
// Add at runtime
dataGrid.Columns.Add(new DataGridTextColumn() { HeaderText = "Order ID", MappingName = "OrderID" });

// Access by index or MappingName
DataGridColumn column = dataGrid.Columns[1];
DataGridColumn byName = dataGrid.Columns["OrderID"];

// Remove
dataGrid.Columns.Remove(column);
dataGrid.Columns.RemoveAt(1);
dataGrid.Columns.Clear();
```

## Column Chooser

Let users show or hide columns at runtime with `ShowColumnChooser`. Set `ColumnChooserHeaderText` to display a header in the chooser (default `string.Empty`, so no header is shown; any non-empty string makes it visible).

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       ShowColumnChooser="True"
                       ColumnChooserHeaderText="Select Visible Columns" />
```

```csharp
dataGrid.ShowColumnChooser = true;
dataGrid.ColumnChooserHeaderText = "Select Visible Columns";
```

## Gotchas

- Set `AutoGenerateColumnsMode="None"` when you define columns manually and want only those columns.
- `MappingName` must match the data property; it also drives sorting and filtering.
- Data annotations are ignored when `AutoGenerateColumnsMode` is `None`.
- Use `ResetAll` only when you want explicit columns discarded and sorting cleared on `ItemsSource` change.
- For formatting auto-generated columns, handle `AutoGeneratingColumn`.

## Related References

- [column-types.md](column-types.md) - Text, Numeric, Date, CheckBox, Image, Template, Percent, Currency, TimePicker, CheckBoxSelector, Hyperlink, row header
- [column-types-advanced.md](column-types-advanced.md) - ComboBox, Picker, MultiColumnComboBox, `ItemsSourceSelector`
- [column-properties.md](column-properties.md) - `MappingName`, `DisplayBinding`, templates, alignment, width, `Visible`, format, culture, line break
- [column-sizing.md](column-sizing.md) - `ColumnWidthMode`, `DataGridColumnSizer`
- [column-menu.md](column-menu.md) - column header menu
- [column-operations.md](column-operations.md) - resizing, drag and drop, freeze panes
- [column-stacked-headers.md](column-stacked-headers.md) - multi-level headers
- [column-unbound.md](column-unbound.md) - unbound/calculated columns
- [editing.md](editing.md), [styling-customization.md](styling-customization.md)
