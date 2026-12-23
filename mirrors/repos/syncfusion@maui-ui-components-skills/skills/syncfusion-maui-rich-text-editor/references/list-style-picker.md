# List Style Picker

## Table of Contents
- [Overview](#overview)
- [Enable the List Style Picker](#enable-the-list-style-picker)
- [Supported List Styles](#supported-list-styles)
- [User Experience](#user-experience)
- [Selection Behavior](#selection-behavior)
- [Toolbar Integration](#toolbar-integration)
- [List Styles in the Block Schema](#list-styles-in-the-block-schema)
- [Examples](#examples)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The list style picker lets users choose how bullets and numbers look. It is part of the `BulletList` and `NumberList` toolbar items of the .NET MAUI Rich Text Editor (`SfRichTextEditor`). It shows each style, marks the current one, and applies it to the list.

No extra property is needed. Adding `BulletList` or `NumberList` to the toolbar enables the style picker.

## Enable the List Style Picker

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="BulletList" />
        <rte:RichTextToolbarItem Type="NumberList" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="IncreaseIndent" />
        <rte:RichTextToolbarItem Type="DecreaseIndent" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.BulletList });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.NumberList });
```

## Supported List Styles

| List | Style value | Marker |
|---|---|---|
| Bullet | `disc` | Filled circle (default) |
| Bullet | `circle` | Hollow circle |
| Bullet | `square` | Square |
| Numbered | `decimal` | 1, 2, 3 (default) |
| Numbered | `lower-alpha` | a, b, c |
| Numbered | `upper-alpha` | A, B, C |
| Numbered | `lower-roman` | i, ii, iii |
| Numbered | `upper-roman` | I, II, III |
| Numbered | `lower-greek` | α, β, γ |

## User Experience

- On **Windows and Mac Catalyst**, each list item shows a list button and a dropdown arrow next to it. The arrow opens the style choices.
- On **Android and iOS**, the style choices appear in the overlay (grouped) toolbar as a picker column. See [toolbar grouping](toolbar-grouping.md).
- The style names are localized, so they follow the app's culture.

## Selection Behavior

- The picker starts on the default style (`disc` for bullets, `decimal` for numbers).
- Choosing a style applies it to the list at the cursor.
- The numbered style is stored with the list (`OrderedListAttrs.ListStyle`), so it is kept in schema content.

## Toolbar Integration

- Use `BulletList` and `NumberList` as usual; the picker is part of them.
- Pair them with `IncreaseIndent` and `DecreaseIndent` for nested lists.
- Add `TaskList` for checklists. See [task list](task-list.md).
- With `IsGrouped="True"`, the picker appears in the overlay menu.

## List Styles in the Block Schema

In schema mode (`TValue="Schema"`), `OrderedListNode.Attrs` (`OrderedListAttrs`) holds the numbered style in `ListStyle` as a string. A `null` value means the default (`decimal`). `OrderedListAttrs` also has `Order` and `Type`. `BulletListNode` exposes no `Attrs` property, so set the bullet style in the editor UI rather than in code.

```csharp
using Syncfusion.Maui.RichTextEditor;

new OrderedListNode
{
    Attrs = new OrderedListAttrs { ListStyle = "upper-roman" },
    Children = new List<ListItemNode>
    {
        new ListItemNode
        {
            Children = new List<BlockNode>
            {
                new ParagraphNode { Children = new List<InlineNode> { new TextNode { Text = "Introduction" } } }
            }
        }
    }
};
```

See [schema block](schema-block.md).

## Examples

### Business document toolbar

```xaml
<rte:SfRichTextEditor TValue="HTML" IsGrouped="True" Value="{Binding ContractHtml, Mode=TwoWay}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="NumberList" />
        <rte:RichTextToolbarItem Type="BulletList" />
        <rte:RichTextToolbarItem Type="IncreaseIndent" />
        <rte:RichTextToolbarItem Type="DecreaseIndent" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Use Cases and Patterns

- **Business documents** — Use `upper-alpha` and `lower-roman` for clauses.
- **Technical documentation** — Use `decimal` for steps and `square` for notes.
- **Publishing workflows** — Match house numbering styles.
- **Rich content authoring** — Mix bullet shapes by nesting level.

## Troubleshooting

### I do not see a style dropdown
Make sure `BulletList` or `NumberList` is in `ToolbarItems`. Populating `ToolbarItems` replaces the defaults.

### The picker looks different on phones
It is by design: mobile uses the overlay picker, desktop uses a dropdown. See [toolbar grouping](toolbar-grouping.md).

### Imported lists show the wrong numbering
Import services map list styles to HTML. Check the numbering in the editor after [Word import](word-import-export.md).

## Best Practices

- Use one numbering style per nesting level.
- Prefer `decimal` and `disc` for general content.
- Keep list markers readable at your minimum font size.
- Test the picker on each platform you ship.

## Next Steps

- Add checklists with [task list](task-list.md)
- Learn list basics in [formatting and customization](formatting-and-customization.md)
- Configure the toolbar in [toolbar configuration](toolbar.md) and [toolbar grouping](toolbar-grouping.md)
- Store list styles with [schema block](schema-block.md)
