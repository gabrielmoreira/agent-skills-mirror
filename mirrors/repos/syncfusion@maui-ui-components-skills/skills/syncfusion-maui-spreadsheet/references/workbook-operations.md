# Workbook Operations

## Table of Contents
- [Overview](#overview)
- [Workbook Types](#workbook-types)
- [Create or Replace a Workbook from JSON](#create-or-replace-a-workbook-from-json)
- [Workbook JSON Shape](#workbook-json-shape)
- [Get a Snapshot](#get-a-snapshot)
- [Workbook and WorkbookSnapshot Properties](#workbook-and-workbooksnapshot-properties)
- [Workbook Events](#workbook-events)
- [Notes](#notes)

## Overview

The workbook lives in the EJ2 engine. The control exposes it as an EJ2 workbook JSON string and as lightweight projections of the worksheet list. To load an Excel or CSV file, see [file-import-export.md](file-import-export.md).

## Workbook Types

| Type | Shape |
|---|---|
| `SpreadsheetWorksheetInfo` | `record(string Id, string Name, bool Visible)`; `Id` is stable across renames and moves |
| `SpreadsheetWorkbookSnapshot` | `record(string Json, IReadOnlyList<SpreadsheetWorksheetInfo> Sheets, int ActiveSheetIndex, bool IsDirty)` |
| `SpreadsheetWorkbook` | Read-only: `Sheets`, `ActiveSheet`, `IsDirty` |
| `SpreadsheetWorkbookChangedEventArgs` | `Sheets`, `WorkbookJson`, `ActiveSheetIndex`, `IsDirty`, `Origin`, `CausalRequestId`, `ChangeKind`, `ChangedWorksheet`, `PreviousIndex` |
| `SpreadsheetChangeOrigin` | `Api`, `Host`, `User` |

## Create or Replace a Workbook from JSON

| Method | Behavior |
|---|---|
| `ReplaceWorkbookAsync(string json, ct)` | Replaces the workbook; initializes the control first when needed |
| `CreateWorkbookAsync(string json, ct)` | Loads JSON only when no workbook has been reported yet; otherwise fails with `WorkbookExists` |

```csharp
string json = """
{
  "activeSheetIndex": 0,
  "sheets": [
    {
      "name": "Budget",
      "rows": [
        { "index": 0, "cells": [ { "index": 0, "value": "Item" }, { "index": 1, "value": "Cost" } ] },
        { "index": 1, "cells": [ { "index": 0, "value": "Rent" }, { "index": 1, "value": 1200 } ] },
        { "index": 2, "cells": [ { "index": 0, "value": "Total" }, { "index": 1, "formula": "=SUM(B2:B2)" } ] }
      ],
      "columns": [ { "index": 0, "width": 140 }, { "index": 1, "width": 100 } ]
    }
  ]
}
""";

SpreadsheetOperationResult result = await Spreadsheet.ReplaceWorkbookAsync(json);
if (!result.Succeeded)
{
    // InvalidWorkbook, Disposed, NotInitialized, host errors
}
```

Rules:
- `ReplaceWorkbookAsync` throws `ArgumentException` for null, empty, or whitespace JSON.
- It returns `InvalidWorkbook` when the JSON does not parse, the root is not an object, or `sheets` is missing, not an array, or empty.
- Calling it before initialization hands the JSON to the host start-up message, so the engine renders once. Call it before the page loads to avoid a flash of an empty sheet.
- `WorkbookReplaced` is raised after success.

## Workbook JSON Shape

The JSON is EJ2 Spreadsheet workbook data passed through unchanged. The verified sample builder (`SpreadsheetWorkbooks.cs` in the sample browser) uses:

| Level | Keys used by the samples |
|---|---|
| Workbook | `activeSheetIndex`, `sheets`, `filterCollection` |
| Sheet | `name`, `showGridLines`, `rows`, `columns`, `conditionalFormats`, `frozenRows`, `frozenColumns`, `isProtected`, `protectSettings` |
| Row | `index`, `cells`, `height`, `customHeight` |
| Cell | `index`, `value`, `formula`, `format`, `style`, `colSpan`, `rowSpan`, `wrap`, `isLocked`, `validation` |
| Column | `index`, `width` |

Use the JSON route for features with no method API, such as column widths, row heights, conditional formats, and data validation. Only keys that the EJ2 engine accepts apply; the MAUI layer does not validate them. The model in `Syncfusion.Maui.Spreadsheet.Models` produces a different JSON shape and must not be passed here.

## Get a Snapshot

```csharp
SpreadsheetOperationResult<SpreadsheetWorkbookSnapshot> result = await Spreadsheet.GetWorkbookSnapshotAsync();
if (result.Succeeded)
{
    SpreadsheetWorkbookSnapshot snapshot = result.Value!;
    SpreadsheetWorksheetInfo active = snapshot.Sheets[snapshot.ActiveSheetIndex];
    string workbookJson = snapshot.Json;
    bool unsaved = snapshot.IsDirty;
}
```

Returns `NotInitialized` before initialization.

## Workbook and WorkbookSnapshot Properties

| Property | Type | Notes |
|---|---|---|
| `Workbook` | `SpreadsheetWorkbook?` | Immutable projection of the sheets reported by the engine; `null` until reported |
| `WorkbookSnapshot` | `SpreadsheetWorkbookSnapshot?` | Last state reported by the host, without a round trip |

## Workbook Events

`WorkbookChanged` (`SpreadsheetWorkbookChangedEventArgs`) and `WorkbookReplaced`. See [events.md](events.md).

## Notes

- `SfSpreadsheet.Workbook` is not the `Models.Workbook` class.
- `SpreadsheetWorkbookSource` is a public record with a `Json` member; no public method consumes it, so do not use it.
- JSON-created workbooks can be saved to XLSX with `SaveAsAsync`.
