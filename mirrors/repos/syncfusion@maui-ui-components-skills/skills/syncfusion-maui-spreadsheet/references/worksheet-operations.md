# Worksheet Operations

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Id-Based Methods](#id-based-methods)
- [Name-Based Methods](#name-based-methods)
- [ActiveSheet Property](#activesheet-property)
- [Reading the Worksheet List](#reading-the-worksheet-list)
- [Worksheet Events](#worksheet-events)
- [Notes](#notes)

## Overview

Worksheets are identified by a stable `Id` (`SpreadsheetWorksheetInfo.Id`) that survives renames and moves. Two method families exist: id-based (`...WorksheetAsync`) and name-based (`...SheetAsync`). All return `SpreadsheetOperationResult`. Both families return `NotInitialized` before the control is ready.

`SpreadsheetWorksheetInfo` is `record(string Id, string Name, bool Visible)`.

## Method Summary

| Method | Purpose |
|---|---|
| `AddWorksheetAsync(string name, int? index = null, ct)` | Add a worksheet at an index, or at the end |
| `DeleteWorksheetAsync(string id, ct)` | Delete by id |
| `RenameWorksheetAsync(string id, string name, ct)` | Rename by id |
| `MoveWorksheetAsync(string id, int targetIndex, ct)` | Move to a zero-based index |
| `ActivateWorksheetAsync(string id, ct)` | Make a worksheet active |
| `SetWorksheetVisibilityAsync(string id, bool visible, ct)` | Hide or show |
| `SetActiveSheetAsync(string sheetName, ct)` | Activate by name; unhides the sheet unless workbook protection prevents it |
| `AddSheetAsync(ct)` | Add a sheet with the engine's default name and position |
| `AddSheetAsync(string name, int index, ct)` | Add a named sheet at a zero-based position |
| `RemoveSheetAsync(string sheetName, ct)` | Remove by name |

## Id-Based Methods

Get ids from `Workbook.Sheets` or `GetWorkbookSnapshotAsync()`.

```csharp
SpreadsheetOperationResult add = await Spreadsheet.AddWorksheetAsync("Summary", index: 0);

SpreadsheetWorksheetInfo first = Spreadsheet.Workbook!.Sheets[0];
await Spreadsheet.RenameWorksheetAsync(first.Id, "Q1 Sales");
await Spreadsheet.MoveWorksheetAsync(first.Id, 2);
await Spreadsheet.SetWorksheetVisibilityAsync(first.Id, visible: false);
await Spreadsheet.ActivateWorksheetAsync(first.Id);
await Spreadsheet.DeleteWorksheetAsync(first.Id);
```

Argument rules (these throw instead of returning a failure):
- `AddWorksheetAsync`: `name` blank throws `ArgumentException`; `index` below 0 or above the current sheet count throws `ArgumentOutOfRangeException`.
- `RenameWorksheetAsync`: `id` or `name` blank throws `ArgumentException`.
- `MoveWorksheetAsync`: negative `targetIndex` throws `ArgumentOutOfRangeException`.
- Every id-based method throws `ArgumentException` for a blank `id`.

Whether the engine accepts a name (duplicates, invalid characters) or an index is decided by the host; a rejection comes back as a failed result.

## Name-Based Methods

```csharp
await Spreadsheet.SetActiveSheetAsync("Sheet2");
await Spreadsheet.AddSheetAsync();
await Spreadsheet.AddSheetAsync("Archive", 1);
await Spreadsheet.RemoveSheetAsync("Archive");
```

- Names are trimmed and matched case-insensitively.
- A blank name throws `ArgumentException`.
- Host failures include `NotReady`, `WorksheetNotFound`, `AmbiguousWorksheetName`, `SheetTabsUnavailable`, and `HostError`. Failure messages do not echo the supplied name.
- `AddSheetAsync(name, index)` does not validate its arguments in C#; the engine does.

## ActiveSheet Property

`ActiveSheet` is a two-way bindable property of type `SpreadsheetWorksheetInfo?`.

```csharp
SpreadsheetWorksheetInfo? current = Spreadsheet.ActiveSheet;
Spreadsheet.ActiveSheet = Spreadsheet.Workbook!.Sheets[1];
```

- Setting `null` throws `ArgumentNullException`.
- The write is sent to the host asynchronously. If the host rejects it, the property rolls back and `OperationFailed` is raised. See [events.md](events.md).
- A value set before initialization is applied after the host is ready.

## Reading the Worksheet List

```csharp
foreach (SpreadsheetWorksheetInfo sheet in Spreadsheet.Workbook?.Sheets ?? [])
{
    Debug.WriteLine($"{sheet.Id} {sheet.Name} visible={sheet.Visible}");
}
```

`Workbook` is `null` until the engine reports the first workbook. See [workbook-operations.md](workbook-operations.md).

## Worksheet Events

| Event | Args |
|---|---|
| `WorksheetAdded` | `SpreadsheetWorksheetChangedEventArgs` (`Worksheet`) |
| `WorksheetRemoved` | `SpreadsheetWorksheetChangedEventArgs` |
| `WorksheetRenamed` | `SpreadsheetWorksheetChangedEventArgs` |
| `WorksheetMoved` | `SpreadsheetWorksheetChangedEventArgs` |
| `WorksheetVisibilityChanged` | `SpreadsheetWorksheetChangedEventArgs` |
| `ActiveWorksheetChanged` | `SpreadsheetActiveWorksheetChangedEventArgs` |

Details are in [events.md](events.md).

## Notes

- Single-cell and formula methods always address the first worksheet. Use range methods with a sheet-qualified address for other sheets (see [cell-and-range-operations.md](cell-and-range-operations.md)).
- Sheet names containing an apostrophe cannot be used in range addresses (`UnsupportedSheetName`).
- Users can also manage sheets from the sheet tabs; subscribe to the worksheet events to track those changes.
