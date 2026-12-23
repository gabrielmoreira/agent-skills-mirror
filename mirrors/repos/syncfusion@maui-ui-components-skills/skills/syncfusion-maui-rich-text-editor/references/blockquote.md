# Blockquote

## Table of Contents
- [Overview](#overview)
- [Enable Blockquote](#enable-blockquote)
- [Authoring Workflow](#authoring-workflow)
- [Programmatic Control](#programmatic-control)
- [Styling Behavior](#styling-behavior)
- [Rendering Behavior](#rendering-behavior)
- [Blockquote in the Block Schema](#blockquote-in-the-block-schema)
- [Examples](#examples)
- [Accessibility Guidance](#accessibility-guidance)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

A blockquote highlights quoted, referenced, or emphasized content with block-level formatting in the .NET MAUI Rich Text Editor (`SfRichTextEditor`). It sets a passage apart from the surrounding text, which helps citations, call-outs, and notes stand out.

## Enable Blockquote

Add the `BlockQuote` toolbar item.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="Alignment" />
        <rte:RichTextToolbarItem Type="BlockQuote" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.BlockQuote });
```

## Authoring Workflow

1. Place the cursor in the paragraph to quote.
2. Tap the `BlockQuote` item. The paragraph becomes a blockquote.
3. Type or edit the quoted text.
4. Tap `BlockQuote` again to remove the quote formatting.

## Programmatic Control

```csharp
// Applies or removes blockquote formatting on the current paragraph
richTextEditor.ToggleBlockQuote();
```

## Styling Behavior

- A blockquote has a colored **left border**. Change its color with `BlockQuoteBorderColor` (default `#6B7280`). See [color customization](color-customization.md).
- Text inside a blockquote can use inline formatting such as bold, italic, and [inline code](inline-code.md).
- A blockquote stores alignment, indentation, and [line height](line-height.md).

```xaml
<rte:SfRichTextEditor BlockQuoteBorderColor="{AppThemeBinding Light=#6B7280, Dark=#9CA3AF}" />
```

## Rendering Behavior

The blockquote is a block-level element with a colored left border. Exported [Word](word-import-export.md) and [PDF](pdf-export.md) documents depend on your conversion service for the final look. For [Markdown](markdown-import-export.md), export a sample and check how the quote is written.

## Blockquote in the Block Schema

In schema mode (`TValue="Schema"`), a blockquote is a `BlockQuoteNode`. Its `Attrs` store `Align` and `Indent`, and its `Children` are block nodes.

```csharp
using Syncfusion.Maui.RichTextEditor;

new BlockQuoteNode
{
    Children = new List<BlockNode>
    {
        new ParagraphNode
        {
            Children = new List<InlineNode>
            {
                new TextNode { Text = "Simplicity is the ultimate sophistication." }
            }
        }
    }
};
```

See [schema block](schema-block.md).

## Examples

### Citation block in a knowledge base article

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      BlockQuoteBorderColor="#0F766E"
                      Value="{Binding ArticleHtml, Mode=TwoWay}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="BlockQuote" />
        <rte:RichTextToolbarItem Type="HorizontalLine" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Accessibility Guidance

- Use a blockquote for quotations only, not for visual indentation, so assistive tools interpret it as a quote.
- Name the source in the text that follows the quote, for example "— Author, Title".
- Keep the border color at a contrast ratio of at least 3:1 against the editor background.
- Do not rely on the border alone to signal a quote; use an attribution line.

## Use Cases and Patterns

- **Documentation** — Call out important statements.
- **Citations** — Quote source text with attribution.
- **Knowledge base content** — Highlight tips or definitions.
- **Educational content** — Show excerpts from reading material.
- **Meeting notes** — Quote decisions or requirements.
- **Content emphasis** — Pull out key sentences.

## Troubleshooting

### The BlockQuote item is missing
Populating `ToolbarItems` replaces the defaults. Add `BlockQuote` explicitly.

### The border color does not change
Set `BlockQuoteBorderColor` on the editor, not on the toolbar.

### Calling `ToggleBlockQuote()` removes the quote
The method toggles. Calling it on a paragraph that is already a blockquote removes the formatting.

## Best Practices

- Keep quotes short.
- Add attribution after the quote.
- Combine with [horizontal lines](horizontal-line.md) to separate quote-heavy sections.
- Keep one border color across the document for consistency.

## Next Steps

- Style the border in [color customization](color-customization.md)
- Insert dividers with [horizontal line](horizontal-line.md)
- Export content with [Markdown import and export](markdown-import-export.md)
- Learn more in [formatting and customization](formatting-and-customization.md)
