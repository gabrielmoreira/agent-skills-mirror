# Limitations and Unsupported Features

## Table of Contents
- [Overview](#overview)
- [No Public API](#no-public-api)
- [Addressing Limits](#addressing-limits)
- [File Limits](#file-limits)
- [Control Limits](#control-limits)
- [Wrong Approaches to Avoid](#wrong-approaches-to-avoid)
- [Workarounds](#workarounds)

## Overview

The public surface of `SfSpreadsheet` is the member list in this skill. The engine (EJ2) has more features, and the ribbon exposes some of them to users, but they are not callable from C#. Do not promise or generate code for them.

## No Public API

| Feature | Status |
|---|---|
| Sorting, filtering | Ribbon only |
| Find and replace | Ribbon only |
| Conditional formatting | Ribbon only, or workbook JSON |
| Data validation | Workbook JSON only |
| Charts, images, hyperlinks | Ribbon only |
| Comments and notes | Ribbon only (`Capabilities` reports support flags only) |
| Sheet and workbook protection | Ribbon only, or workbook JSON |
| Column width, row height | Workbook JSON only |
| Printing | Ribbon only (File tab); Windows shows the EJ2 print preview panel, other platforms use native print |
| Insert or delete rows and columns | Not available |
| Named ranges, tables, pivot tables | Not available |
| Hiding the ribbon or customizing its commands | Not available |
| Localization of the ribbon | Not available |
| Reading a range's formulas on other sheets with single-cell methods | Use range methods with a sheet-qualified address |

## Addressing Limits

- Single-cell and formula methods address only the first worksheet and accept only plain `A1` addresses.
- Range methods accept at most 10,000 cells per call.
- Sheet names with an apostrophe cannot be addressed.
- Strings are limited to 32,767 characters; dates before the year 1900 cannot be written; error values cannot be written.

## File Limits

- Open: `.xlsx` and `.csv` only, 10 MiB maximum. `.xls` and `.xlsm` return `FEATURE_DISABLED`; `.xlsb` returns `UnsupportedFileType`.
- Save: `SaveAsAsync` writes XLSX only, 50 MiB maximum. The ribbon Save As also offers CSV; there is no CSV overload in the API. There is no PDF export through the API.
- Local `OpenAsync(string)` paths must be inside the app data directory.
- URL opens must be HTTPS, at most five redirects, 10 MiB, 30-second timeout.

## Control Limits

- The engine loads from the Syncfusion CDN at a pinned version (`35.1.40`); there is no offline mode and no version selection.
- One workbook per control. Use several controls for several workbooks.
- Control state (selection, freeze, calculation mode) is applied asynchronously; a failed write rolls back.
- `HostProcessTerminated` is raised only by `ReloadAsync`, not when the OS terminates the web view.
- Alt-key tab chords exist only on Windows and Mac Catalyst, and the Data tab chord does nothing.

## Wrong Approaches to Avoid

- Do not set `Content` on `SfSpreadsheet`.
- Do not import or use `Syncfusion.Maui.Spreadsheet.Models` (`Workbook`, `Sheet`, `Cell`, `Range`); it is a separate in-memory model that never reaches the grid, and its JSON differs from EJ2 JSON.
- Do not use `SpreadsheetWorkbookSource`; no method consumes it.
- Do not wrap expected failures in `try/catch`; check `Succeeded` and `Code`.
- Do not assume the README feature list (sorting, charts, protection) means API methods exist.

## Workarounds

| Need | Option |
|---|---|
| Column widths, row heights, validation, conditional formats, protection | Build the workbook JSON and call `ReplaceWorkbookAsync` ([workbook-operations.md](workbook-operations.md)) |
| Export other than XLSX | Save to a stream, then convert with another library in your app |
| Sort or filter from code | Read with `GetRangeValuesAsync`, sort in C#, write back with `SetRangeValuesAsync` |
| Large data sets | Write in chunks of at most 10,000 cells or load from JSON |
| Files outside app data | Use `OpenAsync(Stream, fileName)` |
