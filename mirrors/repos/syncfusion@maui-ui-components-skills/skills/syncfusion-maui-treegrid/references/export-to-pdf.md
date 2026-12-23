# Export to PDF in .NET MAUI TreeGrid

## Table of Contents
- [Overview](#overview)
- [Install the Package](#install-the-package)
- [Implement the SaveService Class](#implement-the-saveservice-class)
- [Export to PDF](#export-to-pdf)
- [Exporting Behavior](#exporting-behavior)
- [Exporting Options](#exporting-options)
- [Common Option Scenarios](#common-option-scenarios)
- [Apply Styles and Borders](#apply-styles-and-borders)
- [Row Height and Column Width](#row-height-and-column-width)
- [Page Orientation](#page-orientation)
- [Header and Footer](#header-and-footer)
- [Events](#events)
- [Public Types](#public-types)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` exports its hierarchical data to a PDF document. The PDF keeps the tree order and indents each node by its level. You can exclude columns, change cell and header styles, add page headers and footers, control row heights and column widths, and handle export events.

## Install the Package

| Project | Required package |
|---|---|
| .NET MAUI | `Syncfusion.Maui.TreeGridExport` |

The export classes are in the `Syncfusion.Maui.TreeGrid.Exporting` namespace.

## Implement the SaveService Class

Create a platform-agnostic `SaveService` class with a partial method, then implement it for each platform (Windows, Android, iOS, MacCatalyst).

**Shared project** (`SaveService.cs`):

```csharp
namespace GettingStarted
{
  public partial class SaveService
  {
    //Method to save document as a file and view the saved document.
    public partial void SaveAndView(string filename, string contentType, MemoryStream stream);
  }
}
```

Implement `SaveAndView` in a partial `SaveService` class under each platform folder (`Platforms/Windows`, `Platforms/Android`, `Platforms/iOS`, `Platforms/MacCatalyst`). Each implementation writes the `MemoryStream` to a `.pdf` file and opens it:

- **Windows:** use `FileSavePicker` (file type `.pdf`) to pick the target, write the stream bytes, ask "Do you want to view the document?" with a `MessageDialog`, then call `Launcher.LaunchFileAsync`.
- **Android:** write the file to a `Syncfusion` folder under `MyDocuments`, then start a `FileProvider` view intent (authority `PackageName + ".provider"`) with `ActivityFlags.GrantReadUriPermission`. Below Android N, use `Intent.CreateChooser` with the content type.
- **iOS and MacCatalyst:** write the file to the personal or documents folder, then present a `QLPreviewController` backed by a `QLPreviewItem` subclass and a `QLPreviewControllerDataSource` subclass.

The Android project also needs this FileProvider configuration.

Create `file_paths.xml` under the Android project's `Resources/xml` folder:

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
   <external-path name="external_files" path="."/>
</paths>
```

Add the FileProvider to `AndroidManifest.xml` (under the `Properties` folder):

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
	<application android:allowBackup="true" android:icon="@mipmap/appicon" android:roundIcon="@mipmap/appicon_round" android:supportsRtl="true">
		<provider
        android:name="androidx.core.content.FileProvider"
        android:authorities="${applicationId}.provider"
        android:exported="false"
        android:grantUriPermissions="true">
			<meta-data
				android:name="android.support.FILE_PROVIDER_PATHS"
				android:resource="@xml/file_paths" />
		</provider>
	</application>
</manifest>
```

## Export to PDF

Use `TreeGridPdfExportingController`:

| Method | Return type | Description |
|---|---|---|
| `ExportToPdf(SfTreeGrid treeGrid)` | `PdfDocument` | Exports with default options. |
| `ExportToPdf(SfTreeGrid treeGrid, TreeGridPdfExportingOption exportOption)` | `PdfDocument` | Exports with the given options. |
| `ExportToPdf(SfTreeGrid treeGrid, ObservableCollection<object> selectedItems, TreeGridPdfExportingOption? exportOption = null)` | `PdfDocument` | Exports only the given selected rows, such as `SfTreeGrid.SelectedRows`. |
| `ExportToPdf(SfTreeGrid treeGrid, TreeGridView? treeGridView, TreeGridPdfExportingOption exportOption)` | `PdfDocument` | Exports using the given underlying `TreeGridView`. |
| `ExportToPdfGrid(SfTreeGrid treeGrid, TreeGridView? treeGridView, TreeGridPdfExportingOption exportOption, PdfDocument? pdfDocument = null)` | `PdfGrid?` | Creates a `PdfGrid` you can draw on any page. Returns `null` when there are no columns to export. |

The examples use the `EmployeeInfo` model and `EmployeeInfoViewModel` (set as the page `BindingContext`) from the Getting Started setup. Map the `syncfusion` prefix to `clr-namespace:Syncfusion.Maui.TreeGrid;assembly=Syncfusion.Maui.TreeGrid` in the page.

```xaml
<Grid RowDefinitions="Auto,*">
        <Button Text="Export to PDF" Clicked="ExportToPDF_Clicked" />
        <syncfusion:SfTreeGrid x:Name="treeGrid"
                               Grid.Row="1"
                               AutoGenerateColumnsMode="None"
                               ItemsSource="{Binding PersonDetails}"
                               ChildPropertyName="Children">
            <syncfusion:SfTreeGrid.Columns>
                <syncfusion:TreeGridTextColumn MappingName="FirstName" HeaderText="First Name" />
                <syncfusion:TreeGridTextColumn MappingName="LastName" HeaderText="Last Name" />
                <syncfusion:TreeGridTextColumn MappingName="EmpId" HeaderText="Employee ID" />
                <syncfusion:TreeGridTextColumn MappingName="Salary" HeaderText="Salary" Format="C2" />
            </syncfusion:SfTreeGrid.Columns>
        </syncfusion:SfTreeGrid>
</Grid>
```

```csharp
using Syncfusion.Maui.TreeGrid.Exporting;
using Syncfusion.Pdf;

private void ExportToPDF_Clicked(object sender, EventArgs e)
{
    TreeGridPdfExportingController pdfExport = new TreeGridPdfExportingController();
    PdfDocument pdfDoc = pdfExport.ExportToPdf(this.treeGrid);

    MemoryStream stream = new MemoryStream();
    pdfDoc.Save(stream);
    pdfDoc.Close(true);

    SaveService saveService = new();
    saveService.SaveAndView("ExportFeature.pdf", "application/pdf", stream);
}
```

Pass a `TreeGridPdfExportingOption` as the second argument: `pdfExport.ExportToPdf(this.treeGrid, new TreeGridPdfExportingOption())`.

### ExportToPdfGrid

Use `ExportToPdfGrid` to draw the tree grid at a specific page and position alongside your own content.

```csharp
TreeGridPdfExportingController pdfExport = new TreeGridPdfExportingController();
PdfDocument pdfDoc = new PdfDocument();
PdfPage page = pdfDoc.Pages.Add();

PdfGrid? pdfGrid = pdfExport.ExportToPdfGrid(this.treeGrid, this.treeGrid.View, new TreeGridPdfExportingOption()
{
    CanFitAllColumnsInOnePage = true
}, pdfDoc);

pdfGrid?.Draw(page, new Syncfusion.Drawing.PointF(10, 10));

MemoryStream stream = new MemoryStream();
pdfDoc.Save(stream);
pdfDoc.Close(true);
```

> **Note:** `ExportToPdfGrid` needs the `Syncfusion.Pdf.Grid` namespace. It only creates the `PdfGrid`, so `HeaderAndFooterExporting` is not raised. Use `ExportToPdf` for page headers and footers.

## Exporting Behavior

- **Hierarchy:** Nodes are exported in tree order. Only currently visible nodes are exported, so children of a collapsed node are not exported. Expand nodes before exporting to include their children.
- **Indentation:** Each node is indented by its level using extra narrow columns, one per level of the deepest visible node. Turn it off or change the width with `CanExportIndent` and `IndentColumnWidth`.
- **Columns:** Only visible columns are exported. Columns with `Visible` set to `false` and columns in `ExcludedColumns` are skipped.
- **Cell values:** Values come from the data item via `MappingName`, with the column `Format` applied.
- **Alignment:** Follows the column `HeaderTextAlignment` and `CellTextAlignment`.
- **Template columns:** Content comes from the `MappingName` value; views inside a `TreeGridTemplateColumn` are not captured.

| Feature | Behavior |
|---|---|
| Hierarchical data | Tree order with indentation; only expanded nodes. |
| Stacked headers | Exported when `CanExportStackedHeaders` is `true`. |
| Column format | `Format` applied to the value. |
| Selection | Pass `SfTreeGrid.SelectedRows` to `ExportToPdf`. |
| Grid style | `DefaultStyle` applied when `CanApplyGridStyle` is `true`. |

## Exporting Options

`TreeGridPdfExportingOption` properties:

| Property | Type | Default | Description |
|---|---|---|---|
| `PdfDocument` | `PdfDocument?` | `null` | Document to export into. A new one is created when `null`. |
| `Columns` | `IEnumerable<TreeGridColumn>?` | `null` | Exported columns. Read-only; populated during export; excludes `ExcludedColumns`. |
| `ExcludedColumns` | `List<string>` | Empty list | Mapping names of columns to exclude. |
| `GridLineType` | `GridLineType` | `Both` | Grid lines exported. |
| `CanFitAllColumnsInOnePage` | `bool` | `false` | Fit all columns in the width of one page. |
| `CanApplyGridStyle` | `bool` | `false` | Apply the tree grid style. |
| `CanExportHeader` | `bool` | `true` | Export the column header row. |
| `CanRepeatHeaders` | `bool` | `true` | Repeat header rows on each page. |
| `CanExportStackedHeaders` | `bool` | `false` | Export stacked header rows. |
| `CanExportColumnWidth` | `bool` | `true` | Export the grid column widths. |
| `CanExportRowHeight` | `bool` | `true` | Export the grid row heights. |
| `CanAutoFitRowHeight` | `bool` | `false` | Fit row height to content. |
| `CanExportIndent` | `bool` | `true` | Export hierarchical indentation. |
| `IndentColumnWidth` | `double` | `30` | Width of each indent column. |
| `DefaultColumnWidth` | `float` | `50` | Column width used when widths are not exported. |
| `DefaultRowHeight` | `float` | `50` | Row height used when heights are not exported. |
| `StartPageIndex` | `int` | `0` | Page where the export starts. |
| `StartPoint` | `Syncfusion.Drawing.PointF` | `(0, 0)` | Position on the start page. |
| `HeaderStyle` | `PdfGridCellStyle?` | `null` | Style of header cells. |
| `RecordStyle` | `PdfGridCellStyle?` | `null` | Style of record cells. |

## Common Option Scenarios

### Exclude columns

```csharp
option.ExcludedColumns = new List<string> { "LastName", "EmpId" };
```

### Export into an existing document

Assign `PdfDocument` to export into your own document, optionally starting on a later page.

```csharp
TreeGridPdfExportingOption option = new TreeGridPdfExportingOption();
PdfDocument pdfDocument = new PdfDocument();
pdfDocument.Pages.Add();
pdfDocument.Pages.Add();
option.StartPageIndex = 1;
option.PdfDocument = pdfDocument;
```

### Header on first page only

Headers (column and stacked) repeat on every page by default.

```csharp
option.CanRepeatHeaders = false;
```

### Omit column headers

```csharp
option.CanExportHeader = false;
```

### Export stacked headers

```csharp
option.CanExportStackedHeaders = true;
```

### Export selected rows

```csharp
TreeGridPdfExportingController pdfExport = new TreeGridPdfExportingController();
ObservableCollection<object> selectedItems = this.treeGrid.SelectedRows;
PdfDocument pdfDoc = pdfExport.ExportToPdf(this.treeGrid, selectedItems);
```

> **Note:** Only rows visible in the tree grid can be selected, so children of collapsed nodes are not in the exported selection.

### Fit all columns on one page

Columns that do not fit the page width overflow to the next page by default.

```csharp
option.CanFitAllColumnsInOnePage = true;
```

### Start at a page and position

If the document has fewer pages, pages are added until the start page exists.

```csharp
option.StartPageIndex = 2;
option.StartPoint = new Syncfusion.Drawing.PointF(0, 100);
```

### Indentation

```csharp
option.CanExportIndent = true;
option.IndentColumnWidth = 20;
```

Set `CanExportIndent` to `false` to export all nodes at the same level without indentation.

```csharp
option.CanExportIndent = false;
```

## Apply Styles and Borders

Set `CanApplyGridStyle` to `true` to take the grid line color and the header, stacked header and record background and text colors from `SfTreeGrid.DefaultStyle`.

```csharp
option.CanApplyGridStyle = true;
```

### HeaderStyle

```csharp
option.HeaderStyle = new PdfGridCellStyle()
{
    BackgroundBrush = PdfBrushes.Gray,
    TextBrush = PdfBrushes.White,
    Font = new PdfStandardFont(PdfFontFamily.Helvetica, 10f, PdfFontStyle.Bold),
    StringFormat = new PdfStringFormat() { Alignment = PdfTextAlignment.Right, CharacterSpacing = 3f, WordSpacing = 10f }
};
```

### RecordStyle

```csharp
option.RecordStyle = new PdfGridCellStyle()
{
    BackgroundBrush = PdfBrushes.LightBlue,
    Borders = new PdfBorders() { Bottom = PdfPens.Aqua, Left = PdfPens.AliceBlue, Right = PdfPens.Red, Top = PdfPens.RoyalBlue },
    CellPadding = new PdfPaddings(2, 2, 2, 2),
    TextBrush = PdfBrushes.Black,
    TextPen = PdfPens.Green,
    StringFormat = new PdfStringFormat() { Alignment = PdfTextAlignment.Left, CharacterSpacing = 3f, WordSpacing = 10f }
};
```

> **Note:** When `RecordStyle` is set, the tree grid style is not applied to record rows. When `CanApplyGridStyle` is `true`, the grid line, background and text colors are applied to header cells on top of `HeaderStyle`.

### Grid lines (GridLineType)

| Value | Description |
|---|---|
| `Both` | Horizontal and vertical lines (default). |
| `Horizontal` | Horizontal lines only. |
| `Vertical` | Vertical lines only. |
| `None` | No grid lines. |

```csharp
option.GridLineType = GridLineType.Horizontal;
```

## Row Height and Column Width

By default the actual column widths and row heights are exported. Set `CanExportColumnWidth` or `CanExportRowHeight` to `false` to use `DefaultColumnWidth` or `DefaultRowHeight` instead.

```csharp
option.DefaultColumnWidth = 150;
option.CanExportColumnWidth = false;
option.DefaultRowHeight = 80;
option.CanExportRowHeight = false;
```

> **Note:** When `CanExportColumnWidth` is `false` and `CanFitAllColumnsInOnePage` is `true`, data columns share the remaining page width equally instead of using `DefaultColumnWidth`.

To size each row by its content, set `CanAutoFitRowHeight` to `true`. `CanExportRowHeight` and `DefaultRowHeight` are then not used.

```csharp
option.CanAutoFitRowHeight = true;
```

## Page Orientation

The default orientation is portrait. Create a `PdfDocument`, set `PageSettings.Orientation`, and assign it to the option's `PdfDocument`.

```csharp
PdfDocument pdfDoc = new PdfDocument();
pdfDoc.PageSettings.Orientation = PdfPageOrientation.Landscape;

TreeGridPdfExportingOption option = new TreeGridPdfExportingOption();
option.PdfDocument = pdfDoc;

TreeGridPdfExportingController pdfExport = new TreeGridPdfExportingController();
pdfDoc = pdfExport.ExportToPdf(this.treeGrid, option);
```

## Header and Footer

Handle `HeaderAndFooterExporting` to add content at the top or bottom of each page. It is raised once, before the grid is drawn, with `TreeGridPdfHeaderFooterEventArgs`:

| Property | Type | Description |
|---|---|---|
| `PdfPage` | `PdfPage` | Page where the export starts; use it to read the page client size. Read-only field. |
| `PdfDocumentTemplate` | `PdfDocumentTemplate` | Template of the document. Assign a `PdfPageTemplateElement` to `Top` or `Bottom`. |

```csharp
TreeGridPdfExportingController pdfExport = new TreeGridPdfExportingController();
pdfExport.HeaderAndFooterExporting += PdfExport_HeaderAndFooterExporting;

private void PdfExport_HeaderAndFooterExporting(object? sender, TreeGridPdfHeaderFooterEventArgs e)
{
    PdfFont font = new PdfStandardFont(PdfFontFamily.TimesRoman, 20f, PdfFontStyle.Bold);
    float width = e.PdfPage.GetClientSize().Width;

    PdfPageTemplateElement header = new PdfPageTemplateElement(width, 38);
    header.Graphics.DrawString("Employee Details", font, PdfBrushes.Black, 70, 3);
    e.PdfDocumentTemplate.Top = header;

    PdfPageTemplateElement footer = new PdfPageTemplateElement(width, 38);
    footer.Graphics.DrawString("Employee Details", font, PdfBrushes.Black, 70, 3);
    e.PdfDocumentTemplate.Bottom = footer;
}
```

## Events

Events are raised on the `TreeGridPdfExportingController`. `sender` is the `SfTreeGrid` (for `HeaderAndFooterExporting` it is the `PdfDocument`).

| Event | Event arguments | Description |
|---|---|---|
| `RowExporting` | `TreeGridRowPdfExportingEventArgs` | A record row is being exported. Customize the row style. |
| `CellExporting` | `TreeGridCellPdfExportingEventArgs` | A header, stacked header or record cell is being exported. Customize style or value. |
| `HeaderAndFooterExporting` | `TreeGridPdfHeaderFooterEventArgs` | Raised before the grid is drawn; set page header and footer. |

### RowExporting

`TreeGridRowPdfExportingEventArgs` properties:

| Property | Type | Description |
|---|---|---|
| `PdfRow` | `PdfGridRow` | PDF row being exported (for example `Style`). |
| `PdfGrid` | `PdfGrid` | PDF grid being exported. |
| `Node` | `TreeNode?` | Tree node of the row. |
| `Record` | `RecordEntry?` | `Record.Data` is the data item and `Record.Level` the node level. |
| `RowType` | `ExportRowType` | Row type. The event is raised for `RecordRow`. |

```csharp
pdfExport.RowExporting += PdfExport_RowExporting;

private void PdfExport_RowExporting(object? sender, TreeGridRowPdfExportingEventArgs e)
{
    if (e.RowType == ExportRowType.RecordRow)
    {
        if (e.Node?.Level == 0)
            e.PdfRow.Style.BackgroundBrush = PdfBrushes.LightGreen;
        else
            e.PdfRow.Style.BackgroundBrush = PdfBrushes.White;
    }
}
```

> **Note:** The row style object is shared by all rows when `RecordStyle` is assigned. Assign the background brush in every branch so one row's style does not carry over to the next.

### CellExporting

`TreeGridCellPdfExportingEventArgs` properties:

| Property | Type | Description |
|---|---|---|
| `CellType` | `ExportCellType` | `HeaderCell`, `RecordCell` or `StackedHeaderCell`. |
| `CellValue` | `object` | Gets or sets the exported value. |
| `ColumnName` | `string` | `MappingName` of the cell's column. |
| `Handled` | `bool` | When `true`, `CellValue` is not written to the PDF cell. |
| `PdfGridCell` | `PdfGridCell` | PDF cell being exported (`Style`, `StringFormat`, and so on). |
| `Node` | `TreeNode?` | Tree node; `null` for header and stacked header cells. |
| `Level` | `int` | Node level (`0` for root, `1` for first-level children); `0` for header and stacked header cells. |

```csharp
pdfExport.CellExporting += PdfExport_CellExporting;

private void PdfExport_CellExporting(object? sender, TreeGridCellPdfExportingEventArgs e)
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
}
```

Customize by column name:

```csharp
if (e.CellType == ExportCellType.RecordCell && e.ColumnName == "FirstName")
{
    e.PdfGridCell.Style.TextBrush = PdfBrushes.Red;
}
```

Customize by node level:

```csharp
if (e.CellType == ExportCellType.RecordCell && e.Level == 0)
{
    e.PdfGridCell.Style.Font = new PdfStandardFont(PdfFontFamily.Helvetica, 10f, PdfFontStyle.Bold);
}
```

## Public Types

The export classes (`TreeGridPdfExportingController`, `TreeGridPdfExportingOption`, `TreeGridRowPdfExportingEventArgs`, `TreeGridCellPdfExportingEventArgs`, `TreeGridPdfHeaderFooterEventArgs`) are described above. Enums:

| Type | Kind | Description |
|---|---|---|
| `ExportCellType` | Enum | `HeaderCell`, `RecordCell`, `IndentCell`, `StackedHeaderCell`. |
| `ExportRowType` | Enum | `RecordRow`, `StackedHeaderRow`, `HeaderRow`. |
| `GridLineType` | Enum | `Horizontal`, `Vertical`, `Both`, `None`. |

## Gotchas

- Collapsed child nodes are not exported to PDF; expand them first. (Excel export includes all nodes.)
- Template column content is not exported.
- `ExportToPdfGrid` does not raise `HeaderAndFooterExporting`.
- With `RecordStyle` assigned, the row style is shared, so set the brush in every branch of `RowExporting`.
- Columns that exceed the page width overflow to the next page unless `CanFitAllColumnsInOnePage` is `true`.

