# Merged Cells

Merge adjacent cells with the `QueryCoveredRange` event. Merged cells export to Excel and PDF.

## Table of Contents
- [How It Works](#how-it-works)
- [Merge Cells](#merge-cells)
- [Merge by Content](#merge-by-content)
- [Master-Details](#master-details)
- [Runtime Refresh](#runtime-refresh)
- [Limitations](#limitations)
- [Gotchas](#gotchas)

## How It Works

- `QueryCoveredRange` fires as each visible cell is arranged; ranges are stored in `SfDataGrid.CoveredCells`. It does not fire for non-visible cells or cells already in `CoveredCells`. While scrolling, ranges are added for newly visible rows/columns and removed for ones scrolled out.
- `DataGridQueryCoveredRangeEventArgs.Range` receives a `CoveredCellInfo`; set `e.Handled = true`.
- When `SelectionMode` is not `None`, set `SelectionUnit="Cell"` and `NavigationMode="Cell"` to avoid conflicts with merged rendering.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding OrderInfoCollection}"
                       GridLinesVisibility="Both"
                       HeaderGridLinesVisibility="Both"
                       QueryCoveredRange="dataGrid_QueryCoveredRange" />
```

```csharp
this.dataGrid.QueryCoveredRange += dataGrid_QueryCoveredRange;
```

## Merge Cells

`new CoveredCellInfo(left, right, top, bottom)` - left/right are column indexes, top/bottom are row indexes.

```csharp
private void dataGrid_QueryCoveredRange(object sender, DataGridQueryCoveredRangeEventArgs e)
{
    // Horizontal: columns 1-3 in row 1
    if (e.RowColumnIndex.RowIndex == 1 && e.RowColumnIndex.ColumnIndex >= 1 && e.RowColumnIndex.ColumnIndex <= 3)
    {
        e.Range = new CoveredCellInfo(1, 3, 1, 1);
        e.Handled = true;
    }

    // Vertical: rows 1-5 in column 1
    // e.Range = new CoveredCellInfo(1, 1, 1, 5);

    // Rows and columns: columns 1-2 and rows 1-5 (trigger on the first cell)
    // if (ColumnIndex == 1 && RowIndex == 1) e.Range = new CoveredCellInfo(1, 2, 1, 5);
}
```

## Merge by Content

Merge adjacent cells with identical values horizontally, otherwise vertically. Uses `CoveredCells.IsInRange` to avoid recalculating existing ranges, `ResolveToScrollColumnIndex` to convert column collection index to visible index, and `GetRecordAtRowIndex`.

```csharp
public MainPage()
{
    InitializeComponent();
    dataGrid.QueryCoveredRange += DataGrid_QueryCoveredRange;
    dataGrid.ItemsSourceChanged += DataGrid_ItemsSourceChanged;
}

private void DataGrid_ItemsSourceChanged(object sender, DataGridItemsSourceChangedEventArgs e)
{
    dataGrid.CoveredCells.Clear();   // remove covered cells when the source changes
}

private void DataGrid_QueryCoveredRange(object sender, DataGridQueryCoveredRangeEventArgs e)
{
    var range = GetRange(e.Column, e.RowColumnIndex.RowIndex, e.RowColumnIndex.ColumnIndex, e.Record);
    if (range == null) return;

    if (!dataGrid.CoveredCells.IsInRange(range))
    {
        e.Range = range;
        e.Handled = true;
    }
}

private CoveredCellInfo GetRange(DataGridColumn column, int rowIndex, int columnIndex, object rowData)
{
    if (rowData == null || column == null) return null;
    var propertyInfo = rowData.GetType().GetProperty(column.MappingName);
    if (propertyInfo == null) return null;
    object data = propertyInfo.GetValue(rowData);

    int left = columnIndex, right = columnIndex;
    int colPos = dataGrid.Columns.IndexOf(column);

    for (int i = colPos + 1; i < dataGrid.Columns.Count; i++)          // right
    {
        var p = rowData.GetType().GetProperty(dataGrid.Columns[i].MappingName);
        if (p == null) break;
        var v = p.GetValue(rowData);
        if (v == null || !v.Equals(data)) break;
        right = dataGrid.ResolveToScrollColumnIndex(i);
    }
    for (int i = colPos - 1; i >= 0; i--)                              // left
    {
        var p = rowData.GetType().GetProperty(dataGrid.Columns[i].MappingName);
        if (p == null) break;
        var v = p.GetValue(rowData);
        if (v == null || !v.Equals(data)) break;
        left = dataGrid.ResolveToScrollColumnIndex(i);
    }
    if (left != columnIndex || right != columnIndex)
        return new CoveredCellInfo(left, right, rowIndex, rowIndex);

    int top = rowIndex, bottom = rowIndex;
    var recordsCount = dataGrid.View?.Records?.Count ?? 0;

    for (int i = rowIndex - 1; i >= 1; i--)                            // row 0 is the header
    {
        var prev = dataGrid.GetRecordAtRowIndex(i);
        if (prev == null) break;
        var p = prev.GetType().GetProperty(column.MappingName);
        if (p == null) break;
        var v = p.GetValue(prev);
        if (v == null || !v.Equals(data)) break;
        top = i;
    }
    for (int i = rowIndex + 1; i < recordsCount; i++)
    {
        var next = dataGrid.GetRecordAtRowIndex(i);
        if (next == null) break;
        var p = next.GetType().GetProperty(column.MappingName);
        if (p == null) break;
        var v = p.GetValue(next);
        if (v == null || !v.Equals(data)) break;
        bottom = i;
    }
    if (top != rowIndex || bottom != rowIndex)
        return new CoveredCellInfo(columnIndex, columnIndex, top, bottom);

    return null;
}
```

## Master-Details

Each `DetailsViewDataGrid` keeps its own covered cells. Handle `QueryCoveredRange` on the nested grid (it needs an `x:Name` to reference the handler).

```xaml
<syncfusion:DataGridViewDefinition RelationalColumn="Orders">
    <syncfusion:DataGridViewDefinition.DataGrid>
        <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid"
                               GridLinesVisibility="Both"
                               HeaderGridLinesVisibility="Both"
                               QueryCoveredRange="FirstLevelNestedGrid_QueryCoveredRange" />
    </syncfusion:DataGridViewDefinition.DataGrid>
</syncfusion:DataGridViewDefinition>
```

```csharp
private void FirstLevelNestedGrid_QueryCoveredRange(object sender, DataGridQueryCoveredRangeEventArgs e)
{
    if (e.RowColumnIndex.ColumnIndex == 3)
    {
        e.Range = new CoveredCellInfo(3, 3, 2, 3);   // column 3, rows 2-3
        e.Handled = true;
    }
}
```

A parent row with an expanded details view cannot be merged vertically with adjacent rows. Check with `CanMergeNextRows`:

```csharp
private void dataGrid_QueryCoveredRange(object sender, DataGridQueryCoveredRangeEventArgs e)
{
    if (!dataGrid.CanMergeNextRows(e.Record))
        return;   // skip merging this row
}
```

## Runtime Refresh

After changing ranges in code, call `GetVisualContainer().InvalidateMeasure()` to redraw.

```csharp
dataGrid.AddRange(new CoveredCellInfo(2, 3, 3, 3));
dataGrid.GetVisualContainer().InvalidateMeasure();

dataGrid.RemoveRange(new CoveredCellInfo(2, 3, 3, 3));
dataGrid.GetVisualContainer().InvalidateMeasure();
```

Re-trigger `QueryCoveredRange` for a cell by removing its range (`CoveredCells.GetCoveredCellInfo(row, column)`) and invalidating, e.g. after an edit in `CurrentCellEndEdit`:

```csharp
private void dataGrid_CurrentCellEndEdit(object sender, DataGridCurrentCellEndEditEventArgs e)
{
    var range = dataGrid.CoveredCells.GetCoveredCellInfo(e.RowColumnIndex.RowIndex, e.RowColumnIndex.ColumnIndex);
    if (range != null)
    {
        dataGrid.RemoveRange(range);
        dataGrid.GetVisualContainer().InvalidateMeasure();
    }
}
```

## Limitations

1. With `SelectionMode` not `None`, `SelectionUnit` and `NavigationMode` must be `Cell` (row-level selection is unsupported with merging).
2. Cells in heterogeneous rows cannot be merged.
3. Frozen rows and columns do not support merging.
4. Swiping is disabled when merged cells are applied.
5. Parent rows with expanded details views cannot be vertically merged.

## Gotchas

- `SelectionUnit`/`NavigationMode` need not be `Cell` when `SelectionMode` is `None`.
- The older example `new CoveredCellInfo(1, 1, 1, 5)` merges rows 1-5 of column 1 (left, right, top, bottom).
