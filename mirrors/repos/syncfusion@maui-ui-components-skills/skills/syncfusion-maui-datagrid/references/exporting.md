# Exporting

## Table of Contents
- [Export to Excel](#export-to-excel)
- [Export to PDF](#export-to-pdf)
- [Clipboard Operations](#clipboard-operations)

## Export to Excel

Install `Syncfusion.Maui.DataGridExport`. Full coverage (SaveService setup, options, styles, events, DetailsView, merged cells, multi-row view) is in [export-to-excel.md](export-to-excel.md).

```csharp
using Syncfusion.Maui.DataGrid.Exporting;

DataGridExcelExportingController excelExport = new DataGridExcelExportingController();
DataGridExcelExportingOption option = new DataGridExcelExportingOption();
var excelEngine = excelExport.ExportToExcel(this.datagrid, option);
var workbook = excelEngine.Excel.Workbooks[0];
MemoryStream stream = new MemoryStream();
workbook.SaveAs(stream);
workbook.Close();
excelEngine.Dispose();
SaveService saveService = new();
saveService.SaveAndView("ExportFeature.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", stream);
```

## Export to PDF

Same package. Full coverage (styles, borders, header/footer, orientation, events, DetailsView) is in [export-to-pdf.md](export-to-pdf.md).

```csharp
using Syncfusion.Maui.DataGrid.Exporting;
using Syncfusion.Pdf;

MemoryStream stream = new MemoryStream();
DataGridPdfExportingController pdfExport = new DataGridPdfExportingController();
DataGridPdfExportingOption option = new DataGridPdfExportingOption();
var pdfDoc = pdfExport.ExportToPdf(this.dataGrid, option);
pdfDoc.Save(stream);
pdfDoc.Close(true);
SaveService saveService = new();
saveService.SaveAndView("ExportFeature.pdf", "application/pdf", stream);
```

> **Note:** `DataGridTemplateColumn` cannot be exported to PDF or Excel.

## Clipboard Operations

### Copy to Clipboard

```csharp
// Copy selected rows
dataGrid.CopyOption = DataGridCopyOption.CopyData | DataGridCopyOption.IncludeHeaders;
```

### Copy Options

```csharp
dataGrid.CopyOption = DataGridCopyOption.IncludeHeaders;
dataGrid.CopyOption  = DataGridCopyOption.CopyData;
dataGrid.CopyOption  = DataGridCopyOption.IncludeFormat;
dataGrid.CopyOption  = DataGridCopyOption.IncludeHiddenColumn;
dataGrid.CopyOption  = DataGridCopyOption.None;
dataGrid.CopyOption  = DataGridCopyOption.CutData;
```

### Paste from Clipboard

```csharp
dataGrid.PasteOption = DataGridPasteOption.PasteData | DataGridPasteOption.ExcludeFirstLine;
```

### Paste Options

```csharp
dataGrid.PasteOption = DataGridPasteOption.None ;
dataGrid.PasteOption = DataGridPasteOption.PasteData ;
dataGrid.PasteOption = DataGridPasteOption.ExcludeFirstLine;
dataGrid.PasteOption = DataGridPasteOption.IncludeHiddenColumn;
```

### Events

#### CopyContent

```csharp
this.dataGrid.CopyContent += dataGrid_CopyContent;

void dataGrid_CopyContent(object sender, DataGridCopyPasteEventArgs e)
{
    e.Handled = true;
}
```

#### PasteContent

```csharp
this.dataGrid.PasteContent += dataGrid_PasteContent;

void dataGrid_PasteContent(object sender, DataGridCopyPasteEventArgs e)
{
    e.Handled = true;
}
```

#### CopyCellContent

```csharp
this.dataGrid.CopyCellContent += dataGrid_CopyCellContent;

void dataGrid_CopyCellContent(object sender, DataGridCopyPasteCellEventArgs e)
{
    // e.RowData - Gets the row data of the cell that triggered the event.
    // e.ClipboardValue - Gets or sets the value to be copied to clipboard for the cell that triggered the event.
    // e.Handled - Gets or sets a value indicating whether the copy action is handled for the cell that triggered the event.
    // e.Column - Gets the column associated with the cell that triggered the event.
}
```

#### PasteCellContent

```csharp
this.dataGrid.PasteCellContent += dataGrid_PasteCellContent;

void dataGrid_PasteCellContent(object sender, DataGridCopyPasteCellEventArgs e)
{
    // e.RowData - Gets the row data of the cell that triggered the event.
    // e.ClipboardValue - Gets or sets the value from clipboard for the cell that triggered the event.
    // e.Handled - Gets or sets a value indicating whether the paste action is handled for the cell that triggered the event.
    // e.Column - Gets the column associated with the cell that triggered the event.
}
```

## Next Steps

- Read [export-to-excel.md](export-to-excel.md) and [export-to-pdf.md](export-to-pdf.md) for full export options
- Read [advanced-features.md](advanced-features.md) for more features
- Read [performance-events.md](performance-events.md) for optimization
