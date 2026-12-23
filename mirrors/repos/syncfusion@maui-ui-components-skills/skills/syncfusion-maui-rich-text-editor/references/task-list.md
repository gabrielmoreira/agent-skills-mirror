# Task List

## Table of Contents
- [Overview](#overview)
- [Enable Task Lists](#enable-task-lists)
- [Authoring Workflow](#authoring-workflow)
- [Check State Behavior](#check-state-behavior)
- [Programmatic Control](#programmatic-control)
- [Formatting Behavior](#formatting-behavior)
- [Task Lists in the Block Schema](#task-lists-in-the-block-schema)
- [Rendering Considerations](#rendering-considerations)
- [Import and Export Considerations](#import-and-export-considerations)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

A task list is an interactive checklist inside the .NET MAUI Rich Text Editor (`SfRichTextEditor`). Each item has a checkbox that users can check or uncheck, and the item text stays editable. Use it for action items, plans, and checklists that live inside rich content.

## Enable Task Lists

Add the `TaskList` toolbar item.

### XAML

```xaml
<rte:SfRichTextEditor ShowToolbar="True" TValue="HTML">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="BulletList" />
        <rte:RichTextToolbarItem Type="NumberList" />
        <rte:RichTextToolbarItem Type="TaskList" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor { ShowToolbar = true };
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.TaskList });
```

## Authoring Workflow

1. Place the cursor in a paragraph, or select several paragraphs.
2. Tap the `TaskList` toolbar item. The paragraphs become checklist items.
3. Type the task text. Press Enter to add the next item.
4. Tap an item's checkbox to mark it done.
5. Tap `TaskList` again on the same items to turn them back into normal paragraphs.

## Check State Behavior

- Tapping a checkbox toggles the item between checked and unchecked.
- The state is stored with the item, so it is kept in saved HTML and in the block schema (`TaskItemAttrs.Checked`).
- Editing the text of an item does not change its checked state.

## Programmatic Control

```csharp
// Toggle the current paragraph or selection as a task list
richTextEditor.ToggleTaskList();
```

`ToggleTaskList()` is the method behind the toolbar item. You can call it from your own button:

```xaml
<Button Text="Checklist" Clicked="OnChecklistClicked" />
```

```csharp
private void OnChecklistClicked(object? sender, EventArgs e) => richTextEditor.ToggleTaskList();
```

## Formatting Behavior

- Text inside a task item can use inline formatting such as bold, italic, [inline code](inline-code.md), and hyperlinks.
- Formatting is preserved when you toggle between checked and unchecked.
- Use [clear format](clear-format.md) to remove inline formatting from task text without removing the checklist.

## Task Lists in the Block Schema

In schema mode (`TValue="Schema"`), a checklist is a `TaskListNode` whose `Children` are `TaskItemNode` items. Each item has `Attrs.Checked` and block `Children`, such as a `ParagraphNode`.

```csharp
using Syncfusion.Maui.RichTextEditor;

new TaskListNode
{
    Children = new List<TaskItemNode>
    {
        new TaskItemNode
        {
            Attrs = new TaskItemAttrs { Checked = true },
            Children = new List<BlockNode>
            {
                new ParagraphNode
                {
                    Children = new List<InlineNode> { new TextNode { Text = "Write the agenda" } }
                }
            }
        },
        new TaskItemNode
        {
            Attrs = new TaskItemAttrs { Checked = false },
            Children = new List<BlockNode>
            {
                new ParagraphNode
                {
                    Children = new List<InlineNode> { new TextNode { Text = "Send the invitations" } }
                }
            }
        }
    }
};
```

See [schema block](schema-block.md).

## Rendering Considerations

- Checkboxes are drawn by the editor. Change their fill color with `TaskListFillColor`. See [color customization](color-customization.md).

## Import and Export Considerations

- **Markdown** — Check how checked and unchecked items appear in your exported file. See [Markdown import and export](markdown-import-export.md).
- **Word and PDF** — The editor HTML is sent to your conversion service. Verify that your service renders the checkboxes the way you expect. See [Word import and export](word-import-export.md) and [PDF export](pdf-export.md).
- **Paste** — Pasted content passes through [paste cleanup](paste-cleanup.md). Check that pasted checklists keep their structure with your settings.

## Use Cases and Patterns

- **Task tracking** — Keep to-dos inside notes.
- **Meeting action items** — Add owners with [mentions](mentions.md) and mark them done.
- **Project plans** — Group tasks under [collapsible sections](collapsible-sections.md).
- **Process documentation** — Use checklists as step lists.
- **AI-generated checklists** — Ask the [AI Assistant](ai-assistant.md) with the `AIQuery` suggestion "Create a task tracker".

## Limitations

- A task item is either checked or unchecked; the state is a single `bool` (`TaskItemAttrs.Checked`).
- Checkbox color is one editor-wide value (`TaskListFillColor`), not per item.
- Exported formats depend on the converter or service you use, so verify checklists in the target format.

## Troubleshooting

### The TaskList item is missing
Populating `ToolbarItems` replaces the defaults. Add `TaskList` explicitly.

### Checkboxes are hard to see
Change `TaskListFillColor` and check contrast with `EditorBackgroundColor`.

### The checked state is not saved
Save the content from `Value`. In HTML mode the state is stored in the HTML; in schema mode read `TaskItemAttrs.Checked`.

### The list turns back into paragraphs
The toolbar item toggles. Tapping it on an existing checklist removes the list formatting.

## Best Practices

- Keep each task short and start with a verb.
- Use one checklist per topic and headings to separate topics.
- Choose a `TaskListFillColor` with good contrast in both themes.
- Test your Markdown round trip if you export checklists.

## Next Steps

- Style checkboxes with [color customization](color-customization.md)
- Export checklists with [Markdown import and export](markdown-import-export.md)
- Keep pasted checklists clean with [paste cleanup](paste-cleanup.md)
- Learn the other list types in [formatting and customization](formatting-and-customization.md) and [list style picker](list-style-picker.md)
