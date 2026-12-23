# Mentions

## Table of Contents
- [Overview](#overview)
- [Enable Mentions](#enable-mentions)
- [Trigger Configuration](#trigger-configuration)
- [Suggestion Provider Configuration](#suggestion-provider-configuration)
- [Custom Entity Support](#custom-entity-support)
- [Item Templates](#item-templates)
- [Mentions in the Block Schema](#mentions-in-the-block-schema)
- [Complete Example](#complete-example)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

Mentions let users tag people or other entities inside the .NET MAUI Rich Text Editor (`SfRichTextEditor`). When the user types a trigger character, such as `@`, a suggestion popup opens next to the cursor. Typing after the trigger filters the list, and choosing an item inserts the mention into the text as a single unit.

Mentions need no toolbar item. Set `MentionItems` and the feature is active.

## Enable Mentions

Assign a collection to `MentionItems`. Optionally set `DisplayMemberPath` to choose which property is shown.

| Property | Type | Default | Description |
|---|---|---|---|
| `MentionItems` | `IEnumerable?` | `null` | Items offered in the suggestion popup. With `null`, no popup opens |
| `DisplayMemberPath` | `string?` | `null` | Property path on each item used as the label. When `null`, the item's `ToString()` is used |
| `MentionItemTemplate` | `DataTemplate?` | `null` | Custom template for rows in the popup |
| `MentionTriggerCharacter` | `string` | `"@"` | The single character that opens the popup |

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      MentionItems="{Binding Users}"
                      DisplayMemberPath="Name"
                      MentionTriggerCharacter="@" />
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

public class Person
{
    public string Name { get; set; } = string.Empty;
}

SfRichTextEditor richTextEditor = new SfRichTextEditor
{
    MentionItems = new List<Person>
    {
        new Person { Name = "Alice Johnson" },
        new Person { Name = "Bob Smith" },
        new Person { Name = "Carol White" }
    },
    DisplayMemberPath = nameof(Person.Name)
};
```

## Trigger Configuration

`MentionTriggerCharacter` must be exactly **one** non-whitespace Unicode character. Empty strings, whitespace, and multi-character strings are rejected. The default is `@`.

```xaml
<!-- Use # to reference topics -->
<rte:SfRichTextEditor MentionItems="{Binding Topics}"
                      DisplayMemberPath="Title"
                      MentionTriggerCharacter="#" />
```

Changing the trigger at runtime takes effect immediately.

## Suggestion Provider Configuration

- **Source** — Any `IEnumerable`. If it implements `INotifyCollectionChanged` (for example `ObservableCollection<T>`), an open popup refreshes when the collection changes, which suits lists loaded from a service.
- **Filtering** — As the user types after the trigger, items whose label **starts with** the typed text (case-insensitive) are shown. With nothing typed, the first items are shown.
- **Size** — The popup shows at most 25 rows. Lists larger than 1000 items are filtered on a background thread.
- **Selection** — Tapping a row inserts the mention at the trigger position, replacing the trigger and typed text.
- **No match** — The popup closes when no items match.

```csharp
public ObservableCollection<Person> Users { get; } = new();

public async Task LoadUsersAsync()
{
    foreach (Person user in await userService.GetUsersAsync())
    {
        Users.Add(user);   // The open popup refreshes.
    }
}
```

## Custom Entity Support

Mentions are not limited to people. Bind any entity type and choose the label with `DisplayMemberPath`, and pick a trigger that fits.

```csharp
public class Ticket
{
    public string Code { get; set; } = string.Empty;
}

richTextEditor.MentionItems = ticketService.GetOpenTickets();   // IEnumerable<Ticket>
richTextEditor.DisplayMemberPath = nameof(Ticket.Code);
richTextEditor.MentionTriggerCharacter = "#";
```

Nested paths such as `"Owner.Name"` are supported in `DisplayMemberPath`.

> N> The mention's stored identity is its label. Use labels that are unique within the list.

## Item Templates

Set `MentionItemTemplate` to replace the default row (label only). The row's binding context exposes a `Label` property.

```xaml
<rte:SfRichTextEditor MentionItems="{Binding Users}"
                      DisplayMemberPath="Name">
    <rte:SfRichTextEditor.MentionItemTemplate>
        <DataTemplate>
            <Grid Padding="12,8">
                <Label Text="{Binding Label}" FontAttributes="Bold" VerticalOptions="Center" />
            </Grid>
        </DataTemplate>
    </rte:SfRichTextEditor.MentionItemTemplate>
</rte:SfRichTextEditor>
```

## Mentions in the Block Schema

In schema mode (`TValue="Schema"`), a mention is a `MentionNode` (an inline node) with `MentionAttrs.Id` and `MentionAttrs.Label`. The label does not include the trigger character.

```csharp
new ParagraphNode
{
    Children = new List<InlineNode>
    {
        new TextNode { Text = "Please review, " },
        new MentionNode { Attrs = new MentionAttrs { Id = "alice", Label = "Alice Johnson" } }
    }
};
```

Use the `Id` to notify the right person when the content is saved. See [schema block](schema-block.md).

## Complete Example

```xaml
<rte:SfRichTextEditor x:Name="commentEditor"
                      TValue="HTML"
                      Value="{Binding CommentHtml, Mode=TwoWay}"
                      MentionItems="{Binding Teammates}"
                      DisplayMemberPath="Name"
                      MentionTriggerCharacter="@"
                      Placeholder="Write a comment. Type @ to mention a teammate.">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="InlineCode" />
        <rte:RichTextToolbarItem Type="TaskList" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

## Use Cases and Patterns

- **Team collaboration** — Tag colleagues in notes and tasks.
- **Comments and reviews** — Mention reviewers in review comments.
- **Dynamic references** — Use `#` for tickets, topics, or documents.
- **Entity lookups** — Offer customers, products, or projects as suggestions.
- **AI drafts with mentions** — Let the [AI Assistant](ai-assistant.md) write a draft, then add mentions manually before sending.

## Limitations

- The popup shows at most 25 matching items, and filtering is "starts with", not "contains".
- The mention identity is derived from its label, so duplicate labels are indistinguishable.
- The popup events (`MentionPopupOpening`, `MentionSelecting`, `MentionInserted`), `ImageMemberPath`, and `MentionKind` are internal and not available to applications.
- Only one trigger character is active at a time.

## Troubleshooting

### The popup never opens
`MentionItems` is `null` or empty, or the trigger character does not match `MentionTriggerCharacter`.

### The popup shows type names instead of labels
Set `DisplayMemberPath` to the property that holds the label, or override `ToString()` on the item type.

### My new trigger character is rejected
It must be a single non-whitespace character.

### New items are not shown while the popup is open
Use an `ObservableCollection<T>`. A plain `List<T>` does not notify the editor of changes.

### My template shows nothing
Bind to `Label`. Properties of your own item type are not the row binding context.

## Best Practices

- Use `ObservableCollection<T>` for lists loaded from a service.
- Keep labels short and unique.
- Choose a trigger that does not appear in normal text, for example `@` for people and `#` for tickets.
- Store the mention `Id` through the schema model when you need to notify users.
- Use [formatting and customization](formatting-and-customization.md) defaults so mentions look consistent with surrounding text.

## Next Steps

- Store structured mentions with [schema block](schema-block.md)
- Combine with the [AI Assistant](ai-assistant.md) for collaborative writing
- Configure the toolbar in [toolbar configuration](toolbar.md)
- Handle content changes with [events and interactions](events-and-interactions.md)
