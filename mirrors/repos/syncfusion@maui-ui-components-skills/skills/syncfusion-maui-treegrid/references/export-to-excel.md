# Export to Excel in .NET MAUI TreeGrid

## Table of Contents
- [Overview](#overview)
- [Install the Package](#install-the-package)
- [Implement the SaveService Class](#implement-the-saveservice-class)
- [Export to Excel](#export-to-excel)
- [Export into an Existing Worksheet](#export-into-an-existing-worksheet)
- [Exporting Behavior](#exporting-behavior)
- [Exporting Options](#exporting-options)
- [Common Option Scenarios](#common-option-scenarios)
- [Apply Styles](#apply-styles)
- [Row Height and Column Width](#row-height-and-column-width)
- [Events](#events)
- [Public Types](#public-types)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` exports its hierarchical data to an Excel worksheet. The worksheet keeps the tree order of the nodes, and the hierarchy can be expanded and collapsed in Excel through its native row outline. You can exclude columns, apply styles, control row heights and column widths, start from a specific row and column, and handle export events.

## Install the Package

| Project | Required package |
|---|---|
| .NET MAUI | `Syncfusion.Maui.TreeGridExport` |

The export classes are in the `Syncfusion.Maui.TreeGrid.Exporting` namespace.

## Implement the SaveService Class

Create a platform-agnostic `SaveService` class with a partial method, then implement it for each platform (Windows, Android, iOS, MacCatalyst). It saves the stream to a file and opens it.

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

Implement `SaveAndView` in a partial `SaveService` class under each platform folder (`Platforms/Windows`, `Platforms/Android`, `Platforms/iOS`, `Platforms/MacCatalyst`). Each implementation writes the `MemoryStream` to a `.xlsx` file and opens it:

- **Windows:** use `FileSavePicker` (file type `.xlsx`) to pick the target, write the stream bytes, ask "Do you want to view the document?" with a `MessageDialog`, then call `Launcher.LaunchFileAsync`.
- **Android:** write the file to a `Syncfusion` folder under `MyDocuments`, then start a `FileProvider` view intent (authority `PackageName + ".provider"`) with `ActivityFlags.GrantReadUriPermission`. Below Android N, use `Intent.CreateChooser` with the content type.
- **iOS and MacCatalyst:** write the file to the personal or documents folder, then present a `QLPreviewController` backed by a `QLPreviewItem` subclass and a `QLPreviewControllerDataSource` subclass.

The Android project also needs this FileProvider configuration.

Create `Platforms/Android/Resources/xml/file_paths.xml`:

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
   <external-path name="external_files" path="."/>
</paths>
```

Add the FileProvider to `Platforms/Android/AndroidManifest.xml`:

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
	<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
	<uses-permission android:name="android.permission.INTERNET" />
</manifest>
```

## Export to Excel

Use `TreeGridExcelExportingController`. Each method returns an `ExcelEngine`, except the worksheet overload, which returns `IWorksheet`.

| Method | Return type | Description |
|---|---|---|
| `ExportToExcel(SfTreeGrid treeGrid)` | `ExcelEngine` | Exports with default options. |
| `ExportToExcel(SfTreeGrid treeGrid, TreeGridExcelExportingOption exportOption)` | `ExcelEngine` | Exports with the given options. |
| `ExportToExcel(SfTreeGrid treeGrid, ObservableCollection<object> selectedItems, TreeGridExcelExportingOption? exportOption = null)` | `ExcelEngine` | Exports only the given selected rows, such as `SfTreeGrid.SelectedRows`. |
| `ExportToExcel(SfTreeGrid treeGrid, TreeGridView treeGridView, TreeGridExcelExportingOption exportingOption)` | `ExcelEngine` | Exports using the given underlying `TreeGridView`. |
| `ExportToExcel(SfTreeGrid treeGrid, TreeGridView treeGridView, TreeGridExcelExportingOption exportingOption, IWorksheet worksheet)` | `IWorksheet` | Exports to the given worksheet and returns it. |

The examples use the `EmployeeInfo` model and `EmployeeInfoViewModel` (set as the page `BindingContext`) from the Getting Started setup. Map the `syncfusion` prefix to `clr-namespace:Syncfusion.Maui.TreeGrid;assembly=Syncfusion.Maui.TreeGrid` in the page.

```xaml
<Grid RowDefinitions="Auto,*">
        <Button Text="Export to Excel" Clicked="ExportToExcel_Clicked" />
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
using Syncfusion.XlsIO;

private void ExportToExcel_Clicked(object sender, EventArgs e)
{
    TreeGridExcelExportingController excelExport = new TreeGridExcelExportingController();
    ExcelEngine excelEngine = excelExport.ExportToExcel(this.treeGrid);
    IWorkbook workbook = excelEngine.Excel.Workbooks[0];

    MemoryStream stream = new MemoryStream();
    workbook.SaveAs(stream);
    workbook.Close();
    excelEngine.Dispose();

    SaveService saveService = new();
    saveService.SaveAndView("ExportFeature.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", stream);
}
```

> **Note:** Dispose the returned `ExcelEngine` after the workbook is saved.

To customize the export, pass a `TreeGridExcelExportingOption` as the second argument:

```csharp
TreeGridExcelExportingController excelExport = new TreeGridExcelExportingController();
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
ExcelEngine excelEngine = excelExport.ExportToExcel(this.treeGrid, option);
```

## Export into an Existing Worksheet

Pass your own `IWorksheet` to the worksheet overload. The export starts at `StartRowIndex` and `StartColumnIndex` of the option, so the grid can sit next to your own content.

```csharp
TreeGridExcelExportingController excelExport = new TreeGridExcelExportingController();
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.StartRowIndex = 3;

using ExcelEngine excelEngine = new ExcelEngine();
IApplication application = excelEngine.Excel;
IWorkbook workbook = application.Workbooks.Create(1);
IWorksheet worksheet = workbook.Worksheets[0];
worksheet["A1"].Text = "Employee Hierarchy";

excelExport.ExportToExcel(this.treeGrid, this.treeGrid.View, option, worksheet);

MemoryStream stream = new MemoryStream();
workbook.SaveAs(stream);
workbook.Close();

SaveService saveService = new();
saveService.SaveAndView("ExportFeature.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", stream);
```

## Exporting Behavior

- **Hierarchy and node order:** All nodes are exported in tree order, including children of collapsed nodes. The export creates missing child nodes so the full hierarchy is in the worksheet.
- **Outline grouping:** The hierarchy uses the native Excel outline (row grouping), so no indent columns are exported. A group is collapsed in the worksheet when its parent node is collapsed in the tree grid.
- **Columns:** Only visible columns are exported. Columns with `Visible` set to `false` and columns in `ExcludedColumns` are skipped.
- **Cell values:** Values are read from the data item through the column `MappingName`, and the column `Format` is applied.
- **Alignment:** Follows the column `HeaderTextAlignment` and `CellTextAlignment`.
- **Template columns:** Cell content comes from the `MappingName` value. Views inside a `TreeGridTemplateColumn` are not captured.

| Feature | Behavior |
|---|---|
| Hierarchical data | Tree order with native Excel outline grouping when `CanShowExpanderColumn` is `true`. |
| Stacked headers | Exported as merged cells when `CanExportStackedHeaders` is `true`. |
| Column format | `Format` is applied to the exported value. |
| Selection | Pass `SfTreeGrid.SelectedRows` to `ExportToExcel`. |
| Grid style | `DefaultStyle` applied when `CanApplyGridStyle` is `true`. |
| Excel sorting and filtering | Enabled on the header row when `CanAllowSortingAndFiltering` is `true`. |

## Exporting Options

`TreeGridExcelExportingOption` properties:

| Property | Type | Default | Description |
|---|---|---|---|
| `ExcelVersion` | `ExcelVersion` | `Excel2013` | Version of the exported workbook. |
| `StartColumnIndex` | `int` | `1` | Worksheet column where the export starts. |
| `StartRowIndex` | `int` | `1` | Worksheet row where the export starts. |
| `ExportMode` | `ExportMode` | `Text` | Export as text or as a value with an Excel number format. |
| `ExcludedColumns` | `List<string>` | Empty list | Mapping names of columns to exclude. |
| `Columns` | `IEnumerable<TreeGridColumn>?` | `null` | Columns exported. Read-only; populated during export; excludes `ExcludedColumns`. |
| `Sheet` | `IWorksheet?` | `null` | Worksheet the grid is exported to (get only). |
| `ExcelRowIndex` | `int` | `1` | Index of the row being exported (get only). |
| `ExcelColumnIndex` | `int` | `1` | Index of the column being exported (get only). |
| `CanExportHeader` | `bool` | `true` | Export the column header row. |
| `CanExportStackedHeaders` | `bool` | `false` | Export stacked header rows. |
| `CanShowExpanderColumn` | `bool` | `true` | Group hierarchy with the native Excel outline. |
| `CanAllowSortingAndFiltering` | `bool` | `false` | Enable Excel sorting and filtering on the header row. |
| `CanApplyGridStyle` | `bool` | `false` | Apply the tree grid style to the worksheet. |
| `CanExportColumnWidth` | `bool` | `true` | Export the grid column widths. |
| `CanExportRowHeight` | `bool` | `true` | Export the grid row heights. |
| `DefaultColumnWidth` | `int` | `50` | Pixel column width used when widths are not exported. |
| `DefaultRowHeight` | `int` | `50` | Pixel row height used when heights are not exported. |
| `HeaderStyle` | `TreeGridExportCellStyle?` | `null` | Style of exported header cells. |
| `RecordStyle` | `TreeGridExportCellStyle?` | `null` | Style of exported record cells. |

`ExcelColumnIndex`, `ExcelRowIndex` and `Columns` are read-only and updated while the export runs. After the export, `ExcelRowIndex` points to the row after the last exported row.

## Common Option Scenarios

### Export formatted text or actual value

`ExportMode.Text` (default) exports the formatted text. `ExportMode.Value` exports the value and sets the Excel number format from the column `Format` (currency, number, percentage, date).

```csharp
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.ExportMode = ExportMode.Value;
ExcelEngine excelEngine = excelExport.ExportToExcel(this.treeGrid, option);
```

### Exclude columns

```csharp
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.ExcludedColumns = new List<string> { "LastName", "EmpId" };
```

### Omit the header row

```csharp
option.CanExportHeader = false;
```

### Export stacked headers

Each stacked column is exported as a merged cell spanning its child columns.

```csharp
option.CanExportStackedHeaders = true;
```

### Expand and collapse in Excel

The outline is on by default. Set `CanShowExpanderColumn` to `false` to export a flat list in tree order.

```csharp
option.CanShowExpanderColumn = false;
```

> **Note:** The outline is the only hierarchy representation in the worksheet, so no indentation is exported.

### Export selected rows

```csharp
TreeGridExcelExportingController excelExport = new TreeGridExcelExportingController();
ObservableCollection<object> selectedItems = this.treeGrid.SelectedRows;
ExcelEngine excelEngine = excelExport.ExportToExcel(this.treeGrid, selectedItems);
```

> **Note:** Only rows visible in the tree grid can be selected, so children of collapsed nodes are not in the exported selection.

### Choose the Excel version

```csharp
option.ExcelVersion = Syncfusion.XlsIO.ExcelVersion.Excel2016;
```

### Start from a row and column

Worksheet indexes are 1-based.

```csharp
option.StartColumnIndex = 3;
option.StartRowIndex = 3;
```

### Enable Excel sorting and filtering

```csharp
option.CanAllowSortingAndFiltering = true;
```

## Apply Styles

Set `CanApplyGridStyle` to `true` to take the grid line color and the header, stacked header and record background and text colors from `SfTreeGrid.DefaultStyle`.

```csharp
option.CanApplyGridStyle = true;
```

`TreeGridExportCellStyle` properties:

| Property | Type | Description |
|---|---|---|
| `BackgroundColor` | `Color?` | Background color of the cell. |
| `TextColor` | `Color?` | Text color of the cell. |
| `BorderColor` | `Color?` | Border color. When set, a thin border is applied. |
| `FontInfo` | `TreeGridExportFontInfo?` | Font information. |

It has a parameterless constructor and a constructor taking background and text colors.

`TreeGridExportFontInfo` properties:

| Property | Type | Default | Description |
|---|---|---|---|
| `Bold` | `bool` | `false` | Bold text. |
| `Italic` | `bool` | `false` | Italic text. |
| `Size` | `double` | `11` | Font size. |
| `Underline` | `ExcelUnderline` | `None` | Underline style. |
| `FontName` | `string` | `Calibri` | Font name. |

### HeaderStyle

```csharp
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.HeaderStyle = new TreeGridExportCellStyle()
{
    BackgroundColor = Color.FromArgb("#0074E3"),
    BorderColor = Colors.DarkBlue,
    TextColor = Colors.White,
    FontInfo = new TreeGridExportFontInfo()
    {
        Bold = true,
    }
};
```

### RecordStyle

```csharp
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.RecordStyle = new TreeGridExportCellStyle()
{
    BackgroundColor = Color.FromArgb("#AFD5FB"),
    BorderColor = Colors.DarkBlue,
    TextColor = Colors.Black,
    FontInfo = new TreeGridExportFontInfo()
    {
        Italic = true,
    }
};
```

> **Note:** When `HeaderStyle` is set, the tree grid style is not applied to the header, even if `CanApplyGridStyle` is `true`. `RecordStyle` is applied to every record row.

## Row Height and Column Width

By default the actual column widths and row heights of the grid are exported. Set `CanExportColumnWidth` or `CanExportRowHeight` to `false` to use `DefaultColumnWidth` or `DefaultRowHeight` (pixels) instead.

```csharp
TreeGridExcelExportingOption option = new TreeGridExcelExportingOption();
option.DefaultColumnWidth = 150;
option.CanExportColumnWidth = false;
option.DefaultRowHeight = 80;
option.CanExportRowHeight = false;
```

## Events

Events are raised on the `TreeGridExcelExportingController` instance; `sender` is the `SfTreeGrid`.

| Event | Event arguments | Description |
|---|---|---|
| `RowExporting` | `TreeGridRowExcelExportingEventArgs` | A record row is being exported. Customize the row range or worksheet. |
| `CellExporting` | `TreeGridCellExcelExportingEventArgs` | A header, stacked header or record cell is being exported. Customize style or value. |

### RowExporting

`TreeGridRowExcelExportingEventArgs` properties:

| Property | Type | Description |
|---|---|---|
| `Range` | `IRange` | Excel range of the row. |
| `Worksheet` | `IWorksheet` | Worksheet being exported (for sheet protection, gridlines, etc.). |
| `RowType` | `ExportRowType` | Row type. The event is raised for `RecordRow`. |
| `Node` | `TreeNode?` | Tree node of the row. |

It also has a public constructor taking a row range, worksheet and row type, and one that additionally takes a `TreeNode`.

```csharp
excelExport.RowExporting += ExcelExport_RowExporting;

private void ExcelExport_RowExporting(object? sender, TreeGridRowExcelExportingEventArgs e)
{
    if (e.RowType == ExportRowType.RecordRow && e.Node?.Level == 0)
    {
        e.Range.CellStyle.ColorIndex = Syncfusion.XlsIO.ExcelKnownColors.Aqua;
    }
}
```

### CellExporting

`TreeGridCellExcelExportingEventArgs` properties:

| Property | Type | Description |
|---|---|---|
| `CellType` | `ExportCellType` | `HeaderCell`, `RecordCell` or `StackedHeaderCell`. |
| `CellValue` | `object` | Gets or sets the exported value. |
| `ColumnName` | `string` | `MappingName` of the cell's column. |
| `Handled` | `bool` | When `true` for a record cell, `CellValue` is not written, so write the content yourself through `Range`. |
| `Range` | `IRange` | Excel range of the cell. |
| `Node` | `TreeNode?` | Tree node; `null` for header and stacked header cells. |
| `Level` | `int` | Node level (`0` for root, `1` for first-level children); `0` for header and stacked header cells. |

```csharp
excelExport.CellExporting += ExcelExport_CellExporting;

private void ExcelExport_CellExporting(object? sender, TreeGridCellExcelExportingEventArgs e)
{
    if (e.CellType == ExportCellType.RecordCell && e.ColumnName == "Salary")
    {
        e.Range.CellStyle.Font.Color = Syncfusion.XlsIO.ExcelKnownColors.Red;
    }
}
```

Customize by node level:

```csharp
private void ExcelExport_CellExporting(object? sender, TreeGridCellExcelExportingEventArgs e)
{
    if (e.CellType == ExportCellType.RecordCell && e.Level == 0)
    {
        e.Range.CellStyle.Font.Bold = true;
    }
}
```

## Public Types

| Type | Kind | Description |
|---|---|---|
| `TreeGridExcelExportingController` | Class | Exports the grid and provides the events. |
| `TreeGridExcelExportingOption` | Class | Export options. |
| `TreeGridRowExcelExportingEventArgs` | Class | Data for `RowExporting`. |
| `TreeGridCellExcelExportingEventArgs` | Class | Data for `CellExporting`. |
| `TreeGridExportCellStyle` | Class | Background, text, border and font of an exported cell. |
| `TreeGridExportFontInfo` | Class | Font settings of an exported cell. |
| `ExportCellType` | Enum | `HeaderCell`, `RecordCell`, `IndentCell`, `StackedHeaderCell`. |
| `ExportRowType` | Enum | `RecordRow`, `StackedHeaderRow`, `HeaderRow`. |
| `ExportMode` | Enum | `Text`, `Value`. |

## Gotchas

- Dispose the `ExcelEngine` after saving the workbook.
- Template column content is not exported; only the `MappingName` value is written.
- Selected-row export excludes children of collapsed nodes, because only visible rows can be selected.
- Setting `HeaderStyle` suppresses the grid style on the header even when `CanApplyGridStyle` is `true`.
- With `CanShowExpanderColumn` set to `false`, nodes are exported as a flat list with no indentation.
- Android needs the `FileProvider` entry in `AndroidManifest.xml` and `file_paths.xml` to open the saved file.
