# Collapsible Headings and Paragraphs

## Table of Contents
- [Overview](#overview)
- [Enable Collapsible Sections](#enable-collapsible-sections)
- [Supported Triggers](#supported-triggers)
- [Expand and Collapse Workflow](#expand-and-collapse-workflow)
- [Programmatic Methods](#programmatic-methods)
- [Collapsible Sections in the Block Schema](#collapsible-sections-in-the-block-schema)
- [Content Organization Guidance](#content-organization-guidance)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) supports collapsible sections. A heading or a paragraph acts as the **trigger**; the content that follows it is the **body**. Users expand or collapse the body from the trigger, and the document structure is preserved either way: collapsing only hides the body, it never deletes it.

Collapsible sections are useful for long documents where readers need to scan the outline first and open only the sections they need.

## Enable Collapsible Sections

Add the `CollapsibleBlock` toolbar item. It opens a dropdown that makes the current paragraph or heading the trigger of a collapsible section.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="CollapsibleBlock" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor
{
    ShowToolbar = true
};

richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.ParagraphFormat });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.Separator });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.CollapsibleBlock });
```

## Supported Triggers

| Trigger | How it is created |
|---|---|
| Paragraph | Choose the paragraph option from the `CollapsibleBlock` dropdown, or call `ToggleCollapsibleParagraphAsync()` |
| Heading level 1 to 4 | Choose a heading level from the dropdown |
| Heading level 1 to 6 | Call `ToggleCollapsibleHeadingAsync(level)`; values outside 1–6 are clamped to that range |

> N> The toolbar dropdown offers heading levels 1 to 4. Levels 5 and 6 are available only through `ToggleCollapsibleHeadingAsync`.

## Expand and Collapse Workflow

1. Place the cursor in the paragraph or heading that should become the trigger.
2. Open the `CollapsibleBlock` dropdown and choose the paragraph or heading level.
3. The block becomes a collapsible trigger, and the body is the content placed under it.
4. Tap the trigger to collapse or expand the body.
5. Choose the same option again on an existing trigger to remove the collapsible container, or choose a different level to retarget it.

Collapsing hides the body without changing its content, so saved HTML or schema content still contains the full text.

## Programmatic Methods

All three methods return `Task<bool>`. The result is `true` when the command was dispatched to the editor.

| Method | Description |
|---|---|
| `ToggleCollapsibleParagraphAsync()` | Makes the current block a paragraph-triggered collapsible, or removes the container when it already is one |
| `ToggleCollapsibleHeadingAsync(int level)` | Makes the current block a heading-triggered collapsible at the given level, or removes or retargets an existing container |
| `ToggleCollapsibleStateAsync()` | Collapses the nearest collapsible section when it is expanded, or expands it when it is collapsed |

```csharp
// Turn the current block into a collapsible section triggered by a level 2 heading
await richTextEditor.ToggleCollapsibleHeadingAsync(2);

// Collapse or expand the section that contains the cursor
await richTextEditor.ToggleCollapsibleStateAsync();
```

A custom button that collapses the current section:

```xaml
<Button Text="Toggle section" Clicked="OnToggleSectionClicked" />
```

```csharp
private async void OnToggleSectionClicked(object? sender, EventArgs e)
{
    await richTextEditor.ToggleCollapsibleStateAsync();
}
```

## Collapsible Sections in the Block Schema

When the editor runs in schema mode (`TValue="Schema"`), a collapsible section is represented by block nodes:

| Node | Role |
|---|---|
| `CollapsibleNode` | The container. Its `Attrs.Collapsed` property tells whether the body is hidden |
| `CollapsibleHeaderNode` | Holds exactly one child: a `HeadingNode` or a `ParagraphNode` that acts as the trigger |
| `CollapsibleBodyNode` | Holds the body blocks |

The trigger type is not stored. It is derived from the header's single child: a `HeadingNode` means a heading trigger (the level comes from the heading), and a `ParagraphNode` means a paragraph trigger.

```csharp
using Syncfusion.Maui.RichTextEditor;

var section = new CollapsibleNode
{
    Attrs = new CollapsibleAttrs { Collapsed = true },
    Children = new List<BlockNode>
    {
        new CollapsibleHeaderNode
        {
            Children = new List<BlockNode>
            {
                new HeadingNode
                {
                    Attrs = new HeadingAttrs { Level = 2 },
                    Children = new List<InlineNode> { new TextNode { Text = "Release notes" } }
                }
            }
        },
        new CollapsibleBodyNode
        {
            Children = new List<BlockNode>
            {
                new ParagraphNode
                {
                    Children = new List<InlineNode> { new TextNode { Text = "Details are hidden until expanded." } }
                }
            }
        }
    }
};
```

See [schema block](schema-block.md) for the full binding model.

## Content Organization Guidance

- Use **heading triggers** for documents with a clear outline, and **paragraph triggers** for FAQ-style answers or short notes.
- Keep a consistent heading level for sibling sections so the outline stays predictable.
- Put a short summary in the trigger text so readers know what is inside before expanding it.
- Start long reference sections collapsed (in schema mode, `Collapsed = true`) and keep introductions expanded.

## Use Cases and Patterns

- **Technical documentation** — Collapse API detail sections under level 2 headings.
- **Knowledge base articles** — Use paragraph triggers for questions and the body for answers.
- **Meeting notes** — Collapse past agenda items while keeping the current one open.
- **Project specifications** — Group requirements by feature under heading triggers.
- **Long-form reports** — Let readers collapse appendix sections.
- **Educational content** — Hide worked answers until the learner expands them.

## Limitations

- The toolbar dropdown offers heading levels 1 to 4 only; levels 5 and 6 need `ToggleCollapsibleHeadingAsync`.
- The trigger holds exactly one heading or paragraph.
- `CollapsibleBlock` is a toolbar item and must be added explicitly when you provide your own `ToolbarItems`.

## Troubleshooting

### The CollapsibleBlock item is missing
Populating `ToolbarItems` replaces the defaults. Add `CollapsibleBlock` explicitly.

### `ToggleCollapsibleStateAsync` returns `false`
The editor has not finished initializing. Call it after the editor is loaded.

### Collapsed content looks deleted when saved
It is not deleted. The body is hidden but preserved, so reload the saved content and expand the section.

### A section cannot be removed
Choose the same trigger option again on the existing trigger, or call the matching toggle method, to remove the container.

## Best Practices

- Pair collapsible sections with [paragraph format](formatting-and-customization.md) headings so the outline is consistent.
- Keep triggers short and descriptive.
- Avoid deep nesting of long sections on small screens.
- Save content through `Value` as usual; no special handling is needed for collapsed sections.

## Next Steps

- Learn the schema model in [schema block](schema-block.md)
- Add headings and paragraph styles through [formatting and customization](formatting-and-customization.md)
- Combine with [horizontal lines](horizontal-line.md) and [blockquotes](blockquote.md) for long-form layouts
- Configure the toolbar with [toolbar configuration](toolbar.md)
