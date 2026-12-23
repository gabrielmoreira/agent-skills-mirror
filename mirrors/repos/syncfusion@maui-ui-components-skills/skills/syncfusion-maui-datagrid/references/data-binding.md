# Data Binding: View, Live Updates, SetCellValue

Basic `ItemsSource` binding, dynamic (`ExpandoObject`) data and complex properties (`UseBindingValue`) are covered in [getting-started.md](getting-started.md). This file covers collection behavior, the data view, and runtime updates.

## Table of Contents
- [Collection and Model Notifications](#collection-and-model-notifications)
- [DataTable Binding](#datatable-binding)
- [Dynamic Objects](#dynamic-objects)
- [Complex Properties](#complex-properties)
- [View and LiveDataUpdateMode](#view-and-livedataupdatemode)
- [View Events](#view-events)
- [Retain Scroll Position](#retain-scroll-position)
- [SetCellValue](#setcellvalue)
- [Gotchas](#gotchas)

## Collection and Model Notifications

- `ItemsSource` accepts `List`, `IEnumerable`, etc. Sorting and filtering work with any `IEnumerable`.
- Collections implementing `INotifyCollectionChanged` (e.g. `ObservableCollection`) refresh the grid on add/remove/clear; `List` does not.
- Models implementing `INotifyPropertyChanged` update the view when properties change at runtime.

## DataTable Binding

```csharp
DataTable table = GetDataTable();
dataGrid.ItemsSource = table;
```

The grid refreshes when rows are added, removed or cleared. Limitations:
- Custom sorting is not supported.
- `View.Filter` is not supported; use application-level filtering.
- `View.LiveDataUpdateMode` is not supported; refresh manually.

## Dynamic Objects

Bind `ObservableCollection<dynamic>` of `ExpandoObject`. Map columns with brackets:

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding EmployeeDetails}" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridNumericColumn MappingName="[EmployeeID]" HeaderText="Employee ID" />
        <syncfusion:DataGridTextColumn MappingName="[EmployeeName]" HeaderText="Employee Name" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

With auto-generated columns, wrap the mapping name in `AutoGeneratingColumn`:

```csharp
private void datagrid_AutoGeneratingColumn(object sender, DataGridAutoGeneratingColumnEventArgs e)
{
    e.Column.MappingName = "[" + e.Column.MappingName + "]";
}
```

`LiveDataUpdateMode` with `AllowDataShaping` and `AllowSummaryUpdate` is not supported for dynamic objects.

## Complex Properties

Use dot notation in `MappingName` (`Customer.CustomerID`). For indexers/dictionaries set `UseBindingValue="True"` on the column. `LiveDataUpdateMode` `AllowDataShaping`/`AllowSummaryUpdate` is not supported with complex properties.

## View and LiveDataUpdateMode

Binding `ItemsSource` creates a view implementing `ICollectionViewAdv`: it maintains the collection, applies filters/sorts, handles insert/delete/modify, and supports grouping and summaries. The implementation depends on the `ItemsSource` type.

`SfDataGrid.View.LiveDataUpdateMode`:

| Value | Behavior |
|---|---|
| `Default` | Data operations are not updated on data changes |
| `AllowSummaryUpdate` | Summaries update on data changes |
| `AllowDataShaping` | Sorting and filtering update on data changes |

```csharp
dataGrid.Loaded += SfDataGrid_Loaded;

private void SfDataGrid_Loaded(object sender, EventArgs e)
{
    dataGrid.View.LiveDataUpdateMode = LiveDataUpdateMode.AllowDataShaping;
}
```

## View Events

`RecordPropertyChanged` - a model property changed (requires `INotifyPropertyChanged`); `sender` is the model, `args.PropertyName` the property.

`SourceCollectionChanged` - the collection was modified; `NotifyCollectionChangedEventArgs` has `Action` (Add, Remove, Move, Replace, Reset), `NewItems`, `OldItems`, `NewStartingIndex`, `OldStartingIndex`.

```csharp
dataGrid.View.RecordPropertyChanged += (sender, args) =>
{
    Debug.WriteLine($"Property changed: {args.PropertyName}");
};

dataGrid.View.SourceCollectionChanged += (sender, args) =>
{
    if (args.Action == NotifyCollectionChangedAction.Add)
        Debug.WriteLine($"{args.NewItems.Count} items added at index {args.NewStartingIndex}");
};
```

## Retain Scroll Position

`CanMaintainScrollPosition = true` loads a new `ItemsSource` with the previous scroll offset.

```csharp
dataGrid.CanMaintainScrollPosition = true;
```

## SetCellValue

Update a cell value at runtime. To refresh sorting/grouping/filtering after the change, set `View.LiveDataUpdateMode = AllowDataShaping`. The row and column must exist in the grid; caption rows, summary rows, unbound rows and unbound columns cannot be updated.

```csharp
// By column object
dataGrid.SetCellValue(1, dataGrid.Columns[0], "11111");

// By property (field) name
dataGrid.SetCellValue(1, "OrderID", "11111");
```

Overloads: `SetCellValue(int rowIndex, DataGridColumn column, object value)` and `SetCellValue(int rowIndex, string fieldName, object value)`.

## Gotchas

- Access `dataGrid.View` only after it exists (after `ItemsSource` is set and the grid loaded, or in `ViewCreated`).
- `View.Filter` does not work with `DataTable`.
