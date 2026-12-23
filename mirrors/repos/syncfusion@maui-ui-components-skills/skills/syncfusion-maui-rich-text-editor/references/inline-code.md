# Inline Code

## Table of Contents
- [Overview](#overview)
- [Enable Inline Code](#enable-inline-code)
- [Authoring Workflow](#authoring-workflow)
- [Programmatic Control](#programmatic-control)
- [Rendering and Styling Behavior](#rendering-and-styling-behavior)
- [Inline Code vs Code Block](#inline-code-vs-code-block)
- [Markdown Interoperability](#markdown-interoperability)
- [Inline Code in the Block Schema](#inline-code-in-the-block-schema)
- [Examples](#examples)
- [Accessibility Guidance](#accessibility-guidance)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

Inline code formats a short run of text, such as a keyword, command, file name, or API member, as code inside a sentence. It is available in the .NET MAUI Rich Text Editor (`SfRichTextEditor`) as the `InlineCode` toolbar item and as a toggle method.

For multi-line snippets, use a [code block](code-blocks.md) instead.

## Enable Inline Code

Add the `InlineCode` toolbar item.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="InlineCode" />
        <rte:RichTextToolbarItem Type="CodeBlock" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.InlineCode });
```

## Authoring Workflow

1. Select the text to format, for example `dotnet build`.
2. Tap the `InlineCode` item. The selection is formatted as inline code.
3. Select the same text and tap the item again to remove the formatting.

## Programmatic Control

```csharp
// Applies or removes inline code formatting on the selected text
richTextEditor.ToggleInlineCode();
```

## Rendering and Styling Behavior

- Inline code is a **mark** on text, so it sits inside a paragraph, heading, list item, or task item and does not start a new block.
- It is rendered as a `<code>` element.
- The text color is set by `InlineCodeTextColor` (default red). See [color customization](color-customization.md).

```xaml
<rte:SfRichTextEditor InlineCodeTextColor="{AppThemeBinding Light=#B91C1C, Dark=#FCA5A5}" />
```

## Inline Code vs Code Block

| | Inline code | Code block |
|---|---|---|
| Toolbar item | `InlineCode` | `CodeBlock` |
| Scope | A few words inside a sentence | One or more full lines |
| Language | None | Selectable through `CodeBlockLanguages` |
| Method | `ToggleInlineCode()` | Toolbar item |

## Markdown Interoperability

Inline code is the editor's counterpart of a Markdown code span written with backticks. Use `InlineCode` for authoring and [Markdown import and export](markdown-import-export.md) to move content in and out of Markdown. Export a sample and verify the result in your target Markdown viewer.

```csharp
await richTextEditor.InsertMarkdownAsync("Run `dotnet build` to compile.");
```

## Inline Code in the Block Schema

In schema mode (`TValue="Schema"`), inline code is a `CodeMark` in the `Marks` list of a `TextNode`. The mark has no attributes.

```csharp
using Syncfusion.Maui.RichTextEditor;

new ParagraphNode
{
    Children = new List<InlineNode>
    {
        new TextNode { Text = "Run " },
        new TextNode { Text = "dotnet build", Marks = new List<Mark> { new CodeMark() } },
        new TextNode { Text = " to compile." }
    }
};
```

See [schema block](schema-block.md).

## Examples

### API documentation editor

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      InlineCodeTextColor="#B91C1C"
                      Value="{Binding DocsHtml, Mode=TwoWay}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="InlineCode" />
        <rte:RichTextToolbarItem Type="CodeBlock" />
        <rte:RichTextToolbarItem Type="ClearFormat" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Accessibility Guidance

- Do not rely on color alone to identify code; the code font also marks it. Choose an `InlineCodeTextColor` with at least 4.5:1 contrast against the editor background.
- Keep inline code short. Long runs are hard to read on narrow screens, so use a [code block](code-blocks.md).
- Do not use inline code only for emphasis; use bold or italic.

## Use Cases and Patterns

- **API documentation** — Mark class, method, and parameter names.
- **Technical blogs** — Mark commands in sentences.
- **Developer documentation** — Mark file paths and settings.
- **Command references** — Mark flags and keywords.
- **Knowledge articles** — Mark UI labels and error codes.

## Troubleshooting

### The InlineCode item is missing
Populating `ToolbarItems` replaces the defaults. Add `InlineCode` explicitly.

### Nothing changes when I tap the item
Select text first. The item formats the selected text.

### The code color is hard to read in dark mode
Set `InlineCodeTextColor` with `AppThemeBinding`.

### I want to remove code formatting and other formatting together
Use [clear format](clear-format.md).

## Best Practices

- Use inline code for short technical terms and code blocks for multi-line samples.
- Keep a consistent `InlineCodeTextColor`.
- Test a Markdown round trip if you export Markdown.
- Combine with [task lists](task-list.md) for checklists with commands.

## Next Steps

- Style it in [color customization](color-customization.md)
- Insert snippets with [code blocks](code-blocks.md)
- Move content with [Markdown import and export](markdown-import-export.md)
- Remove formatting with [clear format](clear-format.md)
