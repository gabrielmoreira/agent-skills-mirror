# Tables in the .NET MAUI Document Editor

This reference covers inserting a table, selecting table regions, adding and deleting rows and columns, merging cells, auto-fitting, and aligning cell content.

## Table of Contents

- [Insert a table](#insert-a-table)
- [Select a table region](#select-a-table-region)
- [Insert table rows and columns](#insert-table-rows-and-columns)
- [Insert a table row](#insert-a-table-row)
- [Insert a table column](#insert-a-table-column)
- [Delete a table, row, or column](#delete-a-table-row-or-column)
- [Merge cells](#merge-cells)
- [Auto-fit a table](#auto-fit-a-table)
- [Vertical alignment of table cells](#vertical-alignment-of-table-cells)
- [Troubleshooting](#troubleshooting)

The table methods run asynchronously. Call them after `EditorReady` is raised. Methods that change an existing table need the cursor inside a table. These are the select, insert row or column, delete, merge, align, and auto-fit methods.

## Write text into a cell

`InsertTableAsync` creates empty cells. The package has no method that writes a value into a given cell by row and column. To fill a cell, select it and insert text at the selection.

1. Move the cursor into the cell. The package provides `SelectTableCellCommand`, which selects the cell that contains the cursor.
2. Insert the text with `InsertTextAsync`. The insert replaces the selection.

This example fills the cell that holds the cursor. Place the cursor in the cell first, for example by tapping it in the editor:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnFillCellClicked(object? sender, EventArgs e)
{
    // Selects the cell that contains the cursor, then replaces its content.
    await documentEditor.SelectTableRegionAsync(TableSelectionRegion.Cell);
    await documentEditor.InsertTextAsync("North");
}
```

The package XML docs do not document a way to move the cursor from one cell to the next in code. A loop that fills a whole table would put every value in one cell. Fill several cells only after you confirm a cell-navigation method with the Syncfusion team or in the editor's API. Test this on a document before you rely on it.

Source note: the Syncfusion docs in this skill do not cover writing cell text. `SelectTableCellCommand` and `SelectTableRegionAsync` are documented in the package XML docs.

## Insert a table

Call `InsertTableAsync` with a row count and a column count. The table is inserted at the cursor.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Table" Grid.Row="1" Clicked="OnInsertTableClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTableClicked(object? sender, EventArgs e)
{
    // Inserts a table with 3 rows and 4 columns at the cursor.
    await documentEditor.InsertTableAsync(3, 4);
}
```

## Select a table region

Call `SelectTableRegionAsync` to select the part of the table that contains the cursor. The `TableSelectionRegion` values are:

- `Cell`: the cell that contains the cursor.
- `Row`: the row that contains the cursor.
- `Column`: the column that contains the cursor.
- `Table`: the whole table.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Select Table Row" Grid.Row="1" Clicked="OnSelectTableRowClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnSelectTableRowClicked(object? sender, EventArgs e)
{
    await documentEditor.SelectTableRegionAsync(TableSelectionRegion.Row);
}
```

## Insert table rows and columns

Call `InsertTableRowOrColumnAsync` with a `TableInsertionPosition` to add a row or column next to the current cell. The values are:

- `RowAbove`: inserts a row above the current row.
- `RowBelow`: inserts a row below the current row.
- `ColumnLeft`: inserts a column to the left of the current column.
- `ColumnRight`: inserts a column to the right of the current column.

## Insert a table row

Use `TableInsertionPosition.RowBelow` to insert a row below the selected row.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Table Row" Grid.Row="1" Clicked="OnInsertTableRowClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTableRowClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertTableRowOrColumnAsync(TableInsertionPosition.RowBelow);
}
```

## Insert a table column

Use `TableInsertionPosition.ColumnRight` to insert a column to the right of the selected column.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Table Column" Grid.Row="1" Clicked="OnInsertTableColumnClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTableColumnClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertTableRowOrColumnAsync(TableInsertionPosition.ColumnRight);
}
```

## Delete a table, row, or column

Call `DeleteTablePartAsync` with a `TablePart` value. It deletes the current row, the current column, or the whole table. The values are `Row`, `Column`, and `Table`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Delete Table Column" Grid.Row="1" Clicked="OnDeleteTableColumnClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnDeleteTableColumnClicked(object? sender, EventArgs e)
{
    await documentEditor.DeleteTablePartAsync(TablePart.Column);
}
```

## Merge cells

Call `CanMergeTableCellsAsync` to check whether the selected cells can be merged. It returns `true` when they can. Then call `MergeTableCellsAsync` to merge them.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Merge Table Cells" Grid.Row="1" Clicked="OnMergeTableCellsClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnMergeTableCellsClicked(object? sender, EventArgs e)
{
    if (await documentEditor.CanMergeTableCellsAsync())
    {
        await documentEditor.MergeTableCellsAsync();
    }
}
```

## Auto-fit a table

Call `AutoFitTableAsync` with a `TableAutoFitType` value to change how the current table is sized:

- `FitToContents`: sizes the table to its contents.
- `FitToWindow`: fits the table to the page width.
- `FixedColumnWidth`: uses fixed column widths.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="AutoFit Table" Grid.Row="1" Clicked="OnAutoFitTableClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnAutoFitTableClicked(object? sender, EventArgs e)
{
    await documentEditor.AutoFitTableAsync(TableAutoFitType.FitToWindow);
}
```

## Vertical alignment of table cells

Call `SetTableCellVerticalAlignmentAsync` with a `TableCellVerticalAlignment` value to align the content of the selected cells: `Top`, `Middle`, or `Bottom`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Set Cell Vertical Alignment" Grid.Row="1" Clicked="OnSetCellVerticalAlignmentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnSetCellVerticalAlignmentClicked(object? sender, EventArgs e)
{
    await documentEditor.SetTableCellVerticalAlignmentAsync(TableCellVerticalAlignment.Middle);
}
```

## Troubleshooting

**Problem: a table method does nothing.**
Cause: the cursor is not inside a table. Select, insert row or column, delete, merge, align, and auto-fit need a table at the cursor.
Fix: select a cell first with `SelectTableRegionAsync`, or move the cursor into the table, then call the method.

**Problem: a table method does nothing right after the document opens.**
Cause: the editor is not ready.
Fix: call table methods after `EditorReady` is raised.

**Problem: `MergeTableCellsAsync` does nothing.**
Cause: the selected cells cannot be merged.
Fix: call `CanMergeTableCellsAsync` first and merge only when it returns `true`.

**Problem: the table is wider than the page.**
Cause: the table uses fixed column widths.
Fix: call `AutoFitTableAsync` with `TableAutoFitType.FitToWindow`.
