# Undo, Redo, and Clipboard

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Undo and Redo](#undo-and-redo)
- [CanUndo and CanRedo](#canundo-and-canredo)
- [Copy and Cut](#copy-and-cut)
- [Paste](#paste)
- [SpreadsheetPasteOption](#spreadsheetpasteoption)
- [Notes](#notes)

## Overview

History and clipboard use the same engine state as the ribbon Undo, Redo, Copy, Cut, and Paste buttons. API edits (`SetRangeValuesAsync`, `SetCellStyleAsync`, and so on) are recorded as undo steps.

## Method Summary

| Member | Returns |
|---|---|
| `UndoAsync(ct)` | `SpreadsheetOperationResult` |
| `RedoAsync(ct)` | `SpreadsheetOperationResult` |
| `CanUndo`, `CanRedo` | `bool` (read-only bindable) |
| `CopyAsync(string? range = null, ct)` | `SpreadsheetOperationResult` |
| `CutAsync(string? range = null, ct)` | `SpreadsheetOperationResult` |
| `PasteAsync(ct)` | `SpreadsheetOperationResult` |
| `PasteAsync(string targetCell, SpreadsheetPasteOption option = All, ct)` | `SpreadsheetOperationResult` |

## Undo and Redo

```csharp
SpreadsheetOperationResult undo = await Spreadsheet.UndoAsync();
if (!undo.Succeeded && undo.Code == "NothingToUndo")
{
    // nothing to do; not an exception
}

await Spreadsheet.RedoAsync();   // NothingToRedo when empty
```

Other failure codes: `NotInitialized`, `Disposed`, `Busy`, `Timeout`, and host errors.

## CanUndo and CanRedo

Both are read-only bindable properties kept in sync with the engine, useful for enabling buttons.

```xml
<Button Text="Undo" IsEnabled="{Binding Source={x:Reference Spreadsheet}, Path=CanUndo}"
        Clicked="OnUndoClicked" />
```

They are `false` until the engine reports history state.

## Copy and Cut

```csharp
await Spreadsheet.CopyAsync("A1:B5");   // a specific range
await Spreadsheet.CutAsync();           // the current selection
```

- A `null` range uses the current selection.
- Neither call changes the selection; copy adds no undo entry.
- A cut clears its source when the content is pasted.
- `CutAsync` can also fail with `ReadOnly` or `Protected`.
- Failure codes: `InvalidRange`, `UnsupportedSheetName`, `RangeTooLarge`, `SheetNotFound`, `Busy`, and host errors.

## Paste

```csharp
await Spreadsheet.PasteAsync();                                  // into the current selection
await Spreadsheet.PasteAsync("D1");                              // at a target cell, all content
await Spreadsheet.PasteAsync("Sheet2!A1", SpreadsheetPasteOption.Values);
```

- `targetCell` must be a single cell (`A1`, `Sheet2!A1`, `'Sales Data'!A1`); the selection is not changed.
- One undo step per paste.
- Failure codes: `ClipboardEmpty`, `ReadOnly`, `Protected`, `InvalidRange`, `UnsupportedSheetName`, `SheetNotFound`, `RangeTooLarge`, `Busy`, and host errors.
- A blank `targetCell` throws `ArgumentException`; an undefined option throws `ArgumentOutOfRangeException`.

## SpreadsheetPasteOption

| Value | Pastes |
|---|---|
| `All` | Values, formulas, and formats |
| `Values` | Calculated values only; formulas become results |
| `Formats` | Formats only |
| `Formulas` | Values and formulas; the target keeps its own formats (the engine has no separate formulas-only mode) |

## Notes

- The paste source is the engine's internal clipboard from the earlier `CopyAsync` or `CutAsync` (or a user copy). On Android and iOS, clipboard text exchange with the system clipboard goes through a mobile clipboard menu; see [platform-considerations.md](platform-considerations.md).
- A cancelled token throws `OperationCanceledException`.
