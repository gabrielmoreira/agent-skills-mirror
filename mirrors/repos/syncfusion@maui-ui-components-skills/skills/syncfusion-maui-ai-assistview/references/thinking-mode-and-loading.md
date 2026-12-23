# Thinking Mode, Reasoning Summary and Loading Indicator

Users can pick a thinking mode before they send a prompt. `SfAIAssistView` can also show a collapsible "Thinking..." summary above a response. It also lets you choose the loading indicator shown while the app waits for a response.

## Table of Contents
- [Thinking Mode Picker](#thinking-mode-picker)
- [Reasoning Summary](#reasoning-summary)
- [Stream Reasoning and Answer Together](#stream-reasoning-and-answer-together)
- [Drive Reasoning Manually](#drive-reasoning-manually)
- [ReasoningInfo and ReasoningState](#reasoninginfo-and-reasoningstate)
- [Loading Indicator](#loading-indicator)

---

## Thinking Mode Picker

Define the modes the user can choose, such as "Fast" or "Deep". The picker stays hidden while `ThinkingModes` is empty or `null`. Your app reads the selection and applies it to its own AI request.

| Property | Type | Default | Description |
|---|---|---|---|
| `ThinkingModes` | `IList<AssistThinkingMode>` | empty | Options in the picker |
| `SelectedThinkingMode` | `AssistThinkingMode` | `null` | Current choice (two-way). Must be an item configured in `ThinkingModes`. `null` clears it |
| `ThinkingModePlacement` | `AssistThinkingModePlacement` | `Composer` | `Composer` (next to the editor) or `Toolbar` |
| `ThinkingModePickerTemplate` | `DataTemplate` | `null` | Entry-point content. Binding context is the control |
| `ThinkingModeItemTemplate` | `DataTemplate` | `null` | Option row. Binding context is the `AssistThinkingMode` |

`AssistThinkingMode` has `Text` (`string`) and `Description` (`string?`). Text must not be blank.

Event: `ThinkingModeSelectionChanged` (`ThinkingModeSelectionChangedEventArgs`) has `OldValue` and `NewValue`, both `AssistThinkingMode?`. It is not cancelable and is not raised when the selection does not change.

```csharp
var fast = new AssistThinkingMode { Text = "Fast", Description = "Quick answers" };
var deep = new AssistThinkingMode { Text = "Deep", Description = "More reasoning" };

sfAIAssistView.ThinkingModes = new List<AssistThinkingMode> { fast, deep };
sfAIAssistView.SelectedThinkingMode = fast;
sfAIAssistView.ThinkingModePlacement = AssistThinkingModePlacement.Toolbar;
sfAIAssistView.ThinkingModeSelectionChanged += (s, e) =>
{
    // e.NewValue?.Text
};
```

---

## Reasoning Summary

| Property | Type | Default | Description |
|---|---|---|---|
| `ShowReasoning` | `bool` | `false` | Shows reasoning summaries on responses |
| `ReasoningEffort` | `ReasoningEffort` | `Medium` | Effort hint for your AI provider |

`ReasoningEffort` values: `Low`, `Medium`, `High`. The control does not call a provider. Read this value and pass it to your own AI request.

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           ShowReasoning="True"
                           ReasoningEffort="High" />
```

```csharp
sfAIAssistView.ShowReasoning = true;
sfAIAssistView.ReasoningEffort = ReasoningEffort.High;
```

> **Note:** Every `AssistItem` has a read-only `Reasoning` property of type `ReasoningInfo`. `StartReasoning` and `AppendReasoning` do nothing when `ShowReasoning` is `false`.

---

## Stream Reasoning and Answer Together

`StreamResponseAsync` reads an `IAsyncEnumerable<AIResponseChunk>`. Reasoning chunks fill the summary. Text chunks are appended to `message.Text`. The summary completes before the first answer text appears.

| Type | Member | Description |
|---|---|---|
| `AIResponseChunk` | `AIResponseChunk(AIResponseChunkKind kind, string text)` | Creates one fragment |
| `AIResponseChunk` | `Kind`, `Text` | Read-only fragment data |
| `AIResponseChunkKind` | `Reasoning`, `Text` | Fragment kind |

```csharp
var response = new AssistItem { Text = string.Empty, IsRequested = false };
sfAIAssistView.AssistItems.Add(response);

await sfAIAssistView.StreamResponseAsync(response, GetChunksAsync(prompt), cancellationToken);

async IAsyncEnumerable<AIResponseChunk> GetChunksAsync(string prompt)
{
    yield return new AIResponseChunk(AIResponseChunkKind.Reasoning, "Checking the question. ");
    yield return new AIResponseChunk(AIResponseChunkKind.Text, "Here is the answer.");
}
```

Notes:
- Call it on the UI thread, after you add the response item.
- The `StopResponding` event cancels the stream.
- Provider and cancellation exceptions propagate after cleanup.

---

## Drive Reasoning Manually

| Method | Description |
|---|---|
| `StartReasoning(AssistItem message)` | Starts or restarts the summary and removes the loader |
| `AppendReasoning(AssistItem message, string chunk)` | Queues text for ordered, progressive reveal |
| `CompleteReasoning(AssistItem message)` | Completes and collapses the summary after queued text shows |
| `CompleteReasoningAsync(AssistItem message, CancellationToken cancellationToken = default)` | Awaitable version of `CompleteReasoning` |

```csharp
sfAIAssistView.StartReasoning(response);
sfAIAssistView.AppendReasoning(response, "Comparing the options. ");
await sfAIAssistView.CompleteReasoningAsync(response);
response.Text = "Option B fits best.";
```

---

## ReasoningInfo and ReasoningState

Read `item.Reasoning` to bind to or inspect the summary. All members are read-only except `IsExpanded`.

| Member | Type | Description |
|---|---|---|
| `State` | `ReasoningState` | Current phase |
| `Content` | `string` | Revealed plain text |
| `StartTime` / `EndTime` | `DateTime?` | UTC start and completion times |
| `Duration` | `int` | Elapsed whole seconds after completion |
| `IsBusy` | `bool` | `true` while `Thinking` or `Streaming` |
| `IsSectionVisible` | `bool` | `true` when `State` is not `Idle` |
| `IsContentVisible` | `bool` | `true` when expanded and content exists |
| `HeaderText` | `string` | "Thinking..." or "Thought for {Duration}s" |
| `IsExpanded` | `bool` | Gets or sets the expanded state. The summary expands while it runs and collapses on completion |

`ReasoningState` values: `Idle`, `Thinking`, `Streaming`, `Completed`.

---

## Loading Indicator

While a request waits for a response, the control shows a loader. Choose its look with `LoadingIndicatorType`.

| Property | Type | Default | Description |
|---|---|---|---|
| `ShowResponseLoader` | `bool` | `true` | Shows the loader while a response is pending |
| `LoadingIndicatorType` | `LoadingIndicatorType` | `TextWithIndicator` | Built-in indicator style |
| `LoadingMessages` | `IList<string>` | Localized "Understanding request", "Drafting response", "Almost ready" | Messages for the `Text` indicator |

`LoadingIndicatorType` values:

| Value | Look |
|---|---|
| `Dot` | Three bouncing dots |
| `Spinner` | Rotating circle |
| `Text` | Rotating text messages |
| `TextWithIndicator` | One message with animated trailing dots (default) |
| `Shimmer` | Skeleton placeholder with a shimmer effect |

Unknown values fall back to `TextWithIndicator`. If `LoadingMessages` is null or empty, the `Text` indicator falls back to a localized built-in message.

```xaml
<syncfusion:SfAIAssistView LoadingIndicatorType="Shimmer" />
```

```csharp
sfAIAssistView.LoadingIndicatorType = LoadingIndicatorType.Text;
sfAIAssistView.LoadingMessages = new List<string> { "Reading your prompt", "Writing the answer" };
```

> **Note:** `ResponseLoaderView` is a public `ContentView` used to host the loader. It has no extra members.
