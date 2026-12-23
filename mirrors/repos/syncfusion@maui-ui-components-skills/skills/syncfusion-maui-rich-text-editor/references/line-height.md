# Line Height

## Table of Contents
- [Overview](#overview)
- [Enable Line Height](#enable-line-height)
- [Configuration Options](#configuration-options)
- [Customize the Line Height List](#customize-the-line-height-list)
- [Apply Line Height from Code](#apply-line-height-from-code)
- [Read the Current Line Height](#read-the-current-line-height)
- [Formatting Behavior](#formatting-behavior)
- [Line Height in the Block Schema](#line-height-in-the-block-schema)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Rendering Considerations](#rendering-considerations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

Line height controls the vertical spacing between lines of text. The .NET MAUI Rich Text Editor (`SfRichTextEditor`) provides a `LineHeight` toolbar item and a matching API so users and apps can set spacing for paragraphs, headings, and other block-level content.

## Enable Line Height

Add the `LineHeight` toolbar item. It opens a dropdown that applies or resets the line height of the selected block-level content.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="Alignment" />
        <rte:RichTextToolbarItem Type="LineHeight" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.LineHeight });
```

## Configuration Options

| Member | Type | Description |
|---|---|---|
| `LineHeightItems` | `IList<string>` | Values shown in the dropdown. Default: `1`, `1.15`, `1.5`, `2`, `2.5`, `3` |
| `LineHeight` | `LineHeightInfo` | Output property for the line height of the block under the cursor. Bind it one-way-to-source |
| `ApplyLineHeight(string? value)` | method | Applies a line height to the selected blocks, or clears it with `null` or an empty string |

## Customize the Line Height List

```xaml
<rte:SfRichTextEditor x:Name="richTextEditor" ShowToolbar="True">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="LineHeight" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

```csharp
richTextEditor.LineHeightItems = new List<string> { "1", "1.25", "1.5", "1.75", "2" };
```

Values are CSS line-height values. Unitless numbers, such as `1.5`, scale with the font size and are the recommended choice.

## Apply Line Height from Code

```csharp
// Apply 1.5 to every block in the selection
richTextEditor.ApplyLineHeight("1.5");

// Use a fixed height
richTextEditor.ApplyLineHeight("24px");

// Reset to the default (removes the inline style)
richTextEditor.ApplyLineHeight(null);
```

## Read the Current Line Height

`LineHeight` reports the line height of the block under the cursor as a `LineHeightInfo`:

| Property | Description |
|---|---|
| `Value` | The active CSS value, such as `"1.5"`. An empty string means the default (no inline style) |
| `HasMixedValues` | `true` when the selection spans blocks with different line heights; `Value` is then empty |

```xaml
<rte:SfRichTextEditor LineHeight="{Binding CurrentLineHeight, Mode=OneWayToSource}" />
```

```csharp
public LineHeightInfo? CurrentLineHeight { get; set; }
```

## Formatting Behavior

- Line height applies to **every block-level node in the selection**, such as paragraphs, headings, and blockquotes, not to individual words.
- Choosing the default entry, or calling `ApplyLineHeight(null)`, removes the inline style.
- The setting travels with the content in the HTML or schema output.

## Line Height in the Block Schema

In schema mode (`TValue="Schema"`), `ParagraphAttrs`, `HeadingAttrs`, and `BlockQuoteAttrs` store the value. Paragraph and heading attributes expose a `LineHeight` string.

```csharp
new ParagraphNode
{
    Attrs = new ParagraphAttrs { LineHeight = "1.5" },
    Children = new List<InlineNode> { new TextNode { Text = "Readable body text." } }
};
```

See [schema block](schema-block.md).

## Use Cases and Patterns

- **Professional formatting** — Use `1.15` or `1.5` for business documents.
- **Publishing** — Offer a short list with consistent values.
- **Academic documents** — Provide `2` for double spacing.
- **Accessibility improvements** — Offer `1.5` or higher for readers who need more spacing.
- **Readability optimization** — Increase line height for long paragraphs on small screens.

## Rendering Considerations

- Heights are rendered by the editor's web view, so unitless values follow the font size of each block.
- Fixed values such as `24px` do not scale when the font size changes.
- Exported [Word](word-import-export.md) and [PDF](pdf-export.md) files use the conversion service to render spacing, so check the result in those formats.

## Troubleshooting

### The LineHeight item is missing
Populating `ToolbarItems` replaces the defaults. Add `LineHeight` explicitly.

### The dropdown shows my old values
Assign `LineHeightItems` before or after the editor loads; it refreshes when changed.

### `LineHeight` stays `null`
It updates when the cursor is in a block. Bind it with `Mode=OneWayToSource` and place the cursor in text.

### Spacing differs in the exported file
Export services may not honor every CSS value. Prefer unitless values.

## Best Practices

- Offer a small list of values (four to six).
- Prefer unitless numbers.
- Pair line height with [paragraph and heading formatting](formatting-and-customization.md) for a consistent style.
- Use `HasMixedValues` to show a "mixed" state in custom UI.

## Next Steps

- Learn [formatting and customization](formatting-and-customization.md)
- Configure the toolbar in [toolbar configuration](toolbar.md)
- Structure content with [schema block](schema-block.md)
- Export with [PDF export](pdf-export.md) or [Word export](word-import-export.md)
