---
name: syncfusion-maui-spreadsheet
description: Implements Syncfusion® .NET MAUI Spreadsheet (SfSpreadsheet) for Excel-like workbook editing with a ribbon, formula bar, and worksheet tabs. Use when working with spreadsheets, Excel-style grids, workbooks, worksheets, cell and range values, formulas, or opening and saving XLSX and CSV files in .NET MAUI applications. Covers setup, cell and range operations, formatting, formulas, selection, undo and redo, clipboard, events, and platform considerations.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Spreadsheet

A comprehensive skill for implementing the Syncfusion .NET MAUI Spreadsheet (SfSpreadsheet) control to create, edit, view, and format Excel-like workbooks in .NET MAUI applications, with a ribbon, formula bar, and worksheet tabs.

## When to Use This Skill

Use this skill when you need to:
- Add an Excel-like spreadsheet editor to a .NET MAUI app
- Open an XLSX or CSV workbook from a stream, an app-data file, or an HTTPS URL
- Save the current workbook as XLSX to a stream or file
- Read and write cell values, formulas, and ranges from code
- Apply number formats, styles, borders, and merged cells from code
- Add, rename, move, hide, activate, or delete worksheets
- Select ranges, freeze rows and columns, or toggle headers, gridlines, and the formula bar
- Undo, redo, copy, cut, and paste through code
- React to cell edits, worksheet changes, selection changes, and initialization failures
- Create a workbook from EJ2 workbook JSON
- Diagnose spreadsheet initialization, network, and platform problems

## Component Overview

**Syncfusion .NET MAUI Spreadsheet (SfSpreadsheet)** is a `ContentView` that hosts the EJ2 Spreadsheet engine inside a `HybridWebView`, wrapped by a native Syncfusion ribbon. It provides:
- **Ribbon and UI**: File, Home, Insert, Formula, Review, and View tabs, a formula bar, and worksheet tabs
- **Workbook API**: Worksheet add, delete, rename, move, activate, and hide; workbook JSON snapshots
- **Cell and range API**: Single-cell and rectangular range read and write, formulas, formatting, merge, borders
- **File API**: Open XLSX and CSV; `SaveAsAsync` writes XLSX; the ribbon File tab Save As offers XLSX and CSV
- **State and history**: Selection, frozen panes, calculation mode, undo, redo, clipboard
- **Result-based async API**: Every operation returns `SpreadsheetOperationResult` instead of throwing for expected failures

**Package:** `Syncfusion.Maui.Spreadsheet`
**Namespace:** `Syncfusion.Maui.Spreadsheet`
**Targets:** `net10.0` and `net11.0` for Android, iOS, Mac Catalyst, and Windows

**Critical constraints for generated code:**
- Check `result.Succeeded` and `result.Code` on every call; do not wrap calls in `try/catch` to detect expected failures.
- Single-cell and formula methods (`GetCellValueAsync`, `SetCellValueAsync`, `SetCellFormulaAsync`, and related) always address the **first** worksheet. Use range methods with a sheet-qualified address such as `Sheet2!A1:B2` for other sheets.
- The control needs network access to the Syncfusion CDN by default. There is no offline option.
- Only `.xlsx` and `.csv` open. The `SaveAsAsync` API writes `.xlsx`; users can save as `.xlsx` or `.csv` from the ribbon File tab Save As.
- Printing is a ribbon File tab command on every platform. Windows uses the EJ2 browser-based print preview panel; Android, iOS, and Mac Catalyst use native print.
- The public API has no methods for sorting, filtering, find and replace, conditional formatting, data validation, charts, images, comments, protection, column width, row height, or printing. Those exist only as ribbon commands for the user.
- Do not set `Content` on `SfSpreadsheet`, and do not import `Syncfusion.Maui.Spreadsheet.Models`; that namespace is a separate in-memory model that never reaches the grid.

## Documentation and Navigation Guide

### Getting Started and Installation
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- NuGet package installation (`Syncfusion.Maui.Spreadsheet`)
- Handler registration with `ConfigureSyncfusionCore()`
- XAML and C# control initialization
- Loading a packaged workbook
- Network, permission, and run steps

### XAML and C# Usage Patterns
📄 **Read:** [references/xaml-and-csharp-usage.md](references/xaml-and-csharp-usage.md)
- XAML namespace and bindable properties
- Code-behind initialization pattern
- MVVM binding with `SelectedRange`, `FrozenRows`, and `CanUndo`
- Complete page example

### Lifecycle and Initialization
📄 **Read:** [references/lifecycle-and-initialization.md](references/lifecycle-and-initialization.md)
- Automatic initialization on `Loaded`, and the `Initialized` event
- `IsInitialized`, `IsBusy`, `Capabilities`, `ResourceSettings`
- `ReloadAsync` and `DisposeAsync`
- Initialization and resource-load failures

### Operation Results and Error Codes
📄 **Read:** [references/operation-results.md](references/operation-results.md)
- `SpreadsheetOperationResult` and `SpreadsheetOperationResult<T>`
- When a call returns a failure and when it throws
- Failure code reference
- Cancellation behavior

### Workbook Operations
📄 **Read:** [references/workbook-operations.md](references/workbook-operations.md)
- `ReplaceWorkbookAsync` and `CreateWorkbookAsync` with EJ2 workbook JSON
- `GetWorkbookSnapshotAsync` and `WorkbookSnapshot`
- `Workbook` projection and dirty state

### Worksheet Operations
📄 **Read:** [references/worksheet-operations.md](references/worksheet-operations.md)
- Id-based worksheet methods
- Name-based methods
- `ActiveSheet` property
- Worksheet events

### Cell and Range Operations
📄 **Read:** [references/cell-and-range-operations.md](references/cell-and-range-operations.md)
- Single-cell read and write
- Range read and write
- `SpreadsheetValue` and value types
- Address forms, limits, and value rules

### Formatting
📄 **Read:** [references/formatting.md](references/formatting.md)
- `SetCellStyleAsync` with `SpreadsheetCellStyle`
- `SetNumberFormatAsync`, `MergeCellsAsync`, `UnmergeCellsAsync`
- `SetBordersAsync` and `ClearRangeAsync`

### Formulas and Calculation
📄 **Read:** [references/formulas-and-calculation.md](references/formulas-and-calculation.md)
- Set, read, evaluate, and clear formulas
- `CalculationOptions` property
- `CalculateSheetAsync` and `CalculateWorkbookAsync`

### File Import and Export
📄 **Read:** [references/file-import-export.md](references/file-import-export.md)
- `OpenAsync` overloads (stream, app-data path, HTTPS URL)
- `SaveAsAsync` to stream and file (XLSX)
- Supported formats and size limits
- Ribbon File tab commands (Save As to XLSX or CSV, Print)

### Selection and View
📄 **Read:** [references/selection-and-view.md](references/selection-and-view.md)
- `SelectRangeAsync`, `SelectedRange`, `ActiveCell`
- `ShowFormulaBar`, `ShowHeaders`, `ShowGridlines`
- `FrozenRows` and `FrozenColumns`
- Property write and rollback behavior

### Undo, Redo, and Clipboard
📄 **Read:** [references/undo-redo-and-clipboard.md](references/undo-redo-and-clipboard.md)
- `UndoAsync`, `RedoAsync`, `CanUndo`, `CanRedo`
- `CopyAsync`, `CutAsync`, `PasteAsync`
- `SpreadsheetPasteOption`

### Events
📄 **Read:** [references/events.md](references/events.md)
- Lifecycle events and failure events
- `CellValueChanged` and origin tracking
- Workbook, worksheet, and selection events
- `OperationFailed` for property writes

### Ribbon and Theming
📄 **Read:** [references/ribbon-and-theming.md](references/ribbon-and-theming.md)
- Ribbon tabs and commands available to users
- Which ribbon features have no public API
- Light and dark theme behavior
- Alt-key access

### Platform Considerations
📄 **Read:** [references/platform-considerations.md](references/platform-considerations.md)
- Supported platforms and minimum OS versions
- Android and iOS permissions and clipboard
- Save, print, and keyboard behavior by platform
- Network and CDN requirements

### Limitations and Unsupported Features
📄 **Read:** [references/limitations-and-unsupported-features.md](references/limitations-and-unsupported-features.md)
- What the public API does not expose
- EJ2 features that must not be promised
- Known behavior gaps

### Troubleshooting
📄 **Read:** [references/troubleshooting.md](references/troubleshooting.md)
- Blank or unresponsive control
- `NotInitialized`, `Busy`, and `CdnScriptFailed`
- Open and save failures
- Build and namespace problems
