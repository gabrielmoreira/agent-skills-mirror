# Selection and View

## Table of Contents
- [Overview](#overview)
- [Members](#members)
- [Selection](#selection)
- [View Properties](#view-properties)
- [Freeze Panes](#freeze-panes)
- [Property Write and Rollback](#property-write-and-rollback)
- [Binding Example](#binding-example)

## Overview

Selection and view state live in the engine. The control mirrors them in two-way bindable properties. Writes are sent to the host asynchronously; the engine's confirmed value is reflected back.

## Members

| Member | Type | Access | Default |
|---|---|---|---|
| `SelectedRange` | `string?` | read/write | `null` until reported |
| `ActiveCell` | `string?` | read-only | `null` until reported |
| `ShowFormulaBar` | `bool` | read/write | `true` |
| `ShowHeaders` | `bool` | read/write | `true` |
| `ShowGridlines` | `bool` | read/write | `true` |
| `FrozenRows` | `int` | read/write | `0` |
| `FrozenColumns` | `int` | read/write | `0` |
| `SelectRangeAsync(string range, ct)` | method | | |

Each property has a matching `...Property` bindable property field, for example `SfSpreadsheet.FrozenRowsProperty`. `ActiveCell` is read-only; its field is `ActiveCellProperty`.

## Selection

```csharp
SpreadsheetOperationResult result = await Spreadsheet.SelectRangeAsync("B2:D10");
await Spreadsheet.SelectRangeAsync("Sheet2!A1");
```

- Accepts the same forms as range methods: `A1`, `A1:C5`, `Sheet2!A1:B2`, `'Sales Data'!A1`.
- Completes when the host has applied the selection.
- Failure codes: `NotInitialized`, `Disposed`, `InvalidRange`, `UnsupportedSheetName`, `SheetNotFound`, `Busy`, `Timeout`.
- A blank range throws `ArgumentException`.

`SelectedRange` is the sheet-qualified range confirmed by the engine (for example `Sheet1!B2:D10`). `ActiveCell` is the cell within it (for example `B2`). When the engine reports several ranges, the first is used.

```csharp
Spreadsheet.SelectedRangeChanged += (_, e) =>
    Debug.WriteLine($"{e.OldRange} -> {e.NewRange}");
```

Setting `SelectedRange` to a value that is not a valid range is rejected by property validation; setting it to `null` is ignored.

## View Properties

```csharp
Spreadsheet.ShowFormulaBar = false;
Spreadsheet.ShowHeaders = false;
Spreadsheet.ShowGridlines = false;
```

These toggle the formula bar, row and column headers, and gridlines. The same actions are available to users on the ribbon View tab.

## Freeze Panes

```csharp
Spreadsheet.FrozenRows = 1;
Spreadsheet.FrozenColumns = 2;
```

- A negative value throws `ArgumentException`.
- Setting one property sends both counts to the host, keeping the other at its current value.
- Values set before initialization are applied after the host is ready.

## Property Write and Rollback

For `ActiveSheet`, `ShowFormulaBar`, `ShowHeaders`, `ShowGridlines`, `FrozenRows`, `FrozenColumns`, `CalculationOptions`, and `SelectedRange`:

1. The new value is accepted locally.
2. The command is queued to the host, one at a time.
3. If it fails, the property rolls back to the last host-confirmed value and `OperationFailed` is raised once.

```csharp
Spreadsheet.OperationFailed += (_, e) =>
    Debug.WriteLine($"{e.MemberName} rolled back: {e.Result.Code}");
```

`SpreadsheetOperationFailedEventArgs` has `MemberName` (string) and `Result` (`SpreadsheetOperationResult`). Use `SelectRangeAsync` when you need the result directly.

## Binding Example

```xml
<spreadsheet:SfSpreadsheet x:Name="Spreadsheet"
                          ShowFormulaBar="{Binding ShowFormulaBar, Mode=TwoWay}"
                          FrozenRows="{Binding FrozenRows, Mode=TwoWay}"
                          SelectedRange="{Binding SelectedRange, Mode=TwoWay}" />
```

The `spreadsheet` prefix maps to `clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet`. See [xaml-and-csharp-usage.md](xaml-and-csharp-usage.md).
