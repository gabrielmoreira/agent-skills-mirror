# Lifecycle and Initialization

## Table of Contents
- [Overview](#overview)
- [Members](#members)
- [InitializeAsync](#initializeasync)
- [Initialization Failures](#initialization-failures)
- [ReloadAsync](#reloadasync)
- [DisposeAsync](#disposeasync)
- [Capabilities](#capabilities)
- [ResourceSettings](#resourcesettings)

## Overview

`SfSpreadsheet` creates a `HybridWebView` that runs the EJ2 Spreadsheet (pinned to version `35.1.40`). The control is ready only after the web host reports ready. The sequence is: `Loaded` fires, initialization starts inside the control, `Initializing` is raised, the host loads, `Initialized` is raised, and `IsInitialized` becomes `true`.

## Members

| Member | Type | Notes |
|---|---|---|
| `IsInitialized` | `bool` (read-only) | `true` after the host is ready |
| `IsBusy` | `bool` (read-only) | `true` while initialization runs |
| `Capabilities` | `SpreadsheetCapabilities` (read-only) | `SupportsNotes`, `SupportsThreadedComments`; empty until reported |
| `ResourceSettings` | `SpreadsheetResourceSettings` (read-only) | Script and theme URIs |
| `ReloadAsync(ct)` | `Task<SpreadsheetOperationResult>` | Recreates the host and restores the workbook |
| `DisposeAsync()` | `ValueTask` | Releases handlers |

Events: `Initializing`, `Initialized`, `InitializationFailed`, `ResourceLoadFailed`, `HostProcessTerminated`, `OperationFailed`.

## InitializeAsync

`InitializeAsync` is an API member that the control's `Loaded` handler already calls. Application code does not need to call it, and samples do not call it. Wait for the `Initialized` event instead.

- Starts automatically when the control loads.
- Returns success immediately when already initialized.
- Concurrent calls run one at a time.
- Returns `Disposed` after disposal.
- Cancelling the token throws `OperationCanceledException` and clears `IsBusy`.
- Property values set before initialization (for example `FrozenRows`) are applied after the host is ready.

## Initialization Failures

```csharp
Spreadsheet.InitializationFailed += (_, e) =>
    Debug.WriteLine($"Init failed: {e.ErrorCode} - {e.Message}");

Spreadsheet.ResourceLoadFailed += (_, e) =>
    Debug.WriteLine($"{e.ResourceType} failed: {e.ResourceUri} - {e.ErrorMessage}");
```

| Event args | Members |
|---|---|
| `SpreadsheetInitializationFailedEventArgs` | `ErrorCode`, `Message` |
| `SpreadsheetResourceLoadFailedEventArgs` | `ResourceType`, `ResourceUri`, `ErrorMessage` |

When the CDN script cannot be loaded, `ResourceLoadFailed` fires with `ResourceType = "script"` and `InitializationFailed` fires with code `CdnScriptFailed`. An exception thrown by the automatic initialization on `Loaded` is reported through `InitializationFailed` with code `InitializationFailed`.

## ReloadAsync

Use it to recover a host that stopped responding.

```csharp
SpreadsheetOperationResult result = await Spreadsheet.ReloadAsync();
```

- Returns `Disposed` when disposed and `Busy` while initialization is in progress.
- Sets `IsInitialized` to `false`, raises `HostProcessTerminated`, recreates the host, starts initialization, and restores the last committed workbook JSON.
- Fails with `NotReady` when no web view was ever attached.
- `HostProcessTerminated` is raised only by `ReloadAsync`, not when the operating system kills the web view. Treat it as "host is being recreated".

## DisposeAsync

```csharp
await Spreadsheet.DisposeAsync();
```

Idempotent. Pending calls end with `Disposed`, and every later async member returns `Disposed` without throwing.

## Capabilities

```csharp
if (Spreadsheet.Capabilities.SupportsNotes) { /* the engine reported notes support */ }
```

Both flags are `false` until the engine reports them at the end of initialization.

## ResourceSettings

`ResourceSettings` exposes `ScriptUri`, `ThemeUri`, and `DarkThemeUri` (all `init`-only) and the constant `SpreadsheetResourceSettings.PinnedVersion` (`"35.1.40"`). The instance is created by the control and cannot be replaced, so the properties cannot be changed after construction. Selecting a different engine version is not supported. The default URIs point to `https://cdn.syncfusion.com/ej2/35.1.40/` (`dist/ej2.min.js`, `tailwind3.css`, `tailwind3-dark.css`), and there is no offline path.
