# SfConversationView

## Overview

`SfConversationView` is a stand-alone conversation history drawer. Use it next to, or without, `SfAIAssistView`. Users can pick a conversation, pin, rename, archive, and delete it, search the history, and start a new or temporary chat. For the history panel built into `SfAIAssistView`, see [history.md](history.md).

## Table of Contents

- [Create a conversation view](#create-a-conversation-view)
- [Pin, rename, archive, and delete](#pin-rename-archive-and-delete)
- [Archive conversations](#archive-conversations)
- [Search, grouping, and sort order](#search-grouping-and-sort-order)
- [Properties](#properties)
- [Events and commands](#events-and-commands)
- [Methods](#methods)
- [Notes](#notes)

---

## Create a conversation view

```xaml
<syncfusion:SfConversationView x:Name="conversationView"
                               ConversationItemsSource="{Binding Conversations}"
                               Agents="{Binding Agents}"
                               DrawerWidth="320"
                               ConversationEmptyView="No conversations yet"
                               ConversationItemSelected="OnConversationSelected" />
```

```csharp
using Syncfusion.Maui.AIAssistView;

conversationView.ConversationItemsSource = new ObservableCollection<AssistConversationItem>
{
    new AssistConversationItem
    {
        Title = "Trip planning",
        DateTime = DateTime.Now,
        AssistItems = new ObservableCollection<IAssistItem>()
    }
};
```

`AssistConversationItem` has `Title`, `IsPinned` (default `false`), `IsArchived` (default `false`), `AssistItems`, `DateTime`, `SelectedAgent`, and `ContinuedFromTitle`.

---

## Pin, rename, archive, and delete

Users do these from the context menu of a conversation. Your app can also set `IsPinned` or `IsArchived` in code.

| Action | Event | Args |
|---|---|---|
| Pin or unpin | `ConversationItemPinned` | `ConversationItemPinChangedEventArgs`: `Item`, `IsPinned` |
| Rename | `ConversationItemRenamed` | `ConversationItemRenamedEventArgs`: `Item`, `OldTitle`, `NewTitle` |
| Delete | `ConversationItemDeleted` | `ConversationItemDeletedEventArgs`: `Item` |
| Archive or unarchive | `ConversationItemArchiveChanged` | `ConversationArchiveChangedEventArgs`: `Item`, `IsArchived` |

```csharp
conversationView.ConversationItemRenamed += (s, e) =>
    Save(e.Item, e.NewTitle);

conversationView.ConversationItemDeleted += (s, e) =>
    Remove(e.Item);
```

---

## Archive conversations

Set `AssistConversationItem.IsArchived` to hide a conversation from the main list. Archived conversations appear in a separate archived group.

```csharp
conversation.IsArchived = true;
```

When the user archives a pinned conversation from the menu, the control unpins it first. When the user taps an archived conversation, the control unarchives it and raises the archive event. Handle the archive event to save the new state.

```csharp
conversationView.ConversationItemArchiveChanged += (s, e) =>
{
    // e.Item — the conversation; e.IsArchived — the new state
    Save(e.Item);
};
```

`SfAIAssistView` raises the same notification as `ConversationArchiveChanged` (`ConversationArchiveChangedEventArgs`). There is no archive command property.

---

## Search, grouping, and sort order

- The drawer has a search entry. Tapping it raises `SearchHistorySelected` and `SearchHistorySelectedCommand`.
- The list groups conversations by `DateTime`: Today, Yesterday, Last week, Last month, and Older. Archived conversations sit in their own group at the end.
- Inside a group, pinned conversations come first. The rest sort by `DateTime`, newest first.

---

## Properties

| Property | Type | Default | Description |
|---|---|---|---|
| `ConversationItemsSource` | `IList<AssistConversationItem>` | `null` | Conversations to show (two-way) |
| `Agents` | `IList<AssistAgent>` | `null` | Agents for the agent list |
| `ConversationEmptyView` | `object` | `null` | Content when the list is empty |
| `DrawerWidth` | `double` | `320` | Width of the expanded drawer |
| `DefaultConversationDrawerViewWidthRequest` | `double` | `72` | Width of the collapsed drawer |
| `EnableLiquidGlassEffect` | `bool` | `false` | Enables the liquid glass effect |
| `ShowTooltip` | `bool` | `true` | Show tooltips |
| `TooltipTemplate` | `DataTemplate` | `null` | Custom tooltip |
| `ConversationHistoryPanel` | `ConversationHistoryPanel` (read-only) | – | The history panel |

---

## Events and commands

Each event has a command property with the same name plus `Command`, except `ConversationItemArchiveChanged`.

| Event | Args | Command |
|---|---|---|
| `ConversationItemSelected` | `ConversationItemSelectedEventArgs` (`Item`) | `ConversationItemSelectedCommand` |
| `ConversationHistoryItemSelected` | `ConversationItemSelectedEventArgs` (`Item`) | `ConversationHistoryItemSelectedCommand` |
| `AgentItemSelected` | `AgentItemSelectedEventArgs` (`Agent`) | `AgentItemSelectedCommand` |
| `ConversationItemPinned` | `ConversationItemPinChangedEventArgs` | `ConversationItemPinnedCommand` |
| `ConversationItemRenamed` | `ConversationItemRenamedEventArgs` | `ConversationItemRenamedCommand` |
| `ConversationItemDeleted` | `ConversationItemDeletedEventArgs` | `ConversationItemDeletedCommand` |
| `NewChatModeSelected` | `EventArgs` | `NewChatModeSelectedCommand` |
| `SearchHistorySelected` | `EventArgs` | `SearchHistorySelectedCommand` |
| `ConversationItemArchiveChanged` | `ConversationArchiveChangedEventArgs` | – |

---

## Methods

| Method | Description |
|---|---|
| `AddItem(IList<IAssistItem>? assistItem)` | Adds a conversation from a message list. The first message text becomes the title |
| `ClearSelection()` | Clears all selections |
| `RemoveSelection()` | Removes the current selection |
| `ClearAgentSelection()` | Clears the selected agent |
| `ClearConversationItemSelection()` | Clears the selected conversation |

---

## Notes

- Bind `ConversationItemsSource` to an `ObservableCollection<AssistConversationItem>` so the list updates on add and remove.
