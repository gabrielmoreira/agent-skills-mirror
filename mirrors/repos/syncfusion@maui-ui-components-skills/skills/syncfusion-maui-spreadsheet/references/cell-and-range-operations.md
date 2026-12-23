# Cell and Range Operations

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Address Forms](#address-forms)
- [Single-Cell Read and Write](#single-cell-read-and-write)
- [SpreadsheetValue](#spreadsheetvalue)
- [Range Read](#range-read)
- [Range Write](#range-write)
- [Supported Write Values](#supported-write-values)
- [Limits](#limits)

## Overview

Two method families exist:
- **Single-cell** (`GetCellValueAsync`, `SetCellValueAsync`): address only `A1`-style cells on the **first** worksheet.
- **Range** (`GetRangeValuesAsync`, `SetRangeValuesAsync`): accept ranges and sheet-qualified addresses; one request and one undo step per call.

## Method Summary

| Method | Returns |
|---|---|
| `GetCellValueAsync(string cellAddress, ct)` | `SpreadsheetOperationResult<SpreadsheetValue?>` |
| `SetCellValueAsync(string cellAddress, object? value, ct)` | `SpreadsheetOperationResult` |
| `GetRangeValuesAsync(string range, ct)` | `SpreadsheetOperationResult<IReadOnlyList<IReadOnlyList<SpreadsheetValue?>>>` |
| `SetRangeValuesAsync(string range, IReadOnlyList<IReadOnlyList<object?>> values, ct)` | `SpreadsheetOperationResult` |

## Address Forms

| Method family | Accepted forms |
|---|---|
| Single-cell | `A1`, `Z999`, `AA100` (letters then row number, case-insensitive). No sheet prefix, no colon |
| Range | `A1`, `A1:C10`, `Sheet2!A1:B2`, `'Sales Data'!A1:B2` |

- A plain sheet name uses letters, digits, underscore, and dot. Any other name needs single quotes.
- Reversed corners (`C10:A1`) are normalized.
- Rows go to 1,048,576 and columns to 16,384 (`XFD`).
- A sheet name that contains an apostrophe returns `UnsupportedSheetName`.
- A qualified range targets the named sheet (`SheetNotFound` when it does not exist). Always qualify the sheet when you do not want the engine's default sheet.

## Single-Cell Read and Write

```csharp
await Spreadsheet.SetCellValueAsync("A1", "Revenue");
await Spreadsheet.SetCellValueAsync("B1", 1250.75);
await Spreadsheet.SetCellValueAsync("C1", true);
await Spreadsheet.SetCellValueAsync("D1", new DateTime(2025, 1, 31));
await Spreadsheet.SetCellValueAsync("E1", "=B1*2");   // a string starting with "=" is a formula
await Spreadsheet.SetCellValueAsync("F1", null);      // clears the value

SpreadsheetOperationResult<SpreadsheetValue?> read = await Spreadsheet.GetCellValueAsync("B1");
if (read.Succeeded)
{
    SpreadsheetValue? value = read.Value;
    string shown = value?.DisplayValue ?? "(empty)";
}
```

- An invalid address throws `ArgumentException`, but only after the disposed and initialization checks, so before initialization the result is `NotInitialized`.
- Arbitrary custom objects are not serialized and return `InternalError`.
- Host failures return `UnknownError` or `InternalError`, and may carry the host message. Responses the control cannot parse return `InvalidResponse`.

## SpreadsheetValue

| Member | Type | Notes |
|---|---|---|
| `Value` | `object?` | Raw value; for formula cells the formula text (for example `=SUM(A1:A10)`); `null` for empty cells |
| `DisplayValue` | `string?` | Text as shown in the grid; for formulas the calculated result |
| `CellType` | `SpreadsheetCellValueType` | `Empty`, `Text`, `Number`, `Boolean`, `DateTime`, `Formula`, `Error` |

Read-back types: whole numbers arrive as `long`, other numbers as `double`, booleans as `bool`, dates as `DateTime`, text as `string`. Cast defensively:

```csharp
double total = Convert.ToDouble(value!.Value, CultureInfo.InvariantCulture);
```

## Range Read

```csharp
var result = await Spreadsheet.GetRangeValuesAsync("Sheet1!A1:C3");
if (result.Succeeded)
{
    IReadOnlyList<IReadOnlyList<SpreadsheetValue?>> rows = result.Value!;
    string topLeft = rows[0][0]?.DisplayValue ?? string.Empty;
}
```

- The result is row-major: `rows[row][column]`, sized exactly to the range.
- Blank cells are reported with `CellType == Empty`.
- Formula cells report the formula text in `Value` and the shown result in `DisplayValue`.
- A cell with a date or time format is returned as `DateTime`.
- Error text such as `#DIV/0!` in a non-formula cell is `Error`.
- The call adds no undo entry and does not change the selection.

## Range Write

```csharp
IReadOnlyList<IReadOnlyList<object?>> values =
[
    ["Item", "Qty", "Price"],
    ["Pen", 10, 1.5],
    ["Book", 3, 12.0]
];
SpreadsheetOperationResult result = await Spreadsheet.SetRangeValuesAsync("A1:C3", values);
if (!result.Succeeded && result.Code == "InvalidShape")
{
    // values dimensions do not equal the range dimensions
}
```

- `values` must match the range dimensions exactly. Nothing is truncated or extended (`InvalidShape`).
- The whole write is one undo step.
- A null `values` or a null row throws `ArgumentNullException`; a blank `range` throws `ArgumentException`.

## Supported Write Values

| Value | Result |
|---|---|
| `null`, `DBNull` | Blank cell |
| `string` (up to 32,767 characters) | Text; a leading `=` makes it a formula. Text that looks like a number or date stays text |
| `bool` | Boolean |
| `sbyte`, `byte`, `short`, `ushort`, `int`, `uint`, `long`, `ulong`, `float`, `double`, `decimal` | Number (`float` and `double` must be finite) |
| `DateTime`, `DateTimeOffset`, `DateOnly` | Date; year must be 1900 or later. `DateOnly` gets a date format when the cell has none |
| `SpreadsheetValue` of type `Empty`, `Text`, `Number`, `Boolean`, `DateTime`, `Formula` | Written as its inner value; `Formula` must hold text starting with `=` |

Error values cannot be written. Anything else returns `UnsupportedValue`.

## Limits

| Limit | Value |
|---|---|
| Cells per range call | 10,000 (`RangeTooLarge`) |
| Text length | 32,767 characters (`UnsupportedValue`) |

Range failure codes: `NotInitialized`, `Disposed`, `InvalidRange`, `UnsupportedSheetName`, `RangeTooLarge`, `InvalidShape`, `UnsupportedValue`, `SheetNotFound`, `ReadOnly`, `Protected`, `Busy`, and host errors. See [operation-results.md](operation-results.md).

For bulk data larger than 10,000 cells, write in several calls or create the workbook from JSON ([workbook-operations.md](workbook-operations.md)).
