# Troubleshooting

## Table of Contents
- [Blank or Unresponsive Control](#blank-or-unresponsive-control)
- [NotInitialized](#notinitialized)
- [Busy](#busy)
- [CdnScriptFailed](#cdnscriptfailed)
- [Open Failures](#open-failures)
- [Save Failures](#save-failures)
- [Cell and Range Failures](#cell-and-range-failures)
- [Property Values Revert](#property-values-revert)
- [Build and Namespace Problems](#build-and-namespace-problems)
- [Diagnostic Snippet](#diagnostic-snippet)

## Blank or Unresponsive Control

| Check | Fix |
|---|---|
| `ConfigureSyncfusionCore()` missing | Call it on the `MauiAppBuilder` in `MauiProgram.cs` |
| No network or blocked CDN | Allow `https://cdn.syncfusion.com`; on Android add the `INTERNET` permission |
| Control has no size | Give the control a height, or place it in a `Grid` row that expands |
| Initialization error | Subscribe to `InitializationFailed` and `ResourceLoadFailed` |
| Host stopped responding | Call `ReloadAsync()` |
| Windows | WebView2 runtime installed |

## NotInitialized

The operation ran before the host was ready. The control initializes itself on `Loaded`; make the call after `Initialized` is raised (or check `IsInitialized`). Property writes made before initialization are queued, but method calls are not.

```csharp
Spreadsheet.Initialized += async (_, _) => await Spreadsheet.SetCellValueAsync("A1", "Hello");
```

## Busy

`Busy` means the host is occupied (for example initialization is in progress, or another command is running). Retry after a short delay; do not loop tightly.

## CdnScriptFailed

The EJ2 script could not be downloaded. `ResourceLoadFailed` reports `ResourceType`, `ResourceUri`, and `ErrorMessage`. Check connectivity, proxies, and firewall rules for `cdn.syncfusion.com`. Then call `ReloadAsync()`. There is no offline alternative.

## Open Failures

| Code or exception | Cause |
|---|---|
| `FileTooLarge` | More than 10 MiB |
| `UnsupportedFileType` | `.xlsb` |
| `FEATURE_DISABLED` | `.xls` or `.xlsm`; only `.xlsx` and `.csv` open |
| `ArgumentException` (extension) | Extension is not a workbook type |
| `ArgumentException` (path) | Local path is outside `FileSystem.AppDataDirectory`; use the stream overload |
| `FileNotFoundException` | The app-data file does not exist |
| `InvalidWorkbook` | Corrupt or empty file |
| `OpenFailed` | Local read error, HTTP error, redirect to HTTP, timeout |

## Save Failures

| Code | Cause |
|---|---|
| `NotInitialized` | Control not ready |
| `SaveFailed` | Export or file write error; the target directory must exist |
| `InvalidResponse` | Transfer from the host was invalid |
| `FileTooLarge` | Workbook larger than 50 MiB |

`SaveAsAsync` throws `ArgumentException` for a stream that cannot be written.

## Cell and Range Failures

| Code | Fix |
|---|---|
| `InvalidRange` | Use `A1`, `A1:C5`, or `Sheet2!A1:B2`; a single-cell call needs one cell |
| `InvalidShape` | `values` rows and columns must equal the range |
| `UnsupportedValue` | Value type, string over 32,767 characters, date before 1900, error value |
| `RangeTooLarge` | Split into calls of at most 10,000 cells |
| `UnsupportedSheetName` | Sheet name contains an apostrophe |
| `SheetNotFound` | Check the sheet name |
| `Protected`, `ReadOnly` | The sheet is protected or read-only |
| `OverlappingMerge`, `DataLoss` | Merge conflicts; clear the cells first |
| Single-cell call writes to the wrong sheet | Single-cell methods use the first sheet; use range methods with `Sheet2!A1` |

## Property Values Revert

A property such as `FrozenRows` that snaps back was rejected by the host. Handle `OperationFailed` to see `MemberName` and `Result.Code`.

## Build and Namespace Problems

| Symptom | Fix |
|---|---|
| `SfSpreadsheet` not found | Add `using Syncfusion.Maui.Spreadsheet;` and the `Syncfusion.Maui.Spreadsheet` NuGet package |
| Ambiguity with `Workbook`, `Sheet`, `Cell`, `Range` | Remove `using Syncfusion.Maui.Spreadsheet.Models;` |
| XAML does not resolve the control | `xmlns:spreadsheet="clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet"` |
| Trial license banner | Register the license key; see the `syncfusion-maui-licensing` skill |
| Target framework error | Use `net10.0` or `net11.0` platform targets |

## Diagnostic Snippet

```csharp
void Log(SpreadsheetOperationResult r, string step) =>
    Debug.WriteLine($"{step}: ok={r.Succeeded} code={r.Code} request={r.RequestId} message={r.Message}");

Spreadsheet.InitializationFailed += (_, e) => Debug.WriteLine($"init: {e.ErrorCode} {e.Message}");
Spreadsheet.ResourceLoadFailed += (_, e) => Debug.WriteLine($"resource: {e.ResourceUri} {e.ErrorMessage}");
Spreadsheet.Initialized += (_, _) => Debug.WriteLine("initialized");
```

Never log workbook content; result messages are fixed text and safe to log.
