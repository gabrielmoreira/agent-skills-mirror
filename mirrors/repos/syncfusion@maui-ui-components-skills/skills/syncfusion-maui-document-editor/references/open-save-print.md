# Open, Save, and Print Documents in the .NET MAUI Document Editor

This reference covers creating, opening, saving, and printing documents, along with the name, unsaved-change, and read-only properties and the open events.

## Table of Contents

- [Supported file formats](#supported-file-formats)
- [Create a new document](#create-a-new-document)
- [Open a document](#open-a-document)
- [Save a document](#save-a-document)
- [Document events](#document-events)
- [Document name](#document-name)
- [Unsaved changes](#unsaved-changes)
- [Read-only mode](#read-only-mode)
- [Print the document](#print-the-document)
- [Troubleshooting](#troubleshooting)

## Supported file formats

The `DocumentFormat` enumeration sets the format of a document. It has four values:

- SFDT: Syncfusion Document Text (`.sfdt`). This is the editor's own JSON-based format.
- `DocumentFormat.Docx`: Word document (`.docx`).
- DOTX: Word template (`.dotx`).
- `DocumentFormat.Txt`: plain text (`.txt`).

All documents are opened and saved on the device. The app does not need a network connection to open an SFDT or TXT file. DOCX, DOTX, DOC, and RTF files need the conversion service described in `getting-started.md`.

## Create a new document

Call `NewDocumentAsync` to create a blank document. Unsaved changes in the current document are discarded without a prompt. Ask the user to save first if the document is dirty.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.NewDocumentAsync();
```

## Open a document

The editor can open a document in two ways.

### Open with the file picker

Call `OpenDocumentAsync` without parameters. The platform file picker appears, and the user chooses a file. The method returns:

- `true` when the document opened.
- `false` when the user canceled the picker, or a `DocumentOpening` handler canceled the open.

```csharp
using Syncfusion.Maui.DocumentEditor;

bool opened = await documentEditor.OpenDocumentAsync();
```

### Open from a stream

Call `OpenDocumentAsync` with a `Stream`, a `DocumentFormat`, and an optional document name. No file picker appears. If the name has no extension, the editor adds the extension of the format you pass.

The example opens a file packaged in `Resources/Raw`:

```csharp
using Syncfusion.Maui.DocumentEditor;

using Stream stream =
    await FileSystem.OpenAppPackageFileAsync("GettingStarted.docx");

await documentEditor.OpenDocumentAsync(
    stream,
    DocumentFormat.Docx,
    "GettingStarted.docx");
```

If opening fails, the editor raises the `DocumentOpenFailed` event, keeps the current document loaded, and throws the error. Handle the event or wrap the call in a `try` block.

## Save a document

### Save

Call `SaveDocumentAsync` to save the document to the file it was opened from or last saved to. The editor uses the format of that file's extension.

The save picker appears instead when the document has no file to save to. This happens for:

- A new document.
- A document opened from a stream.
- A file in a format that cannot be saved, such as DOC or RTF.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.SaveDocumentAsync();
```

### Save as

Call `SaveAsDocumentAsync` to show the save picker. The user chooses the location and file type. The suggested format is the format of the current file. For a new document, the suggested format is DOCX. The method returns `false` when the user cancels the picker.

```csharp
using Syncfusion.Maui.DocumentEditor;

bool saved = await documentEditor.SaveAsDocumentAsync();
```

The save picker offers the DOCX, DOTX, SFDT, and TXT file types.

### Save only when there are changes

Check `IsDirty` before you save. `SaveDocumentAsync` returns `true` when the document is saved and `false` when the save is canceled.

```csharp
using Syncfusion.Maui.DocumentEditor;

if (documentEditor.IsDirty)
{
    bool saved = await documentEditor.SaveDocumentAsync();
}
```

## Document events

The editor raises three events when it opens a document:

- `DocumentOpening`: occurs before a document opens. `DocumentLoadingEventArgs` provides `Format` and `SourcePath`. Set `Cancel` to `true` to stop the open.
- `DocumentOpened`: occurs after a document opens or a new document is created. `DocumentLoadedEventArgs` provides `Format`, `SourcePath`, and `IsSuccess`.
- `DocumentOpenFailed`: occurs when opening fails. `DocumentOpenFailedEventArgs` provides `Format`, `SourcePath`, and `Error`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         DocumentOpening="OnDocumentOpening"
                         DocumentOpened="OnDocumentOpened"
                         DocumentOpenFailed="OnDocumentOpenFailed" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;
using System.Diagnostics;

documentEditor.DocumentOpening += OnDocumentOpening;
documentEditor.DocumentOpened += OnDocumentOpened;
documentEditor.DocumentOpenFailed += OnDocumentOpenFailed;

private void OnDocumentOpening(object? sender, DocumentLoadingEventArgs e)
{
    // Stop plain text files from opening.
    e.Cancel = e.Format == DocumentFormat.Txt;
}

private void OnDocumentOpened(object? sender, DocumentLoadedEventArgs e)
{
    Debug.WriteLine($"Opened {e.SourcePath} as {e.Format}");
}

private void OnDocumentOpenFailed(object? sender, DocumentOpenFailedEventArgs e)
{
    Debug.WriteLine($"Could not open {e.SourcePath}: {e.Error.Message}");
}
```

## Document name

The `DocumentName` property holds the name of the document. The editor uses it as the default file name when you save. The editor updates it with the name of each opened document, unless your app sets it.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         DocumentName="Report" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.DocumentName = "Report";
this.Content = documentEditor;
```

## Unsaved changes

`IsDirty` is read-only. It returns `true` when the document has unsaved changes.

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Check Unsaved Changes" Grid.Row="1" Clicked="OnCheckUnsavedChangesClicked" />
</Grid>
```

```csharp
using Syncfusion.Maui.DocumentEditor;

private void OnCheckUnsavedChangesClicked(object? sender, EventArgs e)
{
    bool hasUnsavedChanges = documentEditor.IsDirty;
}
```

## Read-only mode

Set `IsReadOnly` to `true` to stop the user from editing the document. The user can still read and scroll it.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         IsReadOnly="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.IsReadOnly = true;
this.Content = documentEditor;
```

For a document that must stay open for review but not for editing, combine `IsReadOnly` with the review workflow in `track-changes-and-protection.md`.

## Print the document

Call `PrintAsync` to print the document with the system print dialog. The `Printing` event runs before printing starts, and a handler can cancel it. See `events.md` for the event details.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Print Document" Grid.Row="1" Clicked="OnPrintDocumentClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnPrintDocumentClicked(object? sender, EventArgs e)
{
    await documentEditor.PrintAsync();
}
```

On Mac Catalyst, the app needs the print entitlement. See `getting-started.md`.

## Troubleshooting

**Problem: `OpenDocumentAsync` throws an error.**
Cause: opening failed. The editor raises `DocumentOpenFailed`, keeps the current document, and then throws the error.
Fix: handle `DocumentOpenFailed` and read `e.Error.Message`. Check the format you passed. For DOCX, DOC, and RTF files, check the `ServiceUrl` setting too.

**Problem: the save picker appears when you call `SaveDocumentAsync`.**
Cause: the document is new, was opened from a stream, or came from a format that cannot be saved, such as DOC or RTF. The editor then has no file to write to.
Fix: call `SaveAsDocumentAsync` for these documents, or save with an explicit file path in a supported format.

**Problem: `OpenDocumentAsync` returns `false` without an error.**
Cause: the user canceled the picker, or a `DocumentOpening` handler set `Cancel` to `true`.
Fix: check your `DocumentOpening` handler, and treat `false` as a normal cancel.

**Problem: a TXT file does not open.**
Cause: a `DocumentOpening` handler sets `Cancel` to `true` for `DocumentFormat.Txt`. The sample handler in this reference does this on purpose.
Fix: remove that cancel logic, or allow only the formats your app needs.

**Problem: printing does nothing.**
Cause: a `Printing` handler set `Cancel` to `true`, or the Mac Catalyst print entitlement is missing.
Fix: check the `Printing` handler, and add the entitlement on Mac Catalyst.

**Problem: the document name is not what you set.**
Cause: the editor replaces `DocumentName` each time a document opens, unless your code sets it after the open.
Fix: set `DocumentName` after the open call completes.
