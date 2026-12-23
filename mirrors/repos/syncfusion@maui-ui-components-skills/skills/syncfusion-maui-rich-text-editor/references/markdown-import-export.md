# Markdown Import and Export

## Table of Contents
- [Overview](#overview)
- [Enable Markdown Import and Export](#enable-markdown-import-and-export)
- [Import Workflow](#import-workflow)
- [Insert Markdown from Code](#insert-markdown-from-code)
- [Export Workflow](#export-workflow)
- [Events](#events)
- [Conversion Behavior and Supported Syntax](#conversion-behavior-and-supported-syntax)
- [Markdown with Task Lists and Inline Code](#markdown-with-task-lists-and-inline-code)
- [Complete Example](#complete-example)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) can import Markdown content and export its content as Markdown. This supports technical documentation, developer content, wikis, knowledge bases, and GitHub-compatible workflows.

Unlike [Word](word-import-export.md) and [PDF](pdf-export.md), Markdown conversion runs inside the editor. No conversion service or settings object is required.

## Enable Markdown Import and Export

Add the `ImportMarkdown` and `ExportMarkdown` toolbar items.

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      Value="{Binding HtmlContent, Mode=TwoWay}"
                      MarkdownExported="OnMarkdownExported">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ImportMarkdown" />
        <rte:RichTextToolbarItem Type="ExportMarkdown" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="InlineCode" />
        <rte:RichTextToolbarItem Type="TaskList" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };

richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ImportMarkdown });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ExportMarkdown });
richTextEditor.MarkdownExported += OnMarkdownExported;
```

## Import Workflow

1. The user taps `ImportMarkdown`.
2. A file picker opens, filtered to Markdown files (`.md`, `.markdown`; plain text is also accepted on mobile).
3. The editor reads the file as text.
4. The editor raises `MarkdownImporting`. Set `Cancel = true` to stop.
5. The Markdown **replaces the editor content**.
6. The editor raises `MarkdownImported` with `IsSuccessful = true`.

Dismissing the picker does nothing.

## Insert Markdown from Code

Two public methods insert a Markdown fragment without replacing the document:

| Method | Description |
|---|---|
| `Task InsertMarkdownAsync(string markdown)` | Inserts the fragment at the current cursor position |
| `Task InsertMarkdownAtAsync(int position, string markdown)` | Inserts the fragment at a 0-based document position |

```csharp
await richTextEditor.InsertMarkdownAsync("## Release notes\n\n- Fixed login\n- Added `export` command");
await richTextEditor.InsertMarkdownAtAsync(0, "# Title\n");
```

Both methods do nothing until the editor is initialized.

## Export Workflow

1. The user taps `ExportMarkdown`.
2. The editor converts the current document to Markdown and cleans the result (decodes escapes, removes stray tags, trims blank lines).
3. The editor raises `MarkdownExporting`. Set `Cancel = true` to stop.
4. The editor raises `MarkdownExported` with the UTF-8 text (no byte order mark) in `Stream`.
5. Your handler saves or shares the file.

```csharp
private async void OnMarkdownExported(object? sender, RichTextEditorExportedEventArgs e)
{
    if (!e.IsSuccessful || e.Stream == null)
    {
        return;
    }

    using (e.Stream)
    using (StreamReader reader = new StreamReader(e.Stream))
    {
        string markdown = await reader.ReadToEndAsync();
        string path = Path.Combine(FileSystem.CacheDirectory, "RichTextEditor.md");
        await File.WriteAllTextAsync(path, markdown);
    }
}
```

`Stream` is positioned at the start. Your application owns it and must dispose it.

## Events

| Event | Argument type | Description |
|---|---|---|
| `MarkdownImporting` | `RichTextEditorImportingEventArgs` | After a file is picked and read, before the content is loaded. `Cancel` stops it |
| `MarkdownImported` | `RichTextEditorImportedEventArgs` | After the content is loaded |
| `MarkdownExporting` | `RichTextEditorExportingEventArgs` | Before the export result is returned. `Cancel` stops it |
| `MarkdownExported` | `RichTextEditorExportedEventArgs` | After export. `Stream` holds the Markdown bytes |

The importing and exporting arguments expose only `Cancel`; they do not let you edit the Markdown text.

## Conversion Behavior and Supported Syntax

- The editor's own engine converts between Markdown and the document. Standard constructs that match editor features, such as headings, bold, italic, lists, links, code, blockquotes, and horizontal rules, are the ones to expect.
- Import replaces the whole document; use `InsertMarkdownAsync` to add a fragment.
- Export returns a cleaned Markdown string. Content that has no Markdown equivalent (for example custom colors, font families, or alignment) cannot be represented.

> N> The exact set of supported Markdown syntax is decided by the editor's conversion engine. Test your own documents by importing and exporting them once before relying on a round trip.

## Markdown with Task Lists and Inline Code

- **Task lists** — Use the `TaskList` toolbar item for checklists, and verify how checked and unchecked items appear in your exported file. See [task list](task-list.md).
- **Inline code** — Text formatted with `InlineCode` is the editor's representation of Markdown code spans. See [inline code](inline-code.md).
- **Blockquotes and horizontal lines** — See [blockquote](blockquote.md) and [horizontal line](horizontal-line.md).

## Complete Example

```csharp
public partial class WikiEditorPage : ContentPage
{
    public WikiEditorPage()
    {
        InitializeComponent();
        richTextEditor.MarkdownImporting += OnMarkdownImporting;
        richTextEditor.MarkdownImported += OnMarkdownImported;
    }

    private void OnMarkdownImporting(object? sender, RichTextEditorImportingEventArgs e)
    {
        // Ask the user before replacing unsaved work.
        e.Cancel = HasUnsavedChanges;
    }

    private async void OnMarkdownImported(object? sender, RichTextEditorImportedEventArgs e)
    {
        await DisplayAlertAsync("Markdown", "Content imported.", "OK");
    }

    private bool HasUnsavedChanges { get; set; }
}
```

## Use Cases and Patterns

- **Technical documentation** — Author with a toolbar, store as `.md`.
- **Developer content** — Combine `InlineCode` and `CodeBlock` ([code blocks](code-blocks.md)) with Markdown export.
- **Wiki and knowledge base** — Import existing Markdown pages for editing.
- **GitHub-compatible workflows** — Export a `README.md` or issue text.
- **Insert snippets** — Use `InsertMarkdownAsync` to add AI-generated Markdown. See [AI Assistant](ai-assistant.md).

## Limitations

- Import replaces the whole document.
- `MarkdownImporting` runs after the file has been read, and the arguments cannot modify the text.
- Rich formatting without a Markdown equivalent is lost on export.
- The two insert methods return without effect when the editor is not initialized.

## Troubleshooting

### Import or export items are missing
Populating `ToolbarItems` replaces the defaults. Add `ImportMarkdown` and `ExportMarkdown` explicitly.

### The exported file loses colors or fonts
Markdown has no representation for them. Use [Word](word-import-export.md) or [PDF](pdf-export.md) export instead.

### `InsertMarkdownAsync` does nothing
Call it after the editor has loaded.

### The picker does not show my `.md` file
On Android and iOS the picker accepts Markdown and plain text types. Rename the file with a `.md` extension and try again.

## Best Practices

- Dispose `Stream` after saving.
- Use `MarkdownImporting` to confirm before overwriting content.
- Keep content to Markdown-friendly features when Markdown is the target format.
- Test a round trip for task lists and inline code in your documents.

## Next Steps

- Add [task lists](task-list.md) and [inline code](inline-code.md) for Markdown-friendly authoring
- Export to [Word](word-import-export.md) or [PDF](pdf-export.md)
- Use the [AI Assistant](ai-assistant.md) to draft Markdown
- Configure the toolbar in [toolbar configuration](toolbar.md)
