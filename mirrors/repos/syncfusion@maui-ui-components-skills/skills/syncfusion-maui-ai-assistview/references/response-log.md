# Response Log

The response log is an optional feature that shows how a response was produced. It shows a small details pill with measurements such as duration and tokens.

## Table of Contents
- [Response Log](#response-log)
- [Response Log Events](#response-log-events)

---

## Response Log

The host app measures and supplies the data. The control adds no network calls, estimation, persistence, or exporters. `null` means "not available". Zero is a measured value.

| Property | Type | Default | Description |
|---|---|---|---|
| `SfAIAssistView.ShowResponseLog` | `bool` | `false` | Shows a details trigger on terminal responses |
| `SfAIAssistView.ResponseLogTemplate` | `DataTemplate` | `null` | Custom pill content. Binding context is `AssistResponseLog` |
| `SfAIAssistView.ResponseLogDetailsTemplate` | `DataTemplate` | `null` | Custom details body. Binding context is `AssistResponseLog` |
| `AssistItem.ResponseLog` | `AssistResponseLog` | `null` | The snapshot for one response |

For a custom item type, use `AssistResponseLogProperties.SetResponseLog(item, log)` and `GetResponseLog(item)`.

### AssistResponseLog

Create it with `new AssistResponseLog(AssistResponseLogOutcome outcome)`. All other members are `init`-only.

| Member | Type | Description |
|---|---|---|
| `Outcome` | `AssistResponseLogOutcome` | `Completed`, `Stopped`, `Failed`, or `Filtered` |
| `RunId` | `string?` | Attempt id. Use a new one per retry |
| `ConversationId` | `string?` | Conversation id, not a user identity |
| `Model` / `Provider` | `string?` | Model and provider display name. Never an endpoint |
| `CompletedAt` | `DateTimeOffset?` | Completion time |
| `Duration` | `TimeSpan?` | Time from submission to outcome |
| `TimeToFirstToken` | `TimeSpan?` | Time until first content arrived |
| `TimeToFirstContentPainted` | `TimeSpan?` | Time until first content was painted |
| `OutputTokensPerSecond` | `double?` | Output speed |
| `InputTokens` / `CachedInputTokens` / `OutputTokens` | `long?` | Token counts. Cached tokens are part of input |
| `ToolCallCount` | `int?` | Unique tool calls in this attempt |
| `IsTokenUsageEstimated` | `bool` | `true` when token counts are estimates |

Negative values are stored as `null`.

### XAML

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView" ShowResponseLog="True" />
```

### C#

```csharp
sfAIAssistView.ShowResponseLog = true;

response.ResponseLog = new AssistResponseLog(AssistResponseLogOutcome.Completed)
{
    Model = "my-model",
    Duration = TimeSpan.FromSeconds(2.4),
    TimeToFirstToken = TimeSpan.FromMilliseconds(420),
    InputTokens = 120,
    OutputTokens = 310,
    ToolCallCount = 1
};
```

> **Note:** Replace the snapshot on the UI thread. To change it, assign a new `AssistResponseLog`.

---

## Response Log Events

| Event | Args | Description |
|---|---|---|
| `ResponseLogOpening` | `ResponseLogOpeningEventArgs` | Raised before details open. Set `Cancel = true` to stop. No async deferral |
| `ResponseLogOpened` | `ResponseLogEventArgs` | Raised when the details open |
| `ResponseLogClosed` | `ResponseLogClosedEventArgs` | Raised once when an opened panel closes |

`ResponseLogEventArgs` has `AssistItem` (`IAssistItem`) and `ResponseLog` (`AssistResponseLog`).

```csharp
sfAIAssistView.ResponseLogOpening += (s, e) =>
{
    if (e.ResponseLog.Outcome == AssistResponseLogOutcome.Failed)
    {
        e.Cancel = true;
    }
};
```
