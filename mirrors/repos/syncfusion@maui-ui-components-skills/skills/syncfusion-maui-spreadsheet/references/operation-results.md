# Operation Results and Error Codes

## Table of Contents
- [Result Types](#result-types)
- [Results Versus Exceptions](#results-versus-exceptions)
- [Usage Pattern](#usage-pattern)
- [Failure Codes](#failure-codes)
- [Cancellation](#cancellation)

## Result Types

Every async operation returns `SpreadsheetOperationResult` or `SpreadsheetOperationResult<T>`.

| Member | Meaning |
|---|---|
| `Succeeded` | `true` when the operation completed |
| `Code` | Stable failure code; `null` on success |
| `Message` | Fixed safe text; never contains workbook content or the caller's input |
| `RequestId` | Correlation id of the host request; may be `null` when the call never reached the host |
| `Value` | Only on `SpreadsheetOperationResult<T>`; the payload on success |

`Success(...)` and `Fail(code, message, requestId)` are public static factories, mainly useful in tests.

## Results Versus Exceptions

| Situation | Behavior |
|---|---|
| Expected failure (not initialized, invalid range, protected sheet, host error) | Returns a failed result |
| Invalid argument (null, blank, undefined enum, bad cell address, unsupported file extension) | Throws `ArgumentException`, `ArgumentNullException`, or `ArgumentOutOfRangeException` |
| Cancelled token | Throws `OperationCanceledException` |
| Control disposed | Returns `Disposed` |

Single-cell methods check disposal and initialization **before** validating the address, so a bad address before initialization returns `NotInitialized` rather than throwing.

## Usage Pattern

```csharp
SpreadsheetOperationResult<SpreadsheetValue?> read = await Spreadsheet.GetCellValueAsync("A1");
if (!read.Succeeded)
{
    switch (read.Code)
    {
        case "NotInitialized":
            // Retry after the Initialized event has been raised.
            break;
        default:
            StatusLabel.Text = $"{read.Code}: {read.Message}";
            break;
    }
    return;
}

string text = read.Value?.DisplayValue ?? "(empty)";
```

Use `Code` for program logic and `Message` for display.

## Failure Codes

Codes are plain strings.

| Group | Codes |
|---|---|
| State | `NotInitialized`, `NotReady`, `Disposed`, `Busy`, `Timeout`, `InitializationFailed`, `CdnScriptFailed`, `RestoreFailed` |
| Addressing | `InvalidRange`, `UnsupportedSheetName`, `RangeTooLarge`, `SheetNotFound`, `WorksheetNotFound`, `AmbiguousWorksheetName`, `SheetTabsUnavailable` |
| Values | `InvalidShape`, `UnsupportedValue`, `InvalidFormat` |
| Editing | `ReadOnly`, `Protected`, `OverlappingMerge`, `DataLoss` |
| History and clipboard | `NothingToUndo`, `NothingToRedo`, `ClipboardEmpty` |
| Workbook | `InvalidWorkbook`, `WorkbookExists` |
| Files | `FileTooLarge`, `UnsupportedFileType`, `FEATURE_DISABLED`, `OpenFailed`, `SaveFailed`, `InvalidResponse` |
| Generic | `HostError`, `InternalError`, `UnknownError` |

Single-cell and formula methods return `UnknownError` or `InternalError` for host failures and may carry the host's message. Range methods return normalized codes with a fixed message.

## Cancellation

Every async method takes `CancellationToken cancellationToken = default`. A cancelled token throws `OperationCanceledException`; a command whose token is already cancelled is never sent to the host.

```csharp
using CancellationTokenSource cts = new(TimeSpan.FromSeconds(10));
try
{
    SpreadsheetOperationResult result = await Spreadsheet.OpenAsync(new Uri("https://example.com/Sample.xlsx"), cts.Token);
}
catch (OperationCanceledException)
{
    // The caller cancelled.
}
```
