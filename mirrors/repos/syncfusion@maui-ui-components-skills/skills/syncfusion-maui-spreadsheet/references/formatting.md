# Formatting

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Cell Styles](#cell-styles)
- [Reading a Style](#reading-a-style)
- [Number Formats](#number-formats)
- [Merge and Unmerge](#merge-and-unmerge)
- [Borders](#borders)
- [Clearing](#clearing)
- [Not Available Through the API](#not-available-through-the-api)

## Overview

Formatting methods take a range (see [cell-and-range-operations.md](cell-and-range-operations.md) for address forms), apply as one undo step, and return `SpreadsheetOperationResult`. Common failure codes: `NotInitialized`, `Disposed`, `InvalidRange`, `UnsupportedSheetName`, `RangeTooLarge` (over 10,000 cells), `SheetNotFound`, `ReadOnly`, `Protected`, `Busy`.

## Method Summary

| Method | Purpose |
|---|---|
| `SetCellStyleAsync(string range, SpreadsheetCellStyle style, ct)` | Font, color, alignment, wrap |
| `GetCellStyleAsync(string cellAddress, ct)` | Read one cell's effective style |
| `SetNumberFormatAsync(string range, string format, ct)` | Number format code |
| `MergeCellsAsync(string range, ct)` | Merge two or more cells |
| `UnmergeCellsAsync(string range, ct)` | Split merged cells |
| `SetBordersAsync(string range, SpreadsheetBorderSides sides, Color color, ct)` | Thin solid borders |
| `ClearRangeAsync(string range, SpreadsheetClearOption option = All, ct)` | Clear contents, formats, or hyperlinks |

## Cell Styles

`SpreadsheetCellStyle` has `init`-only, nullable members. A `null` member leaves the existing value unchanged.

| Member | Type | Rule |
|---|---|---|
| `FontFamily` | `string?` | Not blank, at most 100 characters, no control characters |
| `FontSize` | `double?` | Greater than 0 and at most 409 |
| `Bold`, `Italic`, `Underline`, `Strikethrough` | `bool?` | |
| `TextColor`, `BackgroundColor` | `Color?` | Must be opaque (alpha 1) |
| `HorizontalAlignment` | `SpreadsheetHorizontalAlignment?` | `General`, `Left`, `Center`, `Right` |
| `VerticalAlignment` | `SpreadsheetVerticalAlignment?` | `Top`, `Center`, `Bottom` |
| `WrapText` | `bool?` | |

```csharp
SpreadsheetOperationResult result = await Spreadsheet.SetCellStyleAsync("A1:C1", new SpreadsheetCellStyle
{
    Bold = true,
    FontSize = 14,
    TextColor = Colors.White,
    BackgroundColor = Color.FromArgb("#1F4E79"),
    HorizontalAlignment = SpreadsheetHorizontalAlignment.Center
});
```

An invalid or empty style throws `ArgumentException` (no member set, bad font size, translucent color, undefined alignment); a null style throws `ArgumentNullException`. Values, formulas, number formats, borders, and conditional formatting are preserved.

## Reading a Style

```csharp
SpreadsheetOperationResult<SpreadsheetCellStyle> style = await Spreadsheet.GetCellStyleAsync("A1");
if (style.Succeeded)
{
    bool bold = style.Value!.Bold == true;
}
```

- Requires a single cell address (`InvalidRange` otherwise); a sheet-qualified address is accepted.
- Includes style inherited from row, column, and workbook defaults.
- Colors are `#RRGGBB`; a color the engine reports by name comes back as `null`.
- The engine has no explicit "general" alignment, so a cell without alignment reports `Left`.

## Number Formats

```csharp
await Spreadsheet.SetNumberFormatAsync("B2:B20", "$#,##0.00");
await Spreadsheet.SetNumberFormatAsync("C2:C20", "0.0%");
await Spreadsheet.SetNumberFormatAsync("D2:D20", "yyyy-mm-dd");
```

The code is passed to the engine unlocalized. Only structurally broken codes (unbalanced quotes or brackets, control characters, over 255 characters) return `InvalidFormat`. A blank format throws `ArgumentException`. Values and formulas are unchanged.

## Merge and Unmerge

```csharp
await Spreadsheet.MergeCellsAsync("A1:D1");
await Spreadsheet.UnmergeCellsAsync("A1:D1");
```

- `MergeCellsAsync` needs at least two cells (`InvalidRange` otherwise).
- It returns `OverlappingMerge` when the range touches an existing merge and `DataLoss` when a cell other than the top-left holds data.
- `UnmergeCellsAsync` succeeds without change when nothing is merged.

## Borders

`SpreadsheetBorderSides` is a `[Flags]` enum: `None`, `Left`, `Top`, `Right`, `Bottom`, `InsideHorizontal`, `InsideVertical`, `Outside`, `All`.

```csharp
await Spreadsheet.SetBordersAsync("A1:D10", SpreadsheetBorderSides.Outside, Colors.Black);
await Spreadsheet.SetBordersAsync("A1:D10",
    SpreadsheetBorderSides.InsideHorizontal | SpreadsheetBorderSides.InsideVertical, Colors.Gray);
```

- The line is thin and solid; style and weight cannot be chosen.
- `All` draws every cell edge and overrides the other flags.
- `None` or an undefined flag throws `ArgumentException`; a translucent color throws `ArgumentException`; a null color throws `ArgumentNullException`.
- Values, fills, and number formats are preserved.

## Clearing

`SpreadsheetClearOption`: `All` (default), `Contents`, `Formats`, `Hyperlinks`.

```csharp
await Spreadsheet.ClearRangeAsync("A2:D100", SpreadsheetClearOption.Contents);
```

- `Contents` keeps formatting.
- `Formats` keeps values and formulas.
- `Hyperlinks` keeps the displayed text.
- An undefined option throws `ArgumentOutOfRangeException`.

## Not Available Through the API

Column width, row height, conditional formatting, data validation, and border styles have no method. Set them through the workbook JSON ([workbook-operations.md](workbook-operations.md)) or let the user use the ribbon. See [limitations-and-unsupported-features.md](limitations-and-unsupported-features.md).
