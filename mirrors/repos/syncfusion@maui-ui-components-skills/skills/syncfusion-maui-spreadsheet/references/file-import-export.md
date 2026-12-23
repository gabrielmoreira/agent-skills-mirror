# File Import and Export

## Table of Contents
- [Overview](#overview)
- [Method Summary](#method-summary)
- [Supported Formats and Limits](#supported-formats-and-limits)
- [Open a Bundled Workbook](#open-a-bundled-workbook)
- [Open from an HTTPS URL](#open-from-an-https-url)
- [Open from the Ribbon File Tab](#open-from-the-ribbon-file-tab)
- [Save to a Stream](#save-to-a-stream)
- [Save to a File](#save-to-a-file)
- [Ribbon Save As](#ribbon-save-as)
- [Failure Codes](#failure-codes)

## Overview

Opening and saving go through the engine. `OpenAsync` replaces the current workbook only after a successful open. Initialization runs automatically when the control loads (`Loaded`), and `OpenAsync` starts it internally when it has not run yet, so samples do not call `InitializeAsync` before opening. A workbook opened before initialization is handed to the host with its start-up message and is built once.

## Method Summary

| Method | Purpose |
|---|---|
| `OpenAsync(Stream stream, string fileName, ct)` | Open from any readable stream; `fileName` supplies the extension |
| `OpenAsync(Uri documentUri, ct)` | Download and open from an HTTPS URL |
| `OpenAsync(string filePath, ct)` | Open a file that is a direct child of the app's private data directory, or an HTTPS URL string |
| `SaveAsAsync(Stream stream, ct)` | Write XLSX bytes to a writable stream |
| `SaveAsAsync(string filePath, ct)` | Write XLSX to a file |

The examples below use the stream and `Uri` overloads. The string overload is documented only in the table: a local path must be a direct child of `FileSystem.AppDataDirectory`, and files from other locations must use the stream overload.

## Supported Formats and Limits

| Item | Value |
|---|---|
| Open | `.xlsx`, `.csv` |
| Save through the API (`SaveAsAsync`) | `.xlsx` |
| Save through the ribbon File tab Save As | `.xlsx` and `.csv` |
| Open size limit | 10 MiB (`FileTooLarge`) |
| Save size limit | 50 MiB decoded (`FileTooLarge`) |

`.xls`, `.xlsm`, and `.xlsb` are accepted by the extension check but not opened: `.xlsb` returns `UnsupportedFileType`, and `.xls` and `.xlsm` return `FEATURE_DISABLED`. Any other extension throws `ArgumentException`.

## Open a Bundled Workbook

Store the workbook in the project at `Resources/Raw/Data/Sample.xlsx`. The project's `MauiAsset Include="Resources\Raw\**"` item already packages it, so it needs no extra `.csproj` entry. The asset is referenced as `Data/Sample.xlsx`, and the file name passed to `OpenAsync` includes the extension.

```csharp
using Stream stream = await FileSystem.OpenAppPackageFileAsync("Data/Sample.xlsx");
SpreadsheetOperationResult result = await Spreadsheet.OpenAsync(stream, "Sample.xlsx", CancellationToken.None);
```

- Use the app package reader for bundled assets. Packaged files are not regular files on Android.
- The caller keeps ownership of the stream; the `using` disposes it.
- Check `result.Succeeded` and `result.Code` when the open can fail (see [Failure Codes](#failure-codes)).

## Open from an HTTPS URL

```csharp
SpreadsheetOperationResult result = await Spreadsheet.OpenAsync(new Uri("https://example.com/files/Sales.xlsx"));
```

- The URL must be absolute HTTPS without user info (`ArgumentException` otherwise).
- Download limit is 10 MiB; the request times out after 30 seconds.
- Up to five HTTPS redirects are followed; a redirect to HTTP fails.
- The file name comes from `Content-Disposition` or the URL path and must end in a supported extension.
- Network and HTTP failures return `OpenFailed`.
- The URL is not sent to the engine.

the example above is taken from the `OpenAsync(Uri)` overload and the URL example in `maui/src/spreadsheet/README.md`.

## Open from the Ribbon File Tab

Users can open a workbook from the File tab. The built-in File tab has an Open command that shows a picker limited to `.xlsx` and `.csv` and the same 10 MiB limit, and it opens the file in the control. Apps do not need their own file picker for this.

## Save to a Stream

```csharp
await using MemoryStream stream = new();
SpreadsheetOperationResult result = await Spreadsheet.SaveAsAsync(stream);
if (result.Succeeded)
{
    byte[] xlsx = stream.ToArray();
}
```

The stream must be writable (`ArgumentException`). It is written from its current position and not closed. Nothing is written until the whole transfer has validated; a failed export returns `SaveFailed` or `InvalidResponse`.

## Save to a File

```csharp
string target = Path.Combine(FileSystem.AppDataDirectory, "Report.xlsx");
SpreadsheetOperationResult result = await Spreadsheet.SaveAsAsync(target);
```

The file is first written to a temporary file in the same directory and then atomically replaces the target. The directory must exist; otherwise the result is `SaveFailed`. A failure or cancellation leaves the target unchanged. Saving always writes XLSX content regardless of the file extension you give.

## Ribbon Save As

The File tab Save As offers **Microsoft Excel (.xlsx)** and **Comma-separated values (.csv)** and shows the platform save dialog. `SaveAsAsync` has no format parameter and always produces XLSX, so CSV export is a user action only. Print is also on the File tab: Windows uses the EJ2 browser-based print preview panel, and Android, iOS, and Mac Catalyst use the native print UI. See [platform-considerations.md](platform-considerations.md).

## Failure Codes

`NotInitialized`, `NotReady`, `Disposed`, `FileTooLarge`, `UnsupportedFileType`, `FEATURE_DISABLED`, `OpenFailed`, `SaveFailed`, `InvalidWorkbook`, `InvalidResponse`. See [operation-results.md](operation-results.md).
