# Context Usage Indicator

The context usage indicator shows how much of the model's context window the conversation uses. It sits in the prompt footer and shows a compact meter. Tapping or hovering it opens a popup with the token details.

## Table of Contents
- [Show the Indicator](#show-the-indicator)
- [AssistContextUsage](#assistcontextusage)
- [Indicator Properties](#indicator-properties)
- [Thresholds](#thresholds)
- [Update and Restore Usage](#update-and-restore-usage)
- [Open and Close the Details](#open-and-close-the-details)
- [Events and Commands](#events-and-commands)
- [Custom Templates](#custom-templates)
- [Notes](#notes)

---

## Show the Indicator

`SfAIAssistView.ContextUsageIndicator` returns the indicator hosted in the composer. `SfPromptInputView.ContextUsageIndicator` does the same for a standalone input. You do not create or add it. Set `Usage` and the indicator appears. `ContextUsageIndicator` is read-only, so you cannot assign it in XAML. Reach it from code-behind and set its members there.

```csharp
sfAIAssistView.ContextUsageIndicator.Usage = new AssistContextUsage(
    conversationId: "chat-1",
    modelDisplayName: "GPT-4o",
    contextTokens: 42_000,
    contextWindow: 128_000);
```

The indicator is hidden unless `Usage.ContextWindow` is greater than `0`.

---

## AssistContextUsage

`AssistContextUsage` is an immutable snapshot. Build a new one for each update. Unknown values stay `null`.

| Constructor parameter | Type | Default | Description |
|---|---|---|---|
| `conversationId` | `string` | required | Your conversation ID. Null or blank becomes `""` |
| `runId` | `string?` | `null` | Run that produced the usage |
| `messageId` | `string?` | `null` | Message the usage belongs to |
| `providerId` | `string?` | `null` | Provider ID |
| `modelId` | `string?` | `null` | Model ID that was measured |
| `modelDisplayName` | `string?` | `null` | Model name shown in the details |
| `contextTokens` | `long?` | `null` | Tokens now in the context window |
| `contextWindow` | `long?` | `null` | Model capacity in tokens |
| `inputTokens` | `long?` | `null` | Response input tokens |
| `outputTokens` | `long?` | `null` | Response output tokens |
| `cachedInputTokens` | `long?` | `null` | Cached part of the input |
| `reasoningTokens` | `long?` | `null` | Reasoning tokens |
| `isEstimated` | `bool` | `false` | `true` if any number is an estimate |

The same names are read-only properties on the object. The constructor never throws. A negative count becomes `0`. A capacity of `0` or less becomes `0`.

> **Note:** `contextTokens` is the current window size, not the total you were billed.

---

## Indicator Properties

| Property | Type | Default | Description |
|---|---|---|---|
| `Usage` | `AssistContextUsage?` | `null` | The current snapshot |
| `WarningThreshold` | `double` | `80` | Percent at which the warning state starts |
| `CriticalThreshold` | `double` | `95` | Percent at which the critical state starts |
| `IndicatorTemplate` | `DataTemplate?` | `null` | Custom compact view |
| `PopupTemplate` | `DataTemplate?` | `null` | Custom details view |
| `IsOpen` | `bool` | `false` | Whether the details are open (two-way) |
| `UsageUpdatedCommand` | `ICommand?` | `null` | Receives `UsageUpdatedEventArgs` |
| `UsagePercentage` | `double?` | computed | Read-only. `contextTokens / contextWindow * 100`. It can pass 100. It is `null` if either value is unknown |

---

## Thresholds

The meter changes state at the two thresholds. Invalid values are replaced by the defaults:

- `WarningThreshold` must be positive and below `CriticalThreshold`. Otherwise it resets to `80`.
- `CriticalThreshold` must be at most `100` and above `WarningThreshold`. Otherwise it resets to `95`.

```csharp
var indicator = sfAIAssistView.ContextUsageIndicator;
indicator.WarningThreshold = 70;
indicator.CriticalThreshold = 90;
```

---

## Update and Restore Usage

Assign a new snapshot after each response.

```csharp
indicator.Usage = new AssistContextUsage(
    "chat-1",
    contextTokens: response.TotalContextTokens,
    contextWindow: 128_000,
    inputTokens: response.InputTokens,
    outputTokens: response.OutputTokens);
```

When the user opens a saved chat, call `RestoreUsage`. It closes the details and sets `Usage` without announcing a threshold crossing. Pass `null` to clear the usage. It does not save or load data for you.

```csharp
indicator.RestoreUsage(savedUsage);
```

---

## Open and Close the Details

```csharp
indicator.Open();   // Opens only if the indicator is attached, enabled, visible, and has usage
indicator.Close();  // Safe to call many times
```

You can also bind `IsOpen`. The details do not open while another composer popup (model picker, attachment menu, thinking mode) is open.

---

## Events and Commands

`UsageUpdated` fires after `Usage` is replaced with a different snapshot. If `UsageUpdatedCommand` can run, the command receives the args and the event does not fire.

| Member | Type | Description |
|---|---|---|
| `UsageUpdated` | `EventHandler<UsageUpdatedEventArgs>` | Usage replaced |
| `UsageUpdatedEventArgs.OldUsage` | `AssistContextUsage?` | Previous snapshot |
| `UsageUpdatedEventArgs.NewUsage` | `AssistContextUsage?` | New snapshot |

```csharp
indicator.UsageUpdated += (s, e) =>
{
    if (e.NewUsage?.IsEstimated == true) { /* show an "approx." label */ }
};
```

---

## Custom Templates

Both templates use the indicator as `BindingContext`. Bind to `Usage`, `UsagePercentage`, and so on.

```xaml
<DataTemplate x:Key="UsageText">
    <Label Text="{Binding UsagePercentage, StringFormat='{0:F0}% used'}" />
</DataTemplate>
```

```csharp
indicator.IndicatorTemplate = (DataTemplate)Resources["UsageText"];
```

---

## Notes

- `SfAIAssistView.ContextUsageIndicator` is one stable instance hosted in the active default composer.
- The footer places the agent selector, model picker, thinking mode, and indicator in one row. On narrow widths, the actions move to a second row.
- The details show the measured model and the model that will serve the next request.
