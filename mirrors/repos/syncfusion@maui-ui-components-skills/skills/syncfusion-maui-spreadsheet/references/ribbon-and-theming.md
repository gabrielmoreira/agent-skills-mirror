# Ribbon and Theming

## Table of Contents
- [Overview](#overview)
- [Ribbon Tabs](#ribbon-tabs)
- [Features With No Public API](#features-with-no-public-api)
- [Ribbon Configuration](#ribbon-configuration)
- [Theming](#theming)
- [Alt-Key Access](#alt-key-access)

## Overview

`SfSpreadsheet` shows a native Syncfusion ribbon (`Syncfusion.Maui.Ribbon`) above the EJ2 grid. The ribbon, formula bar, and sheet tabs are part of the control. The ribbon follows the engine state: items enable, disable, and update as the selection changes, and they are disabled while the control is reloading or failed to initialize.

## Ribbon Tabs

Six tabs exist, in this order: **File**, **Home**, **Insert**, **Formula**, **Review**, **View**. Home is selected at start. There is no Data tab.

| Tab | Commands available to the user (from the control's command set) |
|---|---|
| File | New, Open, Save As, Print |
| Home | Undo, Redo, Copy, Cut, Paste, font family and size, bold, italic, underline, strikethrough, font and fill color, borders, horizontal and vertical alignment, wrap, merge and unmerge, number format, conditional formatting apply and clear, clear, sort, filter (apply, clear, reapply), find and replace |
| Insert | Link, image, comment, chart |
| Formula | Insert function, calculation mode, calculate sheet, calculate workbook |
| Review | Comments (new, delete, previous, next, show), notes (new, previous, next, show all), protect sheet, protect workbook |
| View | Formula bar, headers, gridlines, freeze panes, freeze rows, freeze columns |

The tab headers are fixed English strings; there is no localization resource.

## Features With No Public API

The following are ribbon-only. The user can run them, but code cannot:

- Sort, filter, find and replace
- Conditional formatting
- Insert image, chart, link, comment, or note
- Protect sheet or workbook
- Print

The File, Home, Insert, Formula, Review, and View tabs also include commands that call the same engine paths as the API (for example number format, merge, clear, undo, redo, freeze, formula bar). For these, prefer the API from code.

## Ribbon Configuration

There is no public property to hide the ribbon, remove tabs or commands, add custom commands, change tab headers, or minimize it. Do not generate code that accesses the ribbon object; it is internal. To limit what users can do, protect content through the workbook JSON (`isProtected`, `protectSettings`) before loading, see [workbook-operations.md](workbook-operations.md).

## Theming

The control follows the app theme (`Application.Current.RequestedTheme`). When the system or `UserAppTheme` changes between light and dark, the control switches the engine stylesheet.

```csharp
Application.Current!.UserAppTheme = AppTheme.Dark;
```

| Theme | Engine stylesheet |
|---|---|
| Light | `https://cdn.syncfusion.com/ej2/35.1.40/tailwind3.css` |
| Dark | `https://cdn.syncfusion.com/ej2/35.1.40/tailwind3-dark.css` |

These URIs are `SpreadsheetResourceSettings.ThemeUri` and `DarkThemeUri`. The settings instance is created by the control and cannot be replaced, so custom engine themes are not supported. Changing the theme does not change the selected ribbon tab or the workbook.

## Alt-Key Access

On Windows and Mac Catalyst the control selects ribbon tabs with Alt plus a letter:

| Chord | Tab |
|---|---|
| Alt+F | File |
| Alt+H | Home |
| Alt+N | Insert |
| Alt+M | Formula |
| Alt+R | Review |
| Alt+W | View |

Alt+A maps to a Data tab, which does not exist, so it does nothing. The chord applies only when Alt is the sole modifier and the control has focus. No keyboard handling is added on Android and iOS. There is no API to remap or disable the chords.
