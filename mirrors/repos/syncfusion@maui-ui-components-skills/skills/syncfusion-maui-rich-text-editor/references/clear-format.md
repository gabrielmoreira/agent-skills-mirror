# Clear Format

## Table of Contents
- [Overview](#overview)
- [Enable Clear Format](#enable-clear-format)
- [Authoring Workflow](#authoring-workflow)
- [Selection Handling](#selection-handling)
- [Programmatic Control](#programmatic-control)
- [Formatting Removal Behavior](#formatting-removal-behavior)
- [Examples](#examples)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

Clear format removes formatting from the selected text and returns it to plain text styling. It is the quick way to fix text that picked up unwanted bold, colors, fonts, or inline code, especially after pasting or importing content.

## Enable Clear Format

Add the `ClearFormat` toolbar item.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Underline" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="ClearFormat" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ClearFormat });
```

## Authoring Workflow

1. Select the text to clean up.
2. Tap the `ClearFormat` item.
3. The formatting on the selection is removed.
4. Use Undo if you removed too much.

## Selection Handling

- Clear format acts on the **current selection**.
- Select the text, or use select-all in the editor, before tapping the item.
- Use the editor's Undo to restore formatting.

## Programmatic Control

```csharp
// Clears all formatting from the selected text
richTextEditor.ClearFormatting();
```

```xaml
<Button Text="Clear formatting" Clicked="OnClearClicked" />
```

```csharp
private void OnClearClicked(object? sender, EventArgs e) => richTextEditor.ClearFormatting();
```

## Formatting Removal Behavior

Clear format removes formatting from the selected text, such as character styles (bold, italic, underline, strikethrough), colors, and fonts. The text itself is kept.
## Examples

### Cleanup toolbar for pasted content

```xaml
<rte:SfRichTextEditor TValue="HTML">
    <rte:SfRichTextEditor.PasteCleanupSettings>
        <rte:RichTextEditorPasteCleanupSettings KeepFormat="True" />
    </rte:SfRichTextEditor.PasteCleanupSettings>
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="ClearFormat" />
        <rte:RichTextToolbarItem Type="Undo" />
        <rte:RichTextToolbarItem Type="Redo" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Use Cases and Patterns

- **Cleanup pasted content** — Remove leftovers that [paste cleanup](paste-cleanup.md) kept.
- **Remove unwanted formatting** — Reset a heading-sized or colored phrase.
- **Content standardization** — Reset text before applying house styles.
- **Correct formatting issues** — Undo a mix of bold, italic, and colors in one tap.
- **After AI edits** — Reset text inserted by the [AI Assistant](ai-assistant.md) before applying formatting.

## Limitations

- It works on the selection, not on the entire document unless the document is selected.
- Block-level formatting and special blocks, such as headings, [task lists](task-list.md), [blockquotes](blockquote.md), and tables, may remain; check your content.

## Troubleshooting

### The ClearFormat item is missing
Populating `ToolbarItems` replaces the defaults. Add `ClearFormat` explicitly.

### Nothing changes
Select text first. With no selection, there is nothing to clear.

### Some formatting stays
Clear format works on text formatting. Remove block-level formats, such as a list or blockquote, with their own toolbar items.

## Best Practices

- Place `ClearFormat` next to the character formatting items.
- Set up [paste cleanup](paste-cleanup.md) so less cleanup is needed.
- Keep Undo and Redo on the toolbar.

## Next Steps

- Reduce cleanup work with [paste cleanup](paste-cleanup.md)
- Learn other formatting in [formatting and customization](formatting-and-customization.md)
- Format code with [inline code](inline-code.md)
- Configure the toolbar in [toolbar configuration](toolbar.md)
