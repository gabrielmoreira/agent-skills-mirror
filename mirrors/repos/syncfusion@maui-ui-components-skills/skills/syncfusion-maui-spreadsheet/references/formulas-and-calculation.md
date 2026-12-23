# Formulas and Calculation

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Set a Formula](#set-a-formula)
- [Read a Formula and Its Result](#read-a-formula-and-its-result)
- [Clear a Formula](#clear-a-formula)
- [Formulas in Ranges](#formulas-in-ranges)
- [Calculation Mode](#calculation-mode)
- [Manual Calculation](#manual-calculation)
- [Notes](#notes)

## Overview

The EJ2 engine evaluates formulas. The single-cell formula methods address the **first** worksheet and accept plain `A1`-style addresses. For other sheets, write formulas through `SetRangeValuesAsync` with a sheet-qualified range.

## Method Summary

| Member | Returns |
|---|---|
| `SetCellFormulaAsync(string cellAddress, string formula, ct)` | `SpreadsheetOperationResult` |
| `GetCellFormulaAsync(string cellAddress, ct)` | `SpreadsheetOperationResult<string?>` |
| `GetCellFormulaResultAsync(string cellAddress, ct)` | `SpreadsheetOperationResult<SpreadsheetValue?>` |
| `ClearCellFormulaAsync(string cellAddress, ct)` | `SpreadsheetOperationResult` |
| `CalculationOptions` property | `CalculationOptions` (`Automatic`, `Manual`) |
| `CalculateSheetAsync(string sheetName, ct)` | `SpreadsheetOperationResult` |
| `CalculateWorkbookAsync(ct)` | `SpreadsheetOperationResult` |

## Set a Formula

```csharp
await Spreadsheet.SetRangeValuesAsync("A1:A3", [[10], [20], [30]]);
SpreadsheetOperationResult result = await Spreadsheet.SetCellFormulaAsync("A4", "=SUM(A1:A3)");
```

- A blank `formula` throws `ArgumentException`; an invalid address throws `ArgumentException` (after the disposed and initialization checks).
- `SetCellValueAsync("A4", "=SUM(A1:A3)")` also writes a formula, because a string beginning with `=` is treated as one.

## Read a Formula and Its Result

```csharp
SpreadsheetOperationResult<string?> formula = await Spreadsheet.GetCellFormulaAsync("A4");
SpreadsheetOperationResult<SpreadsheetValue?> calculated = await Spreadsheet.GetCellFormulaResultAsync("A4");
if (calculated.Succeeded)
{
    string text = calculated.Value?.DisplayValue ?? string.Empty;
}
```

`GetCellFormulaResultAsync` returns a `SpreadsheetValue` with `Value`, `DisplayValue`, and `CellType` (see [cell-and-range-operations.md](cell-and-range-operations.md)). Host failures come back as `UnknownError` or `InternalError`; a payload the control cannot read returns `InvalidResponse`.

## Clear a Formula

```csharp
await Spreadsheet.ClearCellFormulaAsync("A4");
```

## Formulas in Ranges

`GetRangeValuesAsync` reports a formula cell with the formula text in `Value`, the shown result in `DisplayValue`, and `CellType` of `Formula`. `SetRangeValuesAsync` accepts formula strings (leading `=`) and `SpreadsheetValue` items of type `Formula` whose `Value` is a string starting with `=`.

## Calculation Mode

`CalculationOptions` is a two-way bindable property.

```csharp
Spreadsheet.CalculationOptions = CalculationOptions.Manual;
```

| Value | Behavior |
|---|---|
| `Automatic` (default) | Formulas recalculate when dependent cells change |
| `Manual` | Formulas recalculate only on `CalculateSheetAsync`, `CalculateWorkbookAsync`, or the ribbon Formula tab |

- An undefined enum value throws `ArgumentException`.
- The write is applied asynchronously; a host rejection rolls the property back and raises `OperationFailed` ([events.md](events.md)).
- A value set before initialization is applied once the host is ready.

## Manual Calculation

```csharp
Spreadsheet.CalculationOptions = CalculationOptions.Manual;
await Spreadsheet.SetCellValueAsync("A1", 99);
await Spreadsheet.CalculateSheetAsync("Sheet1");   // one sheet, by name
await Spreadsheet.CalculateWorkbookAsync();        // every sheet
```

- Both calculate methods work in either mode.
- `CalculateSheetAsync` trims the name and matches case-insensitively; a blank name throws `ArgumentException`. Host failures include `NotReady`, `WorksheetNotFound`, `AmbiguousWorksheetName`, and `HostError`.
- `CalculateWorkbookAsync` can fail with `NotReady` while loading or `HostError`.

## Notes

- The available functions are those of the EJ2 calculation engine; the MAUI layer does not list or validate them.
- Error values (for example `#DIV/0!`) come back as `Error` cell types and cannot be written back with `SetRangeValuesAsync`.
- The ribbon Formula tab lets users insert functions and change the calculation mode; see [ribbon-and-theming.md](ribbon-and-theming.md).
