# Topic Mentions and Prompt Commands

Users can type `#` to mention a topic, or `/` to run a prompt command. A popup lists matches as they type. The control inserts the choice into the editor and tells your app, so you can add the topic or command context to the prompt.

## Table of Contents
- [Overview](#overview)
- [Topic Mentions](#topic-mentions)
- [Prompt Commands](#prompt-commands)
- [Standalone SfPromptInputView](#standalone-sfpromptinputview)
- [Customize the Autocomplete Overlay](#customize-the-autocomplete-overlay)
- [Notes](#notes)

---

## Overview

| Trigger | Data class (`SfAIAssistView`) | Collection | Event |
|---|---|---|---|
| `#` | `TopicItem` | `TopicItemsSource` | `TopicSelected` |
| `/` | `PromptCommand` | `PromptCommandItemsSource` | `PromptCommandSelected` |

`@` opens the agent list. See `references/agents.md`.

---

## Topic Mentions

Set `TopicItemsSource` to show topic suggestions after the user types `#`. The `#` must start the text or follow a space. When the user picks a topic, the editor shows `#` plus the topic `Text`.

### TopicItem

| Property | Type | Default | Description |
|---|---|---|---|
| `Text` | `string` | `""` | Name shown in the popup and inserted after `#` |
| `Description` | `string` | `""` | Short text shown under the name |
| `Context` | `string` | `""` | Extra instruction for your AI prompt. The control does not send it |

### XAML

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           TopicSelected="OnTopicSelected" />
```

### C#

```csharp
sfAIAssistView.TopicItemsSource = new List<TopicItem>
{
    new TopicItem { Text = "Sales", Description = "Quarterly sales data", Context = "Use the Q3 sales report." },
    new TopicItem { Text = "Support", Description = "Open tickets", Context = "Use the ticket summary." }
};

void OnTopicSelected(object? sender, TopicSelectedEventArgs e)
{
    // e.Topic is the chosen TopicItem.
    topicContexts.Add(e.Topic.Context);
}
```

`TopicSelected` fires after the topic is inserted. `TopicSelectedEventArgs.Topic` is the chosen item.

> **Note:** If the `TopicItemsSource` collection implements `INotifyCollectionChanged`, the popup updates when items change.

---

## Prompt Commands

Set `PromptCommandItemsSource` to show commands after the user types `/`. The `/` must start the text or follow white space or a new line.

When the user picks a command:

- The editor inserts `/{Name} ` and keeps the text before and after it.
- The editor placeholder changes to the command `Description`.
- `SelectedPromptCommand` holds the command until the user edits or removes the token.
- `PromptCommandSelected` fires.

### PromptCommand

| Property | Type | Default | Description |
|---|---|---|---|
| `Name` | `string` | `""` | Name shown in the popup and inserted after `/` |
| `Description` | `string` | `""` | Popup text, and the editor placeholder while the command is active |
| `Context` | `string` | `""` | Instruction your app adds to the prompt |

### C#

```csharp
sfAIAssistView.PromptCommandItemsSource = new List<PromptCommand>
{
    new PromptCommand { Name = "summarize", Description = "Summarize the text", Context = "Summarize in three bullets." },
    new PromptCommand { Name = "translate", Description = "Translate to French", Context = "Translate to French." }
};

sfAIAssistView.PromptCommandSelected += (s, e) =>
{
    // e.Command is null when the user removes the command.
    activeInstruction = e.Command?.Context ?? string.Empty;
};
```

### XAML

```xaml
<syncfusion:SfAIAssistView PromptCommandSelected="OnPromptCommandSelected" />
```

> **Note:** `SelectedPromptCommand` is read-only. You cannot set it from XAML or code. The event is for notification only. By the time it fires, the editor text and `SelectedPromptCommand` are already updated.

---

## Standalone SfPromptInputView

`SfPromptInputView` uses parallel types:

| `SfAIAssistView` | `SfPromptInputView` |
|---|---|
| `TopicItem` | `PromptTopicItem` (adds a public `Id` property) |
| `PromptCommand` | `PromptInputCommand` |
| `TopicItemsSource` | `PromptTopicItemsSource` |
| `PromptCommandItemsSource` | `PromptInputCommandItemsSource` |
| `SelectedPromptCommand` | `SelectedPromptInputCommand` |
| `TopicSelected` (`TopicSelectedEventArgs`) | `TopicSelected` (`PromptTopicSelectedEventArgs`, property `Topic`) |
| `PromptCommandSelected` | `PromptInputCommandSelected` (`PromptInputCommandSelectedEventArgs`, property `Command`) |

```xaml
<syncfusion:SfPromptInputView x:Name="promptInput"
                              TopicSelected="OnTopicSelected"
                              PromptInputCommandSelected="OnCommandSelected" />
```

```csharp
promptInput.PromptTopicItemsSource = new List<PromptTopicItem>
{
    new PromptTopicItem { Id = "sales", Text = "Sales", Description = "Quarterly sales data", Context = "Use the Q3 report." }
};
promptInput.PromptInputCommandItemsSource = new List<PromptInputCommand>
{
    new PromptInputCommand { Name = "summarize", Description = "Summarize the text", Context = "Summarize in three bullets." }
};
```

---

## Customize the Autocomplete Overlay

On `SfPromptInputView`, `PromptAutoSuggestionOverlay` configures the inline autocomplete overlay.

| Property | Type | Default | Description |
|---|---|---|---|
| `AutoSuggestionTemplate` | `DataTemplate` | `null` | Custom item template |
| `GroupHeaderTemplate` | `DataTemplate` | `null` | Custom group header (used when `AllowGrouping` is `true`) |
| `AllowGrouping` | `bool` | `false` | Groups items by category |
| `MinimumPrefixCharacters` | `int` | `1` | Characters the user types before suggestions show |
| `SuggestionOpenDelay` | `int` | `200` | Debounce before a suggestion query (ms) |
| `ItemSelectedCommand` | `ICommand` | `null` | Runs when the user picks an inline suggestion |
| `AutoSuggestions` | `IList<IPromptSuggestion>` | `null` | Inline suggestions. `PromptSuggestion` has `Text`, `ImageSource`, and `Category` |
| `CancelRequest` | `bool` | `true` | When `true`, picking a suggestion puts its text in the editor. When `false`, picking a suggestion sends it |
| `IsOpen` | `bool` | `false` | Whether the overlay is open (read-only for your code) |

For `SfAIAssistView`, see `references/autocomplete-suggestions.md`.

---

## Notes

- Mentions stay as plain text in the editor. Read `TopicItem.Context` and `PromptCommand.Context` yourself and add them to the prompt.
- Press Enter on a highlighted popup item to select it. Enter does not send the prompt while the `/` popup is open.
- Set the collections to `null` or empty to turn the feature off.
