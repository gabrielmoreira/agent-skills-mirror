# Word Import and Export

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Enable Word Import and Export](#enable-word-import-and-export)
- [WordSettings Configuration](#wordsettings-configuration)
- [Import Workflow](#import-workflow)
- [Export Workflow](#export-workflow)
- [Events](#events)
- [Stream Handling](#stream-handling)
- [Supported Formatting and Document Conversion](#supported-formatting-and-document-conversion)
- [Complete Example](#complete-example)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Known Limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) can import Microsoft Word (`.docx`) documents into the editor and export the editor content as a `.docx` document. This supports office document workflows, content migration, report generation, and enterprise editing where content moves between Word and your app.

## Architecture

The conversion between Word and HTML is performed by a **conversion service** that you configure by URL. The editor does not convert `.docx` files on the device.

| Direction | Flow |
|---|---|
| Import | File picker (or file path) → upload `.docx` to `ImportServiceUrl` → service returns HTML → HTML is inserted at the current selection |
| Export | Editor HTML (plus optional `ExportStylesheet`) → posted to `ExportServiceUrl` → service returns `.docx` bytes → delivered to your app through the `WordExported` event |

If a URL is not configured, the operation stops immediately with a failure event and no request is sent.

## Enable Word Import and Export

Add the `ImportWord` and `ExportWord` toolbar items and set `WordSettings`.

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      Value="{Binding HtmlContent, Mode=TwoWay}"
                      WordExported="OnWordExported">
    <rte:SfRichTextEditor.WordSettings>
        <rte:RichTextEditorWordSettings ImportServiceUrl="https://your-service.example.com/api/RichTextEditor/ImportFromWord"
                                        ExportServiceUrl="https://your-service.example.com/api/RichTextEditor/ExportToDocx" />
    </rte:SfRichTextEditor.WordSettings>
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ImportWord" />
        <rte:RichTextToolbarItem Type="ExportWord" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Underline" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };

richTextEditor.WordSettings = new RichTextEditorWordSettings
{
    ImportServiceUrl = "https://your-service.example.com/api/RichTextEditor/ImportFromWord",
    ExportServiceUrl = "https://your-service.example.com/api/RichTextEditor/ExportToDocx"
};

richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ImportWord });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ExportWord });
```

> N> Use your own hosted conversion service in production. Public sample endpoints are for demos only and must not receive confidential documents.

## WordSettings Configuration

`RichTextEditorWordSettings` properties:

| Property | Type | Default | Description |
|---|---|---|---|
| `ImportServiceUrl` | `string?` | `null` | Absolute `http` or `https` endpoint that receives the `.docx` upload and returns editor-ready HTML |
| `ExportServiceUrl` | `string?` | `null` | Absolute `http` or `https` endpoint that receives the editor HTML and returns `.docx` bytes |
| `ExportStylesheet` | `string?` | `null` | CSS text embedded in the export payload |
| `RequestTimeout` | `int` | `100` | Per-request timeout in seconds |

The values are read on every import and export, so changing them at runtime takes effect on the next operation.

## Import Workflow

### From the toolbar

1. The user taps the `ImportWord` item.
2. The editor raises `WordImporting`. Set `Cancel = true` to stop.
3. A file picker filtered to `.docx` opens. Dismissing the picker is a clean no-op.
4. The file is uploaded to `ImportServiceUrl`.
5. The returned HTML is inserted **at the current selection**; the rest of the document is untouched.
6. The editor raises `WordImported`.

### From code

```csharp
bool imported = await richTextEditor.ImportFromWordAsync(filePath);
```

`ImportFromWordAsync(string filePath, CancellationToken cancellationToken = default)` reads the file, uploads it, inserts the result, and returns `true` on success.

## Export Workflow

### From the toolbar

1. The user taps the `ExportWord` item.
2. The editor raises `WordExporting`. Set `Cancel = true` to stop.
3. The editor posts its HTML (and `ExportStylesheet`) to `ExportServiceUrl`.
4. The editor raises `WordExported` with the `.docx` bytes in `Stream`.
5. Your handler saves or shares the file.

### From code

```csharp
await richTextEditor.ExportToWordAsync();
```

`ExportToWordAsync()` does not return the file. Read it from the `WordExported` event.

## Events

| Event | Argument type | Description |
|---|---|---|
| `WordImporting` | `RichTextEditorImportingEventArgs` | Before an import starts. `Cancel` stops it before any file is picked or uploaded |
| `WordImported` | `RichTextEditorImportedEventArgs` | After an import. `IsSuccessful`, `Error`, `Message` describe the result |
| `WordExporting` | `RichTextEditorExportingEventArgs` | Before an export starts. `Cancel` stops it |
| `WordExported` | `RichTextEditorExportedEventArgs` | After an export. `IsSuccessful`, `Error`, `Message`, and `Stream` describe the result |

`WordImported` and `WordExported` are raised for failures too, with `IsSuccessful = false` and a `Message` such as the missing service URL. Always check `IsSuccessful`.

## Stream Handling

`RichTextEditorExportedEventArgs.Stream` is a `MemoryStream` positioned at the start. It is `null` unless the export succeeded. **Your application owns the stream and must dispose it.**

```csharp
private async void OnWordExported(object? sender, RichTextEditorExportedEventArgs e)
{
    if (!e.IsSuccessful || e.Stream == null)
    {
        await DisplayAlertAsync("Export failed", e.Message ?? "The document could not be exported.", "OK");
        return;
    }

    using (e.Stream)
    {
        string path = Path.Combine(FileSystem.CacheDirectory, "RichTextEditor.docx");
        using FileStream file = File.Create(path);
        await e.Stream.CopyToAsync(file);
    }
}
```

## Supported Formatting and Document Conversion

The conversion service maps Word content to HTML that the editor displays, and the reverse on export. Content that the editor supports natively (for example headings, bold, italic, underline, lists, tables, images, hyperlinks, and alignment) is the content you can expect to round-trip. The exact mapping is decided by the conversion service you configure, so test your own documents against it.

## Complete Example

```csharp
public partial class DocumentPage : ContentPage
{
    public DocumentPage()
    {
        InitializeComponent();
        richTextEditor.WordImporting += (s, e) => e.Cancel = !IsOnline();
        richTextEditor.WordImported += OnWordImported;
    }

    private static bool IsOnline() => Connectivity.Current.NetworkAccess == NetworkAccess.Internet;

    private async void OnWordImported(object? sender, RichTextEditorImportedEventArgs e)
    {
        if (!e.IsSuccessful)
        {
            await DisplayAlertAsync("Import failed", e.Message ?? "The document could not be imported.", "OK");
        }
    }
}
```

## Use Cases and Patterns

- **Office document workflows** — Open a `.docx` from a colleague, edit, and export it back.
- **Content migration** — Import legacy Word content, then export as [Markdown](markdown-import-export.md) for a wiki.
- **Report generation** — Build a report from a template, then export it as `.docx` or [PDF](pdf-export.md).
- **Enterprise editing** — Use `WordImporting` and `WordExporting` to enforce policies such as blocking export on unsaved changes.
- **AI-assisted editing** — Import a draft, polish it with the [AI Assistant](ai-assistant.md), then export.

## Known Limitations

- Import and export need a reachable conversion service; the editor does not work offline for Word files.
- Both operations are skipped when the editor is read-only, and only one Word operation runs at a time.
- Import inserts at the current selection; it does not replace the whole document.
- Formatting that the editor or the service does not support may be simplified.

## Troubleshooting

### Import or export stops immediately
`ImportServiceUrl` or `ExportServiceUrl` is empty. Set it and listen to `WordImported` or `WordExported` for the failure `Message`.

### Nothing happens when tapping ImportWord
The editor is read-only, or another import or export is still running.

### `WordExported` has no stream
Check `IsSuccessful`. On failure `Stream` is `null` and `Message` or `Error` explains why.

### Requests time out
Increase `RequestTimeout` (seconds, default `100`) for large documents.

### Images missing in the exported file
Embed images as Base64. See [image customization](image-customization.md).

## Best Practices

- Host your own conversion service and use HTTPS.
- Always check `IsSuccessful` and dispose `Stream`.
- Use `ExportStylesheet` to keep fonts and spacing consistent with your brand.
- Combine import with [paste cleanup](paste-cleanup.md) and [clear format](clear-format.md) to normalize content.
- Cancel in `WordImporting` and `WordExporting` instead of ignoring the result when your app is not ready.

## Next Steps

- Export to [PDF](pdf-export.md) or [Markdown](markdown-import-export.md)
- Configure images for export in [image customization](image-customization.md)
- Add toolbar items in [toolbar configuration](toolbar.md)
- Review the [AI Assistant](ai-assistant.md) for AI-assisted authoring
