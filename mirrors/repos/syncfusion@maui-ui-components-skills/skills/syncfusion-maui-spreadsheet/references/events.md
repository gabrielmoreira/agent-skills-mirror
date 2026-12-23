# Events

## Table of Contents
- [Event Summary](#event-summary)
- [Lifecycle and Failure Events](#lifecycle-and-failure-events)
- [CellValueChanged](#cellvaluechanged)
- [Workbook Events](#workbook-events)
- [Worksheet Events](#worksheet-events)
- [Selection Event](#selection-event)
- [OperationFailed](#operationfailed)
- [Handler Guidance](#handler-guidance)

## Event Summary

| Event | Args type | Raised when |
|---|---|---|
| `Initializing` | `EventArgs` | Initialization starts |
| `Initialized` | `EventArgs` | The host is ready |
| `InitializationFailed` | `SpreadsheetInitializationFailedEventArgs` | Initialization failed |
| `ResourceLoadFailed` | `SpreadsheetResourceLoadFailedEventArgs` | A script or style could not load |
| `HostProcessTerminated` | `EventArgs` | `ReloadAsync` is recreating the host |
| `CellValueChanged` | `CellValueChangedEventArgs` | A cell value changes |
| `WorkbookChanged` | `SpreadsheetWorkbookChangedEventArgs` | Workbook state is reported |
| `WorkbookReplaced` | `EventArgs` | The workbook was replaced |
| `WorksheetAdded`, `WorksheetRemoved`, `WorksheetRenamed`, `WorksheetMoved`, `WorksheetVisibilityChanged` | `SpreadsheetWorksheetChangedEventArgs` | The matching worksheet change |
| `ActiveWorksheetChanged` | `SpreadsheetActiveWorksheetChangedEventArgs` | The active sheet changes |
| `SelectedRangeChanged` | `SpreadsheetSelectedRangeChangedEventArgs` | The confirmed selection changes |
| `OperationFailed` | `SpreadsheetOperationFailedEventArgs` | A property write failed and rolled back |

## Lifecycle and Failure Events

```csharp
Spreadsheet.Initialized += (_, _) => Debug.WriteLine("Ready");
Spreadsheet.InitializationFailed += (_, e) => Debug.WriteLine($"{e.ErrorCode}: {e.Message}");
Spreadsheet.ResourceLoadFailed += (_, e) => Debug.WriteLine($"{e.ResourceType} {e.ResourceUri}: {e.ErrorMessage}");
```

See [lifecycle-and-initialization.md](lifecycle-and-initialization.md).

## CellValueChanged

`CellValueChangedEventArgs` members (all settable):

| Member | Type |
|---|---|
| `SheetIndex` | `int` (zero-based) |
| `CellAddress` | `string?` |
| `OldValue`, `NewValue` | `object?` |
| `CellType` | `SpreadsheetCellValueType` (of the new value) |
| `Origin` | `SpreadsheetChangeOrigin` |
| `CausalRequestId` | `string?` |

`SpreadsheetChangeOrigin`: `Api` (a public method call), `Host` (the engine), `User` (typing or another UI action).

```csharp
Spreadsheet.CellValueChanged += (_, e) =>
{
    if (e.Origin != SpreadsheetChangeOrigin.User) return;   // ignore changes you made yourself
    Debug.WriteLine($"{e.CellAddress}: {e.OldValue} -> {e.NewValue}");
};
```

Filtering on `Origin` prevents loops when the handler itself writes cells. `CausalRequestId` matches the `RequestId` of the result of the API call that caused the change.

## Workbook Events

`WorkbookChanged` carries `SpreadsheetWorkbookChangedEventArgs`:

| Member | Type |
|---|---|
| `Sheets` | `IReadOnlyList<SpreadsheetWorksheetInfo>` |
| `WorkbookJson` | `string` |
| `ActiveSheetIndex` | `int` |
| `IsDirty` | `bool` |
| `Origin` | `SpreadsheetChangeOrigin` |
| `CausalRequestId` | `string?` |
| `ChangeKind` | `string?` (host-reported kind) |
| `ChangedWorksheet` | `SpreadsheetWorksheetInfo?` |
| `PreviousIndex` | `int?` (for a move) |

`WorkbookReplaced` is raised after `ReplaceWorkbookAsync` or `CreateWorkbookAsync` succeeds. `WorkbookJson` can be large; avoid heavy work in the handler. See [workbook-operations.md](workbook-operations.md).

## Worksheet Events

`SpreadsheetWorksheetChangedEventArgs` has `Worksheet` (`SpreadsheetWorksheetInfo`: `Id`, `Name`, `Visible`).

`SpreadsheetActiveWorksheetChangedEventArgs`:

| Member | Type |
|---|---|
| `PreviousWorksheet` | `SpreadsheetWorksheetInfo?` (`null` on the first notification) |
| `CurrentWorksheet` | `SpreadsheetWorksheetInfo` |
| `PreviousIndex` | `int?` |
| `CurrentIndex` | `int` |

```csharp
Spreadsheet.ActiveWorksheetChanged += (_, e) =>
    TitleLabel.Text = e.CurrentWorksheet.Name;
```

## Selection Event

`SpreadsheetSelectedRangeChangedEventArgs` has `OldRange` (`string?`, `null` if none reported yet) and `NewRange` (`string?`). Both are sheet-qualified. The event fires once per distinct confirmed selection, including after `SelectRangeAsync`.

## OperationFailed

Raised after a bindable property write (`ActiveSheet`, `ShowFormulaBar`, `ShowHeaders`, `ShowGridlines`, `FrozenRows`, `FrozenColumns`, `CalculationOptions`, `SelectedRange`) failed and the value rolled back. `SpreadsheetOperationFailedEventArgs` has `MemberName` and `Result`. See [selection-and-view.md](selection-and-view.md).

## Handler Guidance

- Update UI from a handler through `MainThread.InvokeOnMainThreadAsync` if you are unsure of the calling thread.
- Unsubscribe in `Unloaded` or page disposal if the control outlives the page.
- `SpreadsheetWorkbookChangedEventArgs` and `SpreadsheetWorksheetChangedEventArgs` are the public workbook event types. `WorkbookChangedEventArgs` also exists in the namespace, but no `SfSpreadsheet` event uses it.
