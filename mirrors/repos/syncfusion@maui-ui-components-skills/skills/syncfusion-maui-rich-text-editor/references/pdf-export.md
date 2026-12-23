# PDF Export

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Enable PDF Export](#enable-pdf-export)
- [Export Settings](#export-settings)
- [Export Workflow](#export-workflow)
- [Events](#events)
- [Stream Handling](#stream-handling)
- [Complete Example](#complete-example)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) can export its content to a PDF document. Export is useful for reports, print-ready documents, compliance records, content distribution, and archiving.

## Architecture

The editor sends its HTML to a **PDF conversion service** that you configure by URL and returns the PDF bytes to your app.

1. The editor reads its content (the `Value` string, or the editor HTML when `Value` is empty).
2. The content is wrapped in a basic HTML page with default export styles.
3. The page is posted as JSON (`{ "html": "..." }`) to `ExportPdfSettings.ServiceUrl`, requesting `application/pdf`.
4. The service returns the PDF bytes.
5. The editor raises `PdfExported` with the PDF in a stream.

## Enable PDF Export

Add the `ExportPdf` toolbar item and set `ExportPdfSettings.ServiceUrl`.

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      Value="{Binding HtmlContent, Mode=TwoWay}"
                      PdfExported="OnPdfExported">
    <rte:SfRichTextEditor.ExportPdfSettings>
        <rte:RichTextEditorExportPdfSettings ServiceUrl="https://your-service.example.com/api/RichTextEditor/ExportToPdf" />
    </rte:SfRichTextEditor.ExportPdfSettings>
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ExportPdf" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };

richTextEditor.ExportPdfSettings = new RichTextEditorExportPdfSettings
{
    ServiceUrl = "https://your-service.example.com/api/RichTextEditor/ExportToPdf"
};

richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ExportPdf });
richTextEditor.PdfExported += OnPdfExported;
```

## Export Settings

| Property | Type | Default | Description |
|---|---|---|---|
| `ExportPdfSettings.ServiceUrl` | `string?` | `null` | Endpoint that converts HTML to PDF. **Required** |

## Export Workflow

1. The user taps `ExportPdf`, or your code calls `ExportToPdf()`.
2. The editor raises `PdfExporting`. Set `Cancel = true` to stop.
3. The request is sent. It times out after 10 seconds.
4. On success the editor raises `PdfExported` with `IsSuccessful = true` and a `Stream`.
5. Your handler saves or shares the file.

```csharp
richTextEditor.ExportToPdf();
```

`ExportToPdf()` returns immediately and does not return the file. Read the PDF from `PdfExported`. Only one export runs at a time.

## Events

| Event | Argument type | Description |
|---|---|---|
| `PdfExporting` | `RichTextEditorExportingEventArgs` | Before the request is sent. `Cancel` stops the export |
| `PdfExported` | `RichTextEditorExportedEventArgs` | After the request finishes. `IsSuccessful`, `Error`, `Message`, and `Stream` describe the result |

`PdfExported` is raised for failures too (missing or invalid `ServiceUrl`, non-success HTTP status, empty response, timeout). On failure `IsSuccessful` is `false` and `Message` explains why.

## Stream Handling

`Stream` is a `MemoryStream` that holds the PDF. It is `null` on failure. Your application owns it and must dispose it.

```csharp
private async void OnPdfExported(object? sender, RichTextEditorExportedEventArgs e)
{
    if (!e.IsSuccessful || e.Stream == null)
    {
        await DisplayAlertAsync("Export failed", e.Message ?? "The PDF could not be created.", "OK");
        return;
    }

    using (e.Stream)
    {
        string path = Path.Combine(FileSystem.CacheDirectory, "RichTextEditor.pdf");
        using FileStream file = File.Create(path);
        await e.Stream.CopyToAsync(file);

        await Share.Default.RequestAsync(new ShareFileRequest
        {
            Title = "Share PDF",
            File = new ShareFile(path)
        });
    }
}
```

## Complete Example

```csharp
richTextEditor.PdfExporting += (s, e) =>
{
    // Block export when there is no network.
    e.Cancel = Connectivity.Current.NetworkAccess != NetworkAccess.Internet;
};

richTextEditor.PdfExported += async (s, e) =>
{
    if (!e.IsSuccessful)
    {
        await DisplayAlertAsync("Export failed", e.Message ?? "Unknown error", "OK");
    }
};
```

## Use Cases and Patterns

- **Reports** — Edit a report and export a PDF for distribution.
- **Print-ready documents** — Export and send to the platform print dialog.
- **Compliance documents** — Archive a PDF snapshot after approval.
- **Content distribution** — Share the PDF through the share sheet.
- **From Word** — Import with [Word import](word-import-export.md), polish, then export to PDF.

## Limitations

- Export needs a reachable conversion service; there is no on-device PDF generation.
- `ServiceUrl` is required and must be an absolute URL. Use HTTPS in production.
- The request times out after 10 seconds, and no public setting changes the timeout.
- Only the service URL is configurable; page size, margins, and headers depend on your service.

## Troubleshooting

### `PdfExported` reports "ServiceUrl is not configured"
Set `ExportPdfSettings.ServiceUrl`.

### `PdfExported` reports an invalid URL
The value must be an absolute `http` or `https` URL. Use HTTPS.

### The export times out
The service did not answer within 10 seconds. Check service availability and document size.

### The PDF is empty or missing images
Check that the service returns a non-empty body, and embed images as Base64. See [image customization](image-customization.md).

### The `ExportPdf` item is missing
Populating `ToolbarItems` replaces the defaults. Add `ExportPdf` explicitly.

## Best Practices

- Host your own conversion service over HTTPS; do not send confidential content to public demo endpoints.
- Always check `IsSuccessful` and dispose `Stream`.
- Cancel in `PdfExporting` when your app is not ready, such as when offline.
- Combine with [Word export](word-import-export.md) and [Markdown export](markdown-import-export.md) so users can choose a format.

## Next Steps

- Export to [Word](word-import-export.md) or [Markdown](markdown-import-export.md)
- Prepare images in [image customization](image-customization.md)
- Add toolbar items in [toolbar configuration](toolbar.md)
