# Clipboard Operations

`SfDataGrid` supports cut, copy and paste within the control and between other applications such as Notepad and Excel. Copy and paste are enabled by default: press `Ctrl+C` to copy selected records/cells and `Ctrl+V` to paste clipboard content.

## Table of Contents
- [Requirements](#requirements)
- [Copy](#copy)
- [Paste](#paste)
- [Cut](#cut)
- [Events](#events)
- [Programmatic Operations](#programmatic-operations)
- [Customize with DataGridCopyPasteController](#customize-with-datagridcopypastecontroller)
- [Gotchas](#gotchas)

## Requirements

- Edited properties must be nullable and implement `INotifyPropertyChanged` so the UI updates.
- Clipboard operations are not supported for summary rows, the add-new row and unbound rows.

## Copy

Copy is controlled by `CopyOption` (`DataGridCopyOption`, flags):

- `None` - Disables copy.
- `CopyData` - Enables copy.
- `IncludeHeaders` - Copies the column header with the data.
- `IncludeFormat` - Copies the display text with format instead of the actual value.
- `IncludeHiddenColumn` - Copies hidden columns too.

Combine `IncludeHeaders`, `IncludeFormat` and `IncludeHiddenColumn` with `CopyData`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       SelectionUnit="Row"
                       SelectionMode="Multiple"
                       AllowEditing="True"
                       CopyOption="CopyData,IncludeHeaders"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.CopyOption = DataGridCopyOption.CopyData | DataGridCopyOption.IncludeHeaders;
```

> **Note:** `IncludeHiddenColumn` is not supported when `SelectionUnit` is `Cell`.

## Paste

Paste is controlled by `PasteOption` (`DataGridPasteOption`, flags):

- `None` - Disables paste.
- `PasteData` - Enables paste. An incompatible value (for example text into an integer field, or an invalid date) is skipped for that record/cell.
- `ExcludeFirstLine` - Use when pasting data copied with `IncludeHeaders`.
- `IncludeHiddenColumn` - Pastes values into hidden columns too.

Combine `ExcludeFirstLine` and `IncludeHiddenColumn` with `PasteData`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       SelectionUnit="Row"
                       SelectionMode="Multiple"
                       PasteOption="PasteData"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.PasteOption = DataGridPasteOption.PasteData;
```

> **Note:** Set `AllowEditing` to `true` to paste within the grid.

## Cut

Cut uses `CopyOption` and works only when `AllowEditing` is `true`:

- `None` - Disables cut.
- `CutData` - Enables cut.
- `IncludeHeaders`, `IncludeFormat`, `IncludeHiddenColumn` - As for copy; combine with `CutData`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       SelectionUnit="Row"
                       SelectionMode="Multiple"
                       AllowEditing="True"
                       CopyOption="CutData,IncludeHeaders"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.CopyOption = DataGridCopyOption.CutData | DataGridCopyOption.IncludeHeaders;
```

> **Note:** `IncludeHiddenColumn` is not supported when `SelectionUnit` is `Cell`. Cut does not work for unbound columns, but their data can still be copied.

## Events

### CopyContent and PasteContent

Raised when copying/cutting or pasting. `DataGridCopyPasteEventArgs` lets you cancel the operation with `Handled = true`.

```csharp
this.dataGrid.CopyContent += dataGrid_CopyContent;
this.dataGrid.PasteContent += dataGrid_PasteContent;

void dataGrid_CopyContent(object? sender, DataGridCopyPasteEventArgs e)
{
    if (sender is SfDataGrid grid && grid.SelectedRow is OrderInfo row && row.OrderID == 10004)
        e.Handled = true;
}

void dataGrid_PasteContent(object? sender, DataGridCopyPasteEventArgs e)
{
    if (sender is SfDataGrid grid && grid.SelectedRow is OrderInfo row && row.OrderID == 10010)
        e.Handled = true;
}
```

### CopyCellContent and PasteCellContent

Raised per cell when copying/cutting or pasting. `DataGridCopyPasteCellEventArgs` members:

- `ClipboardValue` - Cell value (copy) or clipboard value (paste). Set it to change the copied/pasted text.
- `Column` - The `DataGridColumn` of the cell.
- `RowData` - The row data of the cell.
- `Handled` - Set `true` to skip the cell.

```csharp
this.dataGrid.CopyCellContent += dataGrid_CopyCellContent;
this.dataGrid.PasteCellContent += dataGrid_PasteCellContent;

// Copy 100 instead of the OrderID 10003
void dataGrid_CopyCellContent(object? sender, DataGridCopyPasteCellEventArgs e)
{
    if (e.Column?.MappingName == "OrderID" && e.RowData is OrderInfo row && row.OrderID == 10003)
        e.ClipboardValue = 100;

    // Skip copying a column
    if (e.Column?.MappingName == "Country")
        e.Handled = true;
}

// Paste "Test" instead of the clipboard value for customer "Erik"
void dataGrid_PasteCellContent(object? sender, DataGridCopyPasteCellEventArgs e)
{
    if (e.Column?.MappingName == "Customer" && e.RowData is OrderInfo row && row.Customer == "Erik")
        e.ClipboardValue = "Test";

    // Skip pasting into a column
    if (e.Column?.MappingName == "OrderID")
        e.Handled = true;
}
```

## Programmatic Operations

Use `SfDataGrid.CopyPasteController` (`DataGridCopyPasteController`) instead of keyboard shortcuts.

```csharp
// Copy / cut / paste the current selection
this.dataGrid.CopyPasteController.Copy();
this.dataGrid.CopyPasteController.Cut();
this.dataGrid.CopyPasteController.Paste();

// Copy rows without selecting them (start and end row index)
this.dataGrid.CopyPasteController.CopyRowsToClipboard(2, 4);

// Cut the whole record set
this.dataGrid.SelectAll();
this.dataGrid.CopyPasteController.Cut();
```

Copy or paste a specific record by moving the current cell first:

```csharp
RowColumnIndex rowColumnIndex = new RowColumnIndex();
rowColumnIndex.RowIndex = 2;
rowColumnIndex.ColumnIndex = 2;
this.dataGrid.MoveCurrentCellTo(rowColumnIndex);
this.dataGrid.CopyPasteController.Copy();   // or .Paste()
```

Copy multiple cells by selecting a range first:

```csharp
this.dataGrid.SelectCells(this.dataGrid.GetRowGenerator().Items[2].RowData, this.dataGrid.Columns[1],
                          this.dataGrid.GetRowGenerator().Items[5].RowData, this.dataGrid.Columns[3]);
this.dataGrid.CopyPasteController.Copy();
```

## Customize with DataGridCopyPasteController

`SfDataGrid` processes clipboard operations in `DataGridCopyPasteController`. Derive from it, override methods and assign it to `SfDataGrid.CopyPasteController`.

Patterns:
- **Paste a cell into many cells** - override `OnPasteToCell`.
- **Paste a record into many rows** - override `OnPasteToRow`.
- **Select pasted records** - override `OnPasteToRows` and `OnPasteToRow`.
- **Create new records while pasting** - override `OnPasteToRows`.

```csharp
public class CustomCopyPaste : DataGridCopyPasteController
{
    public CustomCopyPaste(SfDataGrid sfGrid) : base(sfGrid) { }
}

public MainPage()
{
    InitializeComponent();
    this.dataGrid.CopyPasteController = new CustomCopyPaste(this.dataGrid);
}
```

### Paste a cell into many cells

By default, one cell can be copied into another when cell selection is enabled. This pastes one copied cell into all selected cells:

```csharp
using System.Text.RegularExpressions;

public class CustomCopyPaste : DataGridCopyPasteController
{
    public CustomCopyPaste(SfDataGrid dataGrid) : base(dataGrid) { }

    protected override async void OnPasteToCell(object record, DataGridColumn column, object value)
    {
        var text = await Clipboard.GetTextAsync();
        string[] clipBoardText = Regex.Split(text, @"\r\n");
        clipBoardText = Regex.Split(clipBoardText[0], @"\t");

        // Multiple cells on the clipboard: use the base implementation
        if (clipBoardText.Length > 1)
        {
            base.OnPasteToCell(record, column, value);
            return;
        }

        var selectedCells = this.dataGrid.GetSelectedCells();
        for (int i = 0; i < selectedCells.Count; i++)
        {
            record = selectedCells[i].RowData;
            column = selectedCells[i].Column;
            if (record != null && column != null)
                base.OnPasteToCell(record, column, value);
        }
    }
}
```

### Paste a record into many rows

By default, one row can be copied into another when row selection is enabled. This pastes one copied row into all selected rows:

```csharp
public class CustomCopyPaste : DataGridCopyPasteController
{
    public CustomCopyPaste(SfDataGrid dataGrid) : base(dataGrid) { }

    protected override async void OnPasteToRow(object clipBoardContent, object selectedRecords)
    {
        var text = await Clipboard.GetTextAsync();
        string[] clipBoardText = Regex.Split(text, @"\r\n");

        // Multiple rows on the clipboard: use the base implementation
        if (clipBoardText.Length > 1)
        {
            base.OnPasteToRow(clipBoardContent, selectedRecords);
            return;
        }

        var selectedRecord = this.dataGrid.SelectedRows;
        for (int i = 0; i < selectedRecord.Count; i++)
        {
            selectedRecords = selectedRecord[i];
            base.OnPasteToRow(clipBoardContent, selectedRecords);
        }
    }
}
```

### Select pasted records

By default the selection stays on the previously selected records after paste. Applies when `SelectionUnit` is `Row`:

```csharp
public class CustomCopyPaste : DataGridCopyPasteController
{
    public CustomCopyPaste(SfDataGrid dataGrid) : base(dataGrid) { }

    public List<object> selectedItem = new List<object>();

    protected override void OnPasteToRows(object clipBoardRows)
    {
        selectedItem.Clear();   // avoid duplicate tracking
        base.OnPasteToRows(clipBoardRows);
        (this.dataGrid.SelectionController as DataGridRowSelectionController)?
            .HandleGridOperation(new GridOperationHandlerArgs(GridOperation.Paste, selectedItem));
    }

    protected override void OnPasteToRow(object clipBoardContent, object selectedRecords)
    {
        selectedItem.Add(selectedRecords);
        base.OnPasteToRow(clipBoardContent, selectedRecords);
    }
}
```

### Create new records while pasting

By default, paste changes existing records. This adds pasted rows as new records:

```csharp
public class CustomCopyPaste : DataGridCopyPasteController
{
    public CustomCopyPaste(SfDataGrid dataGrid) : base(dataGrid) { }

    protected override void OnPasteToRows(object clipBoardRows)
    {
        var copiedRecords = clipBoardRows as string[];
        if (copiedRecords == null || copiedRecords.Length == 0)
            return;

        var viewModel = this.dataGrid.BindingContext as OrderInfoRepository;
        if (viewModel == null)
            return;

        for (int i = 0; i < copiedRecords.Length; i++)
        {
            OrderInfo newEntity = new OrderInfo();
            string[] values = Regex.Split(copiedRecords[i], @"\t");

            for (int j = 0; j < Math.Min(this.dataGrid.Columns.Count, values.Length); j++)
                this.OnPasteToCell(newEntity, this.dataGrid.Columns[j], values[j]);

            viewModel.OrderInfoCollection.Add(newEntity);
        }
    }
}
```

## Gotchas

- Cut and paste need `AllowEditing="True"`.
- `IncludeHiddenColumn` is ignored when `SelectionUnit` is `Cell`.
- Not supported: summary rows, add-new row, unbound-column cut.
- Pasting an incompatible value (wrong type or date format) silently skips that cell.
- Pasting data copied with `IncludeHeaders` needs `PasteOption="PasteData,ExcludeFirstLine"`.
- Use `Handled = true` on `CopyContent`/`PasteContent` (whole operation) or on `CopyCellContent`/`PasteCellContent` (single cell) to cancel.
