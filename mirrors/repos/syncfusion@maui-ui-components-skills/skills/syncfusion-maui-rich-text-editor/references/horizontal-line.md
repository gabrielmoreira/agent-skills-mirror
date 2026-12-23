# Horizontal Line

## Table of Contents
- [Overview](#overview)
- [Enable Horizontal Line](#enable-horizontal-line)
- [Insertion Workflow](#insertion-workflow)
- [Programmatic Insertion](#programmatic-insertion)
- [Rendering Behavior](#rendering-behavior)
- [Styling Support](#styling-support)
- [Horizontal Line in the Block Schema](#horizontal-line-in-the-block-schema)
- [Export Considerations](#export-considerations)
- [Examples](#examples)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

A horizontal line (horizontal rule, `<hr>`) is a divider that separates sections of content in the .NET MAUI Rich Text Editor (`SfRichTextEditor`). Use it to break up long documents without adding a heading.

## Enable Horizontal Line

Add the `HorizontalLine` toolbar item.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="HorizontalLine" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.HorizontalLine });
```

## Insertion Workflow

1. Place the cursor where the divider should go.
2. Tap the `HorizontalLine` item.
3. The line is inserted at the cursor, and you can keep typing after it.

## Programmatic Insertion

```csharp
// Inserts a horizontal line at the cursor position
richTextEditor.InsertHorizontalLine();
```

Unlike toggle methods, each call inserts another line. Call it from your own button when you hide the toolbar:

```csharp
private void OnDividerClicked(object? sender, EventArgs e) => richTextEditor.InsertHorizontalLine();
```

## Rendering Behavior

The line spans the width of the editor content area and has no text of its own. It is a block, so it sits between paragraphs.

## Styling Support

Set its color with `HorizontalLineColor` (default `#CFD8DC`). See [color customization](color-customization.md).

```xaml
<rte:SfRichTextEditor HorizontalLineColor="{AppThemeBinding Light=#CFD8DC, Dark=#475569}" />
```

## Horizontal Line in the Block Schema

In schema mode (`TValue="Schema"`), a divider is a `HorizontalLineNode`. It has no attributes or children.

```csharp
using Syncfusion.Maui.RichTextEditor;

var blocks = new ObservableCollection<BlockNode>
{
    new ParagraphNode { Children = new List<InlineNode> { new TextNode { Text = "Summary" } } },
    new HorizontalLineNode(),
    new ParagraphNode { Children = new List<InlineNode> { new TextNode { Text = "Details" } } }
};
```

See [schema block](schema-block.md).

## Export Considerations

- **HTML** — The divider is saved with the content in `Value`.
- **Word and PDF** — The HTML is sent to your conversion service. See [Word import and export](word-import-export.md) and [PDF export](pdf-export.md).
- **Markdown** — Export a sample and check how the divider is written. See [Markdown import and export](markdown-import-export.md).

## Examples

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      HorizontalLineColor="#94A3B8"
                      Value="{Binding ReportHtml, Mode=TwoWay}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="BlockQuote" />
        <rte:RichTextToolbarItem Type="HorizontalLine" />
        <rte:RichTextToolbarItem Type="Undo" />
        <rte:RichTextToolbarItem Type="Redo" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Use Cases and Patterns

- **Long-form documents** — Separate chapters.
- **Reports** — Divide summary and detail.
- **Technical documentation** — Separate procedure steps from notes.
- **Knowledge articles** — Mark the end of the main answer.
- **Section separation** — Use a divider between [collapsible sections](collapsible-sections.md).

## Troubleshooting

### The HorizontalLine item is missing
Populating `ToolbarItems` replaces the defaults. Add `HorizontalLine` explicitly.

### The line is hard to see in dark mode
Set `HorizontalLineColor` with `AppThemeBinding` for the dark theme.

### I inserted too many lines
Use Undo, or remove the line by selecting and deleting it.

## Best Practices

- Use dividers sparingly; headings carry meaning for navigation and accessibility, dividers do not.
- Keep one divider color per document.
- Do not use several lines in a row for spacing.

## Next Steps

- Style it in [color customization](color-customization.md)
- Pair with [blockquote](blockquote.md) and [collapsible sections](collapsible-sections.md)
- Learn the block model in [schema block](schema-block.md)
- Configure the toolbar in [toolbar configuration](toolbar.md)
