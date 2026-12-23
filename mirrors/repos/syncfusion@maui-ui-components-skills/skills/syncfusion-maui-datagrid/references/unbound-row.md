# Unbound Rows

## Table of Contents
- [Add Unbound Rows](#add-unbound-rows)
- [Positioning](#positioning)
- [Populate Data](#populate-data)
- [Refresh at Runtime](#refresh-at-runtime)
- [Editing Unbound Rows](#editing-unbound-rows)
- [Change Row Height](#change-row-height)
- [Get Unbound Row](#get-unbound-row)
- [Gotchas](#gotchas)

## Add Unbound Rows

Unbound rows are extra rows at the top or bottom of the grid that are not bound to the data source. Add any number through the `SfDataGrid.UnboundRows` collection. Unbound rows can also be exported to PDF and Excel.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid" ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.UnboundRows>
        <syncfusion:DataGridUnboundRow Position="Top"/>
    </syncfusion:SfDataGrid.UnboundRows>
</syncfusion:SfDataGrid>
```

```csharp
var unboundRow = new DataGridUnboundRow()
{
    Position = DataGridUnboundRowPosition.Top,
};
dataGrid.UnboundRows.Add(unboundRow);
```

## Positioning

Set `DataGridUnboundRow.Position`:

| Position | Behavior |
|---|---|
| `FixedTop` | Right below the header row. Not selectable, not editable, frozen when scrolling. |
| `Top` | Right above the record rows. Selectable, editable, scrollable. |
| `Bottom` | Right below the record rows. Selectable, editable, scrollable. |
| `FixedBottom` | Bottom of the grid. Not selectable, not editable, frozen when scrolling. |

## Populate Data

Handle `SfDataGrid.QueryUnboundRow`. It fires for each cell of the unbound rows whenever the row is refreshed or comes into view. `DataGridUnboundRowEventArgs` provides:

- `Value` - get or set the cell value.
- `UnboundAction` (`DataGridUnboundActions`) - `QueryData`: set the value to display; `CommitData`: read the edited value.
- `RowColumnIndex`, `Column`, `CellType`, `GridUnboundRow`, `Handled`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       SelectedIndex="2"
                       QueryUnboundRow="Datagrid_QueryUnboundRow"
                       SelectionChanged="Datagrid_SelectionChanged">
    <syncfusion:SfDataGrid.UnboundRows>
        <syncfusion:DataGridUnboundRow Position="Top"/>
    </syncfusion:SfDataGrid.UnboundRows>
</syncfusion:SfDataGrid>
```

Example that mirrors the selected record:

```csharp
private void Datagrid_SelectionChanged(object? sender, DataGridSelectionChangedEventArgs e)
{
    dataGrid!.InvalidateUnboundRow(dataGrid!.UnboundRows[0]);
}

private void Datagrid_QueryUnboundRow(object? sender, DataGridUnboundRowEventArgs e)
{
    if (dataGrid.CurrentRow is not OrderInfo currentOrder)
        return;

    if (e.RowColumnIndex.ColumnIndex == 0)
        e.Value = currentOrder.OrderID;
    else if (e.RowColumnIndex.ColumnIndex == 1)
        e.Value = currentOrder.Customer;
    else if (e.RowColumnIndex.ColumnIndex == 2)
        e.Value = currentOrder.City;
    else if (e.RowColumnIndex.ColumnIndex == 3)
        e.Value = currentOrder.Country;
    e.Handled = true;
}
```

## Refresh at Runtime

Add or remove unbound rows dynamically via `SfDataGrid.UnboundRows`; changes show immediately.

```csharp
dataGrid.UnboundRows.Add(new DataGridUnboundRow() { Position = DataGridUnboundRowPosition.Top });
dataGrid.UnboundRows.RemoveAt(0);
```

Call `SfDataGrid.InvalidateUnboundRow` to re-trigger `QueryUnboundRow` for an unbound row without recreating it:

```csharp
private void Datagrid_SelectionChanged(object? sender, DataGridSelectionChangedEventArgs e)
{
    dataGrid.InvalidateUnboundRow(dataGrid.UnboundRows[0]);
}
```

## Editing Unbound Rows

Cancel editing of unbound row cells in `CurrentCellBeginEdit` using `GetUnboundRowAtRowIndex`:

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowEditing="True"
                       SelectionMode="Single"
                       CurrentCellBeginEdit="DataGrid_CurrentCellBeginEdit">
    <syncfusion:SfDataGrid.UnboundRows>
        <syncfusion:DataGridUnboundRow Position="Top"/>
    </syncfusion:SfDataGrid.UnboundRows>
</syncfusion:SfDataGrid>
```

```csharp
private void DataGrid_CurrentCellBeginEdit(object sender, DataGridCurrentCellBeginEditEventArgs e)
{
    var unboundRow = dataGrid.GetUnboundRowAtRowIndex(e.RowColumnIndex.RowIndex);

    if (unboundRow == null)
        return;
    e.Cancel = true;
}
```

Save an edited value to an external source: read `DataGridUnboundRowEventArgs.Value` in `QueryUnboundRow` when `UnboundAction` is `CommitData`.

```csharp
private void Datagrid_QueryUnboundRow(object? sender, DataGridUnboundRowEventArgs e)
{
    if (e.UnboundAction == DataGridUnboundActions.CommitData)
    {
        var editedValue = e.Value;
    }
}
```

## Change Row Height

Use `SfDataGrid.QueryRowHeight` with `IsUnboundRow`:

```csharp
dataGrid.QueryRowHeight += DataGrid_QueryRowHeight;

private void DataGrid_QueryRowHeight(object? sender, DataGridQueryRowHeightEventArgs e)
{
    if (dataGrid.IsUnboundRow(e.RowIndex))
    {
        e.Height = 60;
        e.Handled = true;
    }
}
```

## Get Unbound Row

`GetUnboundRowAtRowIndex` returns the `DataGridUnboundRow` at a row index, or `null` if none exists there.

```csharp
var unboundRow = dataGrid.GetUnboundRowAtRowIndex(1);
if (unboundRow != null)
{
    // Unbound row found
}
```

## Gotchas

- `FixedTop` and `FixedBottom` unbound rows are not selectable or editable.
- `QueryUnboundRow` fires per cell; set `e.Handled = true` after assigning `e.Value`.
- Call `InvalidateUnboundRow` to refresh values after the underlying state changes (e.g. selection).
