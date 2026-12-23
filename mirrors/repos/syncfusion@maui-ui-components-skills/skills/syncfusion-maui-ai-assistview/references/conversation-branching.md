# Conversation branching

## Overview

Branching lets a user branch a conversation from any AI response. The control adds a new `AssistConversationItem` that holds a copy of the messages up to the branch point, and the chat shows a "continued from" banner.

## Table of Contents

- [Enable branching](#enable-branching)
- [How a branch is created](#how-a-branch-is-created)
- [Events](#events)
- [Properties](#properties)
- [Notes](#notes)

---

## Enable branching

Branching is off by default. Turn it on, and keep `AllowBranchToNewChat` at `true` (the default) so the response menu shows the branch action.

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           ConversationItemsSource="{Binding Conversations}"
                           EnableConversationBranching="True"
                           AllowBranchToNewChat="True"
                           MaxVersionsPerMessage="10" />
```

```csharp
sfAIAssistView.EnableConversationBranching = true;
sfAIAssistView.AllowBranchToNewChat = true;
sfAIAssistView.MaxVersionsPerMessage = 10;
```

`ShowTimeBreak` must also be `true`, because the branch is created when the user sends the next request.

Set `RequestItem` on each response to the request it answers. The control uses this link to find the branch point. A response without it cannot be branched.

---

## How a branch is created

1. The user opens the context menu of a response and picks **Branch in new chat**.
2. The control marks that response as the branch point.
3. The user sends the next request.
4. The control raises `ConversationBranching` with a proposed title of `Branch · <current title>`. Handlers can change the title or agent, or cancel.
5. The control creates a new `AssistConversationItem` with a copy of the messages up to the branch point, adds it to `ConversationItemsSource`, sets the title of the conversation on screen to `ProposedTitle`, and raises `ConversationBranched`.

The menu action does nothing while a response is loading, and the branch point must be a response, not a request.

Read `SfAIAssistView.ActiveConversationItem` to get the conversation on screen.

---

## Events

### ConversationBranching

Raised before the branch is created. Args: `ConversationBranchingEventArgs` (cancelable).

| Property | Type | Description |
|---|---|---|
| `SourceItem` | `IAssistItem` | Response used as the branch point |
| `SourceConversation` | `AssistConversationItem?` | Conversation that holds it |
| `ProposedTitle` | `string` (settable) | Title for the new conversation |
| `InheritedAgent` | `AssistAgent?` (settable) | Agent the branch uses |
| `Cancel` | `bool` | Set to `true` to stop the branch |

```xaml
<syncfusion:SfAIAssistView ConversationBranching="OnBranching"
                           ConversationBranched="OnBranched" />
```

```csharp
private void OnBranching(object sender, ConversationBranchingEventArgs e)
{
    e.ProposedTitle = $"Branch: {e.SourceConversation?.Title}";
    // e.Cancel = true; // block branching
}
```

### ConversationBranched

Raised after the new conversation is created. It is not raised when the branch was canceled. Args: `ConversationBranchedEventArgs`.

| Property | Type | Description |
|---|---|---|
| `SourceItem` | `IAssistItem` | Branch point response |
| `SourceConversation` | `AssistConversationItem?` | Original conversation |
| `BranchedConversation` | `AssistConversationItem` | The conversation item the control created |

```csharp
private void OnBranched(object sender, ConversationBranchedEventArgs e)
{
    SaveConversation(e.BranchedConversation);
}
```

---

### ConversationProvenanceTapped

Raised when the user taps the "continued from" banner. Args: `ConversationProvenanceTappedEventArgs`.

| Property | Type | Description |
|---|---|---|
| `BranchedConversation` | `AssistConversationItem` | The conversation whose banner was tapped |
| `SourceConversation` | `AssistConversationItem?` | Source, or `null` if it was deleted |
| `SourceConversationTitle` | `string?` | Source title |
| `Handled` | `bool` | Set to `true` to skip the default navigation |

By default, a tap opens the source conversation. If the source is no longer in `ConversationItemsSource`, the control shows a toast.

```csharp
sfAIAssistView.ConversationProvenanceTapped += (s, e) =>
{
    if (e.SourceConversation == null)
        e.Handled = true; // show your own message
};
```

---
## Properties

| Property | Type | Default | Description |
|---|---|---|---|
| `EnableConversationBranching` | `bool` | `false` | Turns on versions and branching |
| `AllowBranchToNewChat` | `bool` | `true` | Controls the branch action. It also needs `EnableConversationBranching` |
| `MaxVersionsPerMessage` | `int` | `10` | Versions kept for one message. Recording another version at the limit removes the oldest |
| `ActiveConversationItem` | `AssistConversationItem?` | `null` | Conversation on screen (read-only) |

## Notes

- With branching on, edited requests and retried responses can be recorded as versions, up to `MaxVersionsPerMessage`.
- The new conversation is added to `ConversationItemsSource`.
