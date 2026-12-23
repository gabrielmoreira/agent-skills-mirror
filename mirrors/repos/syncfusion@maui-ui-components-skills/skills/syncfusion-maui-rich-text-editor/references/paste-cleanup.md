# Paste Cleanup

## Table of Contents
- [Overview](#overview)
- [Cleanup Pipeline](#cleanup-pipeline)
- [PasteCleanupSettings](#pastecleanupsettings)
- [Configuration Examples](#configuration-examples)
- [Preserved and Removed Content](#preserved-and-removed-content)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

Paste cleanup normalizes content that users paste into the .NET MAUI Rich Text Editor (`SfRichTextEditor`). Content copied from Word or a web page often carries unwanted styles, classes, and tags. Paste cleanup removes those while keeping the meaningful structure and formatting.

Cleanup is on by default. You tune it through the `PasteCleanupSettings` property of type `RichTextEditorPasteCleanupSettings`.

## Cleanup Pipeline

1. The user pastes content. The editor receives it as HTML, or as plain text when the clipboard has no HTML.
2. If `PlainText` is `true`, only the text is inserted.
3. Otherwise tags in `DeniedTags` are removed.
4. If `KeepFormat` is `true`, inline styles are filtered to the properties in `AllowedStyles`. If it is `false`, styles, classes, and formatting tags are removed but structure is kept.
5. The cleaned content is inserted at the cursor.

## PasteCleanupSettings

| Property | Type | Default | Description |
|---|---|---|---|
| `PlainText` | `bool` | `false` | Inserts pasted content as plain text only. Takes precedence over `KeepFormat` |
| `KeepFormat` | `bool` | `true` | Keeps supported inline formatting. When `false`, styles, classes, and formatting tags are removed but structure is kept |
| `DeniedTags` | `IList<string>` | Empty | Tag names (without angle brackets, case-insensitive) removed from pasted content |
| `AllowedStyles` | `IList<string>` | `font-weight`, `font-style`, `text-decoration`, `text-transform` | Inline CSS properties kept when `KeepFormat` is `true` |

Changing a setting at runtime takes effect on the next paste.

## Configuration Examples

### Keep bold and italic, remove everything else

```xaml
<rte:SfRichTextEditor TValue="HTML">
    <rte:SfRichTextEditor.PasteCleanupSettings>
        <rte:RichTextEditorPasteCleanupSettings KeepFormat="True" />
    </rte:SfRichTextEditor.PasteCleanupSettings>
</rte:SfRichTextEditor>
```

### Plain text only

```csharp
using Syncfusion.Maui.RichTextEditor;

richTextEditor.PasteCleanupSettings = new RichTextEditorPasteCleanupSettings
{
    PlainText = true
};
```

### Deny tags and allow extra styles

```csharp
richTextEditor.PasteCleanupSettings = new RichTextEditorPasteCleanupSettings
{
    KeepFormat = true,
    DeniedTags = new List<string> { "table", "iframe", "script" },
    AllowedStyles = new List<string>
    {
        "font-weight",
        "font-style",
        "text-decoration",
        "text-transform",
        "color"
    }
};
```

## Preserved and Removed Content

| Setting combination | Preserved | Removed |
|---|---|---|
| Default (`KeepFormat = true`) | Document structure and styles listed in `AllowedStyles` | Other inline styles, classes, and tags in `DeniedTags` |
| `KeepFormat = false` | Document structure | Styles, classes, formatting tags, and tags in `DeniedTags` |
| `PlainText = true` | Text | All formatting and structure |

## Use Cases and Patterns

- **Pasting from Word** — Keep bold and italic, drop fonts, sizes, and Word-specific styles.
- **Pasting from websites** — Remove classes and unwanted tags; keep headings and lists.
- **Enterprise authoring** — Enforce house style by allowing only a few styles.
- **Content standardization** — Set `PlainText` for comment boxes where formatting is not wanted.
- **Cleanup after paste** — Select the content and apply [clear format](clear-format.md) to strip what remains.

## Limitations

- `DeniedTags` and `AllowedStyles` are plain string lists; there are no wildcards.
- The pre-paste and post-paste cleanup events are internal; applications cannot intercept or modify pasted content.
- Cleanup applies to pasted content only, not to content you assign to `Value` or import from [Word](word-import-export.md) or [Markdown](markdown-import-export.md).

## Troubleshooting

### Pasted text still has fonts or colors
Fonts and colors are removed when they are not in `AllowedStyles`. If they still appear, check that you did not add them to `AllowedStyles`, or set `KeepFormat = false`.

### Pasted formatting disappears completely
`PlainText` is `true`, or `KeepFormat` is `false`.

### A tag I denied still appears
Use the tag name without angle brackets, such as `table`, not `<table>`.

### Task lists or other structures change when pasted
`KeepFormat = false` keeps structure but removes formatting; paste content that matches the editor's supported blocks, such as [task lists](task-list.md).

## Best Practices

- Start with the default settings and add `DeniedTags` only where needed.
- Keep `AllowedStyles` short for consistent documents.
- Use `PlainText` for fields where formatting is not allowed.
- Pair paste cleanup with [clear format](clear-format.md) and [color customization](color-customization.md) to keep styling consistent.

## Next Steps

- Remove leftover formatting with [clear format](clear-format.md)
- Keep checklists clean with [task list](task-list.md)
- Standardize colors with [color customization](color-customization.md)
- Configure the toolbar in [toolbar configuration](toolbar.md)
