# Export to PDF

`SfDataGrid` exports to PDF with a custom appearance, column exclusion, header control, custom row height and column width, and more.

## Table of Contents
- [Installation and SaveService](#installation-and-saveservice)
- [Basic Export](#basic-export)
- [Export Options](#export-options)
- [Position and Page Layout](#position-and-page-layout)
- [Styles](#styles)
- [Borders](#borders)
- [Header and Footer](#header-and-footer)
- [Row Height and Column Width](#row-height-and-column-width)
- [Events](#events)
- [Exporting DetailsView](#exporting-detailsview)
- [Merged Cells and Multi-Row View](#merged-cells-and-multi-row-view)
- [Gotchas](#gotchas)

## Installation and SaveService

Install the `Syncfusion.Maui.DataGridExport` NuGet package. Export methods live in the `Syncfusion.Maui.DataGrid.Exporting` namespace (`ExportToPdf`, `ExportToPdfGrid`); PDF types come from `Syncfusion.Pdf`.

The `SaveService` partial class (shared `SaveAndView(string filename, string contentType, MemoryStream stream)` plus one implementation per platform, including the Android `FileProvider` configuration) is identical to the Excel one. See [export-to-excel.md](export-to-excel.md#saveservice-setup). For PDF the Windows `FileSavePicker` uses the `.pdf` extension and file type choice, and the content type is `application/pdf`.

## Basic Export

```xaml
<StackLayout>
    <Button Text="Export" Clicked="ExportToPDF_Clicked"/>
    <syncfusion:SfDataGrid x:Name="dataGrid"
                           AutoGenerateColumnsMode="None"
                           VerticalOptions="FillAndExpand"
                           ColumnWidthMode="Auto"
                           ItemsSource="{Binding OrderInfoCollection}">
        <syncfusion:SfDataGrid.Columns>
            <syncfusion:DataGridNumericColumn MappingName="OrderID" HeaderText="Order ID" Format="d"/>
            <syncfusion:DataGridTextColumn MappingName="CustomerID" HeaderText="Customer ID"/>
            <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer"/>
            <syncfusion:DataGridTextColumn MappingName="ShipCountry" HeaderText="Ship Country"/>
            <syncfusion:DataGridTextColumn MappingName="ShipCity" HeaderText="Ship City"/>
        </syncfusion:SfDataGrid.Columns>
    </syncfusion:SfDataGrid>
</StackLayout>
```

### ExportToPdf

```csharp
private void ExportToPDF_Clicked(object sender, EventArgs e)
{
    MemoryStream stream = new MemoryStream();
    DataGridPdfExportingController pdfExport = new DataGridPdfExportingController();
    DataGridPdfExportingOption option = new DataGridPdfExportingOption();
    var pdfDoc = new PdfDocument();
    pdfDoc = pdfExport.ExportToPdf(this.dataGrid, option);
    pdfDoc.Save(stream);
    pdfDoc.Close(true);
    SaveService saveService = new();
    saveService.SaveAndView("ExportFeature.pdf", "application/pdf", stream);
}
```

### ExportToPdfGrid

Returns a PDF grid you draw onto a page yourself.

```csharp
DataGridPdfExportingController pdfExport = new DataGridPdfExportingController();
MemoryStream stream = new MemoryStream();
var pdfDoc = new PdfDocument();
PdfPage page = pdfDoc.Pages.Add();
var exportToPdfGrid = pdfExport.ExportToPdfGrid(this.dataGrid, this.dataGrid.View, new DataGridPdfExportingOption()
{
    CanFitAllColumnsInOnePage = false,
}, pdfDoc);
exportToPdfGrid.Draw(page, new Syncfusion.Drawing.PointF(10, 10));
pdfDoc.Save(stream);
pdfDoc.Close(true);
SaveService saveService = new();
saveService.SaveAndView("ExportFeature.pdf", "application/pdf", stream);
```

> **Note:** `DataGridTemplateColumn` cannot be exported to PDF or Excel, because the loaded views and their content/layout cannot be captured.

## Export Options

Create a `DataGridPdfExportingOption` and pass it to `ExportToPdf`.

| Property | Default | Effect |
|---|---|---|
| `ExcludedColumns` | all columns (including hidden) exported | List of column names to skip. |
| `Columns` (`IEnumerable`) | - | Gets or sets columns to export; columns in `ExcludedColumns` are not included. |
| `CanRepeatHeaders` | `true` | Repeat column headers on every page. |
| `CanExportGroups` | exported | `false` exports without groups. |
| `CanExportHeader` | exported | `false` exports without column headers. |
| `CanExportStackedHeaders` | not exported | `true` exports stacked headers. |
| `CanExportTableSummary` | exported | `false` excludes table summaries. |
| `CanExportGroupSummary` | exported | `false` excludes group summary rows. |
| `CanExportUnboundRows` | not exported | `true` includes unbound rows. |
| `CanFitAllColumnsInOnePage` | - | `true` fits all columns on one page. |

```csharp
DataGridPdfExportingOption option = new DataGridPdfExportingOption();
option.ExcludedColumns = new List<string> { "OrderID", "CustomerID" };
option.CanRepeatHeaders = true;
option.CanExportGroups = true;
option.CanExportHeader = false;
option.CanExportStackedHeaders = true;
option.CanExportTableSummary = true;
option.CanExportGroupSummary = true;
option.CanExportUnboundRows = true;
option.CanFitAllColumnsInOnePage = true;
```

### Selected rows only

```csharp
ObservableCollection<object> selectedItems = dataGrid.SelectedRows;
var pdfDoc = pdfExport.ExportToPdf(this.dataGrid, selectedItems);
```

### Existing or new PdfDocument

`PdfDocument` exports into an existing or new document.

```csharp
DataGridPdfExportingOption option = new DataGridPdfExportingOption();
PdfDocument pdfDocument = new PdfDocument();
pdfDocument.Pages.Add();
pdfDocument.Pages.Add();
pdfDocument.Pages.Add();
option.StartPageIndex = 1;
option.PdfDocument = pdfDocument;
```

## Position and Page Layout

```csharp
option.StartPageIndex = 2;                                       // start on a specific page
option.StartPoint = new Syncfusion.Drawing.PointF(0, 500);       // start at x, y on the page
```

### Page orientation

Default is portrait. Set `PageSettings.Orientation` on the document, and assign it to the option.

```csharp
var pdfDoc = new PdfDocument();
option.PdfDocument = pdfDoc;
pdfDoc.PageSettings.Orientation = PdfPageOrientation.Landscape;
```

## Styles

`CanApplyGridStyle` (default `false`) exports with the grid's default style. For alternate row colors, also set `AlternateRowBackground` in `SfDataGrid.DefaultStyle`.

```csharp
option.CanApplyGridStyle = true;
```

Custom styles use `PdfGridCellStyle`:

| Property | Applies to |
|---|---|
| `HeaderStyle` | Column header cells |
| `RecordStyle` | Data record cells |
| `TopTableSummaryStyle` | Top table summary rows |
| `BottomTableSummaryStyle` | Bottom table summary rows |
| `GroupCaptionStyle` | Group caption rows |
| `GroupSummaryStyle` | Group summary rows |

```csharp
option.HeaderStyle = new PdfGridCellStyle()
{
    BackgroundBrush = PdfBrushes.Yellow,
    Borders = new PdfBorders() { Bottom = PdfPens.Aqua, Left = PdfPens.AliceBlue, Right = PdfPens.Red, Top = PdfPens.RoyalBlue },
    CellPadding = new PdfPaddings(2, 2, 2, 2),
    TextBrush = PdfBrushes.Red,
    TextPen = PdfPens.Green,
    StringFormat = new PdfStringFormat() { Alignment = PdfTextAlignment.Right, CharacterSpacing = 3f, WordSpacing = 10f }
};

// RecordStyle, TopTableSummaryStyle, BottomTableSummaryStyle and GroupCaptionStyle use the same shape.
option.TopTableSummaryStyle = new PdfGridCellStyle()
{
    BackgroundBrush = PdfBrushes.Gray,
    Borders = new PdfBorders() { Bottom = PdfPens.AliceBlue, Left = PdfPens.AliceBlue, Right = PdfPens.AliceBlue, Top = PdfPens.AliceBlue },
    CellPadding = new PdfPaddings(5, 5, 5, 5),
    TextBrush = PdfBrushes.White,
    TextPen = PdfPens.White,
    StringFormat = new PdfStringFormat() { Alignment = PdfTextAlignment.Center, CharacterSpacing = 3f, WordSpacing = 10f }
};

option.GroupSummaryStyle = new PdfGridCellStyle()
{
    BackgroundBrush = PdfBrushes.Green,
    TextBrush = PdfBrushes.Yellow,
    TextPen = PdfPens.White,
    StringFormat = new PdfStringFormat() { Alignment = PdfTextAlignment.Right, CharacterSpacing = 3f, WordSpacing = 10f }
};
```

## Borders

Set `GridLineType`:

| Value | Result |
|---|---|
| `GridLineType.Both` | Horizontal and vertical borders |
| `GridLineType.Horizontal` | Horizontal borders only |
| `GridLineType.Vertical` | Vertical borders only |
| `GridLineType.None` | No borders |

```csharp
option.GridLineType = GridLineType.Both;
```

## Header and Footer

Handle `DataGridPdfExportingController.HeaderAndFooterExporting` (`PdfHeaderFooterEventHandler`, args `DataGridPdfHeaderFooterEventArgs`). Assign a `PdfPageTemplateElement` to `PdfDocumentTemplate.Top` (header) or `PdfDocumentTemplate.Bottom` (footer).

```csharp
DataGridPdfExportingController pdfExport = new DataGridPdfExportingController();
pdfExport.HeaderAndFooterExporting += PdfExport_HeaderAndFooterExporting;

private void PdfExport_HeaderAndFooterExporting(object sender, DataGridPdfHeaderFooterEventArgs e)
{
    PdfFont font = new PdfStandardFont(PdfFontFamily.TimesRoman, 20f, PdfFontStyle.Bold);
    var width = e.PdfPage.GetClientSize().Width;

    PdfPageTemplateElement header = new PdfPageTemplateElement(width, 38);
    header.Graphics.DrawString("Order Details", font, PdfPens.Black, 70, 3);
    e.PdfDocumentTemplate.Top = header;

    PdfPageTemplateElement footer = new PdfPageTemplateElement(width, 38);
    footer.Graphics.DrawString("Order Details", font, PdfPens.Black, 70, 3);
    e.PdfDocumentTemplate.Bottom = footer;
}
```

## Row Height and Column Width

| Property | Effect |
|---|---|
| `DefaultColumnWidth` | Width applied to all columns. |
| `DefaultRowHeight` | Height applied to all rows. |
| `CanExportColumnWidth` | `true` exports actual grid column widths (otherwise `DefaultColumnWidth`). |
| `CanExportRowHeight` | `true` exports actual grid row heights (otherwise `DefaultRowHeight`). |

```csharp
option.DefaultColumnWidth = 150;
option.CanExportColumnWidth = false;
option.DefaultRowHeight = 80;
option.CanExportRowHeight = true;
```

## Events

| Event | Raised |
|---|---|
| `RowExporting` | When a row is exported; customize row styles. |
| `CellExporting` | When a cell is exported; customize cell styles. |
| `HeaderAndFooterExporting` | For each page header/footer. |
| `DataGridChildPdfExporting` | When a `DetailsViewDataGrid` is exported. |

### RowExporting

`DataGridRowPdfExportingEventArgs` properties:

- `PdfGrid`: customize grid properties such as `Background`, `CellPadding`, `CellSpacing`.
- `PdfRow`: the `PdfGridRow` being exported; customize that row.
- `Record`: the exported underlying data objects.
- `RowType`: `ExportRowType` enum value.

```csharp
pdfExport.RowExporting += pdfExport_RowExporting;

void pdfExport_RowExporting(object sender, DataGridRowPdfExportingEventArgs e)
{
    if (e.RowType == ExportRowType.Record)
    {
        if ((e.Record.Data as OrderInfo).IsClosed)
            e.PdfRow.Style.BackgroundBrush = PdfBrushes.Yellow;
        else
            e.PdfRow.Style.BackgroundBrush = PdfBrushes.LightGreen;
    }
}
```

### CellExporting

`DataGridCellPdfExportingEventArgs` properties:

- `CellType`: `ExportCellType` enum value.
- `CellValue`: the exported cell value.
- `ColumnName`: `MappingName` of the column.
- `Handled`: set `true` to prevent the cell from being exported.
- `PdfGridCell`: the `PdfGridCell` being exported (`Background`, `Foreground`, `Font`, `Alignment`, ...).
- `Record`: the underlying data object.
- `DetailsViewDefinition`: identifies the `DetailsViewDataGrid` being exported.

```csharp
pdfExport.CellExporting += pdfExport_CellExporting;

void pdfExport_CellExporting(object sender, DataGridCellPdfExportingEventArgs e)
{
    if (e.CellType == ExportCellType.HeaderCell)
    {
        e.PdfGridCell.Style.BackgroundBrush = PdfBrushes.Navy;
        e.PdfGridCell.Style.TextBrush = PdfBrushes.White;
    }
    if (e.CellType == ExportCellType.RecordCell)
    {
        e.PdfGridCell.Style.BackgroundBrush = PdfBrushes.LightBlue;
        e.PdfGridCell.Style.TextBrush = PdfBrushes.Black;
    }
    // Per column:
    if (e.CellType == ExportCellType.RecordCell && e.ColumnName == "OrderID")
    {
        e.PdfGridCell.Style.TextBrush = PdfBrushes.LightBlue;
    }
}
```

## Exporting DetailsView

`DetailsViewDataGrid` is not exported by default. Set `CanExportDetailsView = true`. Only expanded details are exported unless `CanExportAllDetails = true`.

```csharp
MemoryStream stream = new MemoryStream();
DataGridPdfExportingController pdfExport = new DataGridPdfExportingController();
DataGridPdfExportingOption option = new DataGridPdfExportingOption();
option.CanExportDetailsView = true;
option.CanExportAllDetails = true;   // export all details regardless of expansion
var pdfDoc = pdfExport.ExportToPdf(this.dataGrid, option);
pdfDoc.Save(stream);
pdfDoc.Close(true);
SaveService saveService = new();
saveService.SaveAndView("ExportFeature.pdf", "application/pdf", stream);
```

Customize with `DataGridChildPdfExportingEventArgs`.

> **Note:** While exporting `DetailsViewDataGrid`, `CanFitAllColumnsInOnePage` is set to `true` internally, because horizontal pagination is not supported for details grids.

### Exclude a DetailsViewDataGrid

```csharp
pdfExport.DataGridChildPdfExporting += PdfExport_DataGridChildPdfExporting;
option.CanExportDetailsView = true;

private void PdfExport_DataGridChildPdfExporting(object? sender, DataGridChildPdfExportingEventArgs e)
{
    var recordEntry = e.NodeEntry as RecordEntry;
    if ((recordEntry?.Data as Orders)?.OrderID == 1002)
        e.Cancel = true;
}
```

The details grid is skipped for the parent record with `OrderID` 1002.

### Customize DetailsViewDataGrid cells

Use `DataGridCellPdfExportingEventArgs.DetailsViewDefinition`.

```csharp
pdfExport.CellExporting += PdfExport_CellExporting;
option.CanExportDetailsView = true;

private void PdfExport_CellExporting(object? sender, DataGridCellPdfExportingEventArgs e)
{
    if (e.DetailsViewDefinition == null || e.DetailsViewDefinition?.RelationalColumn != "OrdersList")
        return;

    if (e.ColumnName == "OrderID")
    {
        var cellStyle = new PdfGridCellStyle();
        cellStyle.BackgroundBrush = PdfBrushes.Wheat;
        cellStyle.Borders.All = new PdfPen(PdfBrushes.DarkGray, 0.2f);
        e.PdfGridCell.Style = cellStyle;
    }
}
```

## Merged Cells and Multi-Row View

Set before calling `ExportToPdf`. Merged cells are not exported by default.

```csharp
option.ExportMergedCells = true;        // export merged cells
option.CanExportMultiRowView = true;    // export using the Multi-Row View layout
var pdfDoc = pdfExport.ExportToPdf(this.dataGrid, option);
```

## Gotchas

- `DataGridTemplateColumn` is not exported.
- `CanExportStackedHeaders`, `CanExportUnboundRows`, `CanExportDetailsView` and `ExportMergedCells` are off by default.
- Only expanded details grids are exported unless `CanExportAllDetails` is `true`.
- `DefaultColumnWidth`/`DefaultRowHeight` are used when `CanExportColumnWidth`/`CanExportRowHeight` is `false`.
