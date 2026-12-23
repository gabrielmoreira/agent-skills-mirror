# Export to Excel

`SfDataGrid` exports to Excel with custom styling, column exclusion, header control, custom row height and column width, and more.

## Table of Contents
- [Installation](#installation)
- [SaveService Setup](#saveservice-setup)
- [Basic Export](#basic-export)
- [Export Options](#export-options)
- [Content Options](#content-options)
- [Position, Version and Selected Rows](#position-version-and-selected-rows)
- [Sorting, Filtering and Styles](#sorting-filtering-and-styles)
- [Row Height and Column Width](#row-height-and-column-width)
- [Events](#events)
- [Exporting DetailsView](#exporting-detailsview)
- [Merged Cells and Multi-Row View](#merged-cells-and-multi-row-view)
- [Gotchas](#gotchas)

## Installation

Install the `Syncfusion.Maui.DataGridExport` NuGet package in the .NET MAUI project.

## SaveService Setup

Create a platform-agnostic `SaveService` partial class in the shared project. Implement it once per platform (Windows, Android, iOS, MacCatalyst) under `Platforms/<Platform>/`.

```csharp
namespace GettingStarted
{
  public partial class SaveService
  {
    // Save the document as a file and view it.
    public partial void SaveAndView(string filename, string contentType, MemoryStream stream);
  }
}
```

Per-platform implementations (full code is in the Syncfusion docs; same pattern for Excel and PDF):

| Platform | Behaviour |
|---|---|
| Windows | `FileSavePicker` (`.xlsx` with `DefaultFileExtension`, `SuggestedFileName`, `FileTypeChoices`), initialized with the window handle via `WinRT.Interop.InitializeWithWindow`. Writes the stream bytes to the picked `StorageFile`, shows a `MessageDialog` ("Do you want to view the document?"), then `Launcher.LaunchFileAsync`. |
| Android | Writes the stream to `MyDocuments/Syncfusion/<filename>` using `Java.IO.FileOutputStream`. On SDK >= N, opens it with `FileProvider.GetUriForFile(context, PackageName + ".provider", file)`, `Intent.ActionView`, flags `NewTask` and `GrantReadUriPermission`. Otherwise uses `SetDataAndType` with `Intent.CreateChooser`. |
| iOS | Writes to `Environment.SpecialFolder.Personal`, then previews with `QLPreviewController`. Needs helper classes `QLPreviewItemFileSystem`, `QLPreviewItemBundle` and `PreviewControllerDS` (`QLPreviewControllerDataSource`). |
| MacCatalyst | Writes to `Environment.SpecialFolder.MyDocuments`, then previews with `QLPreviewController` and the same helper classes. |

### Android FileProvider configuration

Create `Platforms/Android/Resources/xml/provider_path.xml`:

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
   <external-path name="external_files" path="."/>
</paths>
```

Add the provider to `Platforms/Android/AndroidManifest.xml`:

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
				android:resource="@xml/provider_path" />
		</provider>
	</application>
	<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
	<uses-permission android:name="android.permission.INTERNET" />
</manifest>
```

## Basic Export

Pass the grid to `DataGridExcelExportingController.ExportToExcel`.

```xaml
<StackLayout>
    <Button Text="Export" Clicked="ExportToExcel_Clicked" />
    <syncfusion:SfDataGrid x:Name="dataGrid"
                           Margin="20"
                           VerticalOptions="FillAndExpand"
                           ItemsSource="{Binding OrderInfoCollection}"
                           GridLinesVisibility="Both"
                           HeaderGridLinesVisibility="Both"
                           AutoGenerateColumnsMode="None"
                           ColumnWidthMode="Auto">
        <syncfusion:SfDataGrid.Columns>
            <syncfusion:DataGridNumericColumn Format="D" HeaderText="Order ID" MappingName="OrderID" />
            <syncfusion:DataGridTextColumn HeaderText="Customer ID" MappingName="CustomerID" />
            <syncfusion:DataGridTextColumn HeaderText="Customer" MappingName="Customer" />
            <syncfusion:DataGridTextColumn HeaderText="Ship City" MappingName="ShipCity" />
            <syncfusion:DataGridTextColumn HeaderText="Ship Country" MappingName="ShipCountry" />
        </syncfusion:SfDataGrid.Columns>
    </syncfusion:SfDataGrid>
</StackLayout>
```

```csharp
private void ExportToExcel_Clicked(object sender, EventArgs e)
{
    DataGridExcelExportingController excelExport = new DataGridExcelExportingController();
    var excelEngine = excelExport.ExportToExcel(this.dataGrid);
    var workbook = excelEngine.Excel.Workbooks[0];
    MemoryStream stream = new MemoryStream();
    workbook.SaveAs(stream);
    workbook.Close();
    excelEngine.Dispose();

    string OutputFilename = "DefaultDataGrid.xlsx";
    SaveService saveService = new();
    saveService.SaveAndView(OutputFilename, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", stream);
}
```

> **Note:** `DataGridTemplateColumn` cannot be exported to PDF or Excel because template columns contain custom views that cannot be serialized. Workaround: use standard column types (`DataGridTextColumn`, `DataGridNumericColumn`, etc.) for exported columns, or exclude template columns with `ExcludedColumns`.

## Export Options

Pass a `DataGridExcelExportingOption` as the second argument of `ExportToExcel`.

```csharp
DataGridExcelExportingController excelExport = new DataGridExcelExportingController();
DataGridExcelExportingOption exportOption = new DataGridExcelExportingOption();
exportOption.CanExportColumnWidth = false;
exportOption.DefaultColumnWidth = 150;
var excelEngine = excelExport.ExportToExcel(this.dataGrid, exportOption);
```

### Formatted text vs actual value

The actual value is exported by default. Set `ExportMode` to `ExportMode.Text` to export the display text.

```csharp
DataGridExcelExportingOption options = new DataGridExcelExportingOption();
options.ExportMode = ExportMode.Text;
var excelEngine = excelExport.ExportToExcel(dataGrid, options);
```

### Index and column properties

| Property | Purpose |
|---|---|
| `ExcelColumnIndex` | Gets (internally set) the column index currently being exported. |
| `ExcelRowIndex` | Gets the row index currently being exported. |
| `Columns` (`IEnumerable`) | Gets or sets the columns to export. Columns listed in `ExcludedColumns` are not included. |

## Content Options

| Property | Default | Effect |
|---|---|---|
| `CanExportGroups` | exported | `false` exports without groups. |
| `CanExportHeader` | exported | `false` exports without column headers. |
| `CanExportStackedHeaders` | not exported | `true` exports stacked headers. |
| `CanExportGroupSummary` | exported | `false` removes `GroupSummary` rows. |
| `CanExportTableSummary` | exported | `false` removes table summaries. |
| `CanAllowOutlining` | `false` | `true` lets groups expand/collapse in the Excel sheet. |
| `CanExportUnboundRows` | not exported | `true` exports unbound rows. |
| `ExcludedColumns` | all columns (including hidden) exported | List of column names (`MappingName`) to skip. |

```csharp
DataGridExcelExportingOption option = new DataGridExcelExportingOption();
option.CanExportGroups = true;
option.CanExportHeader = false;
option.CanExportStackedHeaders = true;
option.CanExportGroupSummary = true;
option.CanExportTableSummary = true;
option.CanAllowOutlining = true;
option.CanExportUnboundRows = true;
option.ExcludedColumns = new List<string> { "OrderID", "Customer" };
```

## Position, Version and Selected Rows

### Selected rows only

Pass the `SfDataGrid.SelectedRows` collection as the second argument.

```csharp
ObservableCollection<object> selectedItems = dataGrid.SelectedRows;
var excelEngine = excelExport.ExportToExcel(this.dataGrid, selectedItems);
```

### Excel version

```csharp
option.ExcelVersion = Syncfusion.XlsIO.ExcelVersion.Excel2013;
```

### Start column and row

Both default to the 0th column/row of the sheet.

```csharp
option.StartColumnIndex = 3;
option.StartRowIndex = 3;
```

## Sorting, Filtering and Styles

### Sorting and filtering in the sheet

`CanAllowSortingAndFiltering` (default `false`) enables sort and filter on the header row in Excel.

```csharp
option.CanAllowSortingAndFiltering = true;
```

### Apply grid style

`CanApplyGridStyle` (default `false`) exports with the applied grid style. To export alternate row colors, also set `AlternateRowBackground` in `SfDataGrid.DefaultStyle`.

```csharp
option.CanApplyGridStyle = true;
```

### Custom cell styles

Each style property takes a `DataGridExportCellStyle` (`BackgroundColor`, `BorderColor`, `TextColor`, `FontInfo`). `FontInfo` is a `DataGridExportFontInfo` (for example `Bold`, `Italic`).

| Property | Applies to |
|---|---|
| `TopTableSummaryStyle` | Top table summary |
| `BottomTableSummaryStyle` | Bottom table summary |
| `GroupCaptionStyle` | Group caption summaries |
| `HeaderStyle` | Column headers |
| `RecordStyle` | Records |
| `GroupSummaryStyle` | `GroupSummary` rows |

```csharp
option.TopTableSummaryStyle = new DataGridExportCellStyle()
{
    BackgroundColor = Color.FromArgb("#AFD5FB"),
    BorderColor = Colors.DarkBlue,
    TextColor = Colors.Black,
    FontInfo = new DataGridExportFontInfo() { Italic = true }
};

option.BottomTableSummaryStyle = new DataGridExportCellStyle()
{
    BackgroundColor = Color.FromArgb("0074E3"),
    BorderColor = Colors.DarkBlue,
    TextColor = Colors.White,
    FontInfo = new DataGridExportFontInfo() { Bold = true }
};

option.HeaderStyle = new DataGridExportCellStyle()
{
    BackgroundColor = Color.FromArgb("0074E3"),
    BorderColor = Colors.DarkBlue,
    TextColor = Colors.White,
};
// GroupCaptionStyle, RecordStyle and GroupSummaryStyle use the same DataGridExportCellStyle shape.
```

## Row Height and Column Width

| Property | Effect |
|---|---|
| `DefaultColumnWidth` | Width applied to all columns in the sheet. |
| `DefaultRowHeight` | Height applied to all rows in the sheet. |
| `CanExportColumnWidth` | `true` exports exact grid column widths (otherwise `DefaultColumnWidth` is used). |
| `CanExportRowHeight` | `true` exports exact grid row heights (otherwise `DefaultRowHeight` is used). |

```csharp
option.DefaultColumnWidth = 150;
option.CanExportColumnWidth = false;
option.DefaultRowHeight = 80;
option.CanExportRowHeight = false;
```

## Events

| Event | Raised |
|---|---|
| `RowExporting` | When a row is exported. |
| `CellExporting` | When a cell is exported. |
| `DataGridChildExcelExporting` | When a `DetailsViewDataGrid` is exported (see below). |

### RowExporting

Handler type `DataGridRowExcelExportingEventHandler`; customizes record rows and group caption rows. `DataGridRowExcelExportingEventArgs` properties:

- `Range`: Excel range being exported, with full access to the cell.
- `Record`: the exported underlying data objects.
- `RowType`: `ExportRowType` enum value; use it to style by row type.
- `Worksheet`: set worksheet properties such as sheet protection and gridlines.

```csharp
DataGridExcelExportingController excelExport = new DataGridExcelExportingController();
excelExport.RowExporting += ExcelExport_RowExporting;

private void ExcelExport_RowExporting(object sender, DataGridRowExcelExportingEventArgs e)
{
    if (!(e.Record.Data is OrderInfo))
        return;

    if (e.RowType == ExportRowType.Record)
    {
        e.Range.CellStyle.ColorIndex = Syncfusion.XlsIO.ExcelKnownColors.Aqua;
    }
}
```

### CellExporting

Handler type `DataGridCellExcelExportingEventHandler`; customizes header, record and group caption cells. `DataGridCellExcelExportingEventArgs` properties:

- `CellType`: `ExportCellType` enum value.
- `CellValue`: the exported actual value; format it through `Range`.
- `ColumnName`: `MappingName` of the exporting cell.
- `Handled`: whether the cell is exported to Excel.
- `Range`: Excel range being exported.
- `Record`: the exported underlying data objects.
- `DetailsViewDefinition`: identifies the `DetailsViewDataGrid` being exported.

```csharp
excelExport.CellExporting += ExcelExport_CellExporting;

private void ExcelExport_CellExporting(object sender, DataGridCellExcelExportingEventArgs e)
{
    if (!(e.Record.Data is OrderInfo))
        return;

    if (e.CellType == ExportCellType.RecordCell && e.ColumnName == "FirstName")
    {
        e.Range.CellStyle.ColorIndex = Syncfusion.XlsIO.ExcelKnownColors.Red;
    }
}
```

## Exporting DetailsView

`DetailsViewDataGrid` is not exported by default. Set `CanExportDetailsView = true`. Customize it with `DataGridChildExcelExportingEventArgs`.

### Exclude a DetailsViewDataGrid

Set `DataGridChildExcelExportingEventArgs.Cancel`.

```csharp
DataGridExcelExportingController excelExport = new DataGridExcelExportingController();
DataGridExcelExportingOption option = new DataGridExcelExportingOption();
excelExport.DataGridChildExcelExporting += ExcelExport_DataGridChildExcelExporting;
option.CanExportDetailsView = true;
var excelEngine = excelExport.ExportToExcel(this.dataGrid, option);
// Save with workbook.SaveAs(stream) and SaveService as in Basic Export.

private void ExcelExport_DataGridChildExcelExporting(object? sender, DataGridChildExcelExportingEventArgs e)
{
    var recordEntry = e.NodeEntry as RecordEntry;
    if ((recordEntry?.Data as Orders)?.OrderID == 1002)
        e.Cancel = true;
}
```

The `DetailsViewDataGrid` is skipped for the parent record whose `OrderID` is 1002.

### Customize DetailsViewDataGrid cells

Use `DataGridCellExcelExportingEventArgs.DetailsViewDefinition` (for example its `RelationalColumn`) to identify the details grid.

```csharp
excelExport.CellExporting += ExcelExport_CellExporting;
option.CanExportDetailsView = true;

private void ExcelExport_CellExporting(object? sender, DataGridCellExcelExportingEventArgs e)
{
    if (e.DetailsViewDefinition == null || e.DetailsViewDefinition?.RelationalColumn != "OrdersList")
        return;

    if (e.ColumnName == "OrderID")
    {
        e.Range.CellStyle.Font.Size = 12;
        e.Range.CellStyle.Font.Color = ExcelKnownColors.Blue;
        e.Range.CellStyle.Font.FontName = "Segoe UI";
    }
}
```

## Merged Cells and Multi-Row View

```csharp
// Export merged cells (for example headers spanning columns)
option.ExportMergedCells = true;

// Export using the Multi-Row View layout
option.CanExportMultiRowView = true;

var excelEngine = excelExport.ExportToExcel(this.dataGrid, option);
```

## Gotchas

- `DataGridTemplateColumn` is not exported; use standard columns or `ExcludedColumns`.
- `CanExportStackedHeaders` and `CanExportUnboundRows` are off by default; the other content options are on.
- `DefaultColumnWidth`/`DefaultRowHeight` only take effect when `CanExportColumnWidth`/`CanExportRowHeight` is `false`.
- Hidden columns are exported unless listed in `ExcludedColumns`.
- Set `CanExportDetailsView`, `ExportMergedCells` and `CanExportMultiRowView` before calling `ExportToExcel`.
