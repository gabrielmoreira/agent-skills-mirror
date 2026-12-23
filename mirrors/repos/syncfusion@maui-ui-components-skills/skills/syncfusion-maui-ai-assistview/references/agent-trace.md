# Agent Trace

Agent Trace shows a step-by-step timeline of an agent run, so users can see how a response was produced. It is optional and is shown from a Trace action on each response.

## Table of Contents
- [Agent Trace](#agent-trace)
- [Build a Trace](#build-a-trace)
- [Agent Trace Events and Methods](#agent-trace-events-and-methods)
- [Enums](#enums)
- [Standalone SfAgentTrace](#standalone-sfagenttrace)

---

## Agent Trace

| Property | Type | Default | Description |
|---|---|---|---|
| `SfAIAssistView.ShowAgentTrace` | `bool` | `false` | Shows a Trace action on responses that have a trace |
| `SfAIAssistView.ShowAgentTraceContent` | `bool` | `false` | Shows the input, output, and error previews that the snapshot carries |
| `SfAIAssistView.ShowSlowestSpanMarker` | `bool` | `false` | Marks the slowest finished model or tool span |
| `SfAIAssistView.AgentTraceTemplate` | `DataTemplate` | `null` | Custom span row. Binding context is `AgentTraceSpan` |
| `SfAIAssistView.AgentTraceDetailsTemplate` | `DataTemplate` | `null` | Custom span details body. Binding context is `AgentTraceSpan` |
| `SfAIAssistView.AgentTraceOpenedCommand` | `ICommand` | `null` | Runs after the trace opens. Parameter is `AgentTraceEventArgs` |
| `AssistItem.AgentTrace` | `AgentTrace` | `null` | The trace snapshot for one response |

For custom items, use `AssistAgentTraceProperties.SetAgentTrace(item, trace)` and `GetAgentTrace(item)`.

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           ShowAgentTrace="True"
                           ShowAgentTraceContent="True"
                           ShowSlowestSpanMarker="True" />
```

```csharp
sfAIAssistView.ShowAgentTrace = true;
sfAIAssistView.ShowAgentTraceContent = true;
sfAIAssistView.ShowSlowestSpanMarker = true;
```

> **Note:** The control masks secrets in span input, output, attributes, and error text. Keys with names such as `key`, `token`, `secret`, `password`, `passwd`, `authorization`, or `credential` show as masked. Bearer tokens and `sk-`, `pk-`, `rk-` style keys are masked too. You do not configure this.

---

## Build a Trace

`AgentTrace` members (all get/set): `RunId`, `RetryCount`, `Status`, `StartedAt`, `Elapsed`, `Spans` (`IReadOnlyList<AgentTraceSpan>`), `InputTokens`, `OutputTokens`, `Cost` (`decimal?`), `IsCostEstimated`, `CurrencyCode`.

`AgentTraceSpan` members (all get/set): `Id`, `ParentId`, `Kind`, `Name`, `Detail`, `Model`, `Provider`, `Status`, `Start` and `Duration` (`TimeSpan?`), `InputTokens`, `OutputTokens`, `Cost`, `IsCostEstimated`, `RetryCount`, `ErrorCategory`, `InputPreview`, `OutputPreview`, `ErrorPreview`, `ErrorText`, `AgentName`, `TargetAgentName`, `Approval`, `ApprovedBy`, `Input`, `Output`, `Attributes`.

```csharp
response.AgentTrace = new AgentTrace
{
    RunId = "run-1",
    Status = AgentTraceStatus.Completed,
    Elapsed = TimeSpan.FromSeconds(3),
    Spans = new[]
    {
        new AgentTraceSpan { Id = "1", Kind = AgentTraceSpanKind.Agent, Name = "Planner",
                             Status = AgentTraceStatus.Completed,
                             Start = TimeSpan.Zero, Duration = TimeSpan.FromSeconds(3) },
        new AgentTraceSpan { Id = "2", ParentId = "1", Kind = AgentTraceSpanKind.Tool, Name = "search",
                             Status = AgentTraceStatus.Completed,
                             Start = TimeSpan.FromMilliseconds(200), Duration = TimeSpan.FromSeconds(1) }
    }
};
```

To convert OpenTelemetry spans, call `AgentTraceDetails.FromOpenTelemetrySpans(IEnumerable<AgentTraceSpanDetails>)`. It returns `IReadOnlyList<AgentTraceSpan>`. `AgentTraceSpanDetails` has `SpanId`, `ParentSpanId`, `Name`, `StartTimestamp`, `EndTimestamp`, `StatusCode`, `StatusMessage`, and `Attributes`. A span with no end time becomes `Running`. An `ERROR` status becomes `Failed`.

---

## Agent Trace Events and Methods

| Member | Description |
|---|---|
| `AgentTraceOpening` (`AgentTraceOpeningEventArgs`) | Before the trace opens. Set `Cancel = true` to stop. Has `Item`, `Trace`, `Trigger` |
| `AgentTraceOpened` (`AgentTraceEventArgs`) | After it opens. Has `Item`, `Trace`, `Trigger` |
| `AgentTraceSpanDetailsOpened` (`AgentTraceSpanEventArgs`) | A span's details opened. Has `Item`, `SpanId`, `Trigger`, `IsExpanded` |
| `AgentTraceSpanToggled` (`AgentTraceSpanEventArgs`) | A span expanded or collapsed |
| `AgentTraceClosed` (`AgentTraceClosedEventArgs`) | After it closes. Has `Item`, `Reason` |
| `ShowAgentTraceDetails(IAssistItem item)` | Opens a response's trace. Call on the UI thread |
| `HideAgentTrace()` | Closes the open trace |

`ShowAgentTraceDetails` does not open the trace when `ShowAgentTrace` is off, the item has no trace or is not part of the current conversation, or `AgentTraceOpening` is cancelled. Confirm with `AgentTraceOpened`.

```csharp
sfAIAssistView.AgentTraceClosed += (s, e) =>
{
    if (e.Reason == AgentTraceCloseReason.User) { /* ... */ }
};
sfAIAssistView.ShowAgentTraceDetails(response);
```

---

## Enums

| Enum | Values |
|---|---|
| `AgentTraceSpanKind` | `Custom`, `Agent`, `Model`, `Tool`, `Retrieval`, `Transfer`, `Approval` |
| `AgentTraceStatus` | `Queued`, `Running`, `Waiting`, `Paused`, `Completed`, `Failed`, `Cancelled` |
| `AgentTraceApprovalState` | `Pending`, `Waiting`, `Approved`, `Rejected` |
| `AgentTraceTrigger` | `Tap`, `Pointer`, `Keyboard`, `Programmatic` |
| `AgentTraceCloseReason` | `User`, `Programmatic`, `Replaced`, `ItemRemoved`, `Disabled`, `Unloaded` |

`AgentTraceTemplateContext` (the binding context of `SfAgentTrace.EmptyTemplate`) has `Data` (`AgentTrace?`), `State` (`IsEmpty`, `IsLoading`, `IsExpanded`), and `Actions` (`ExpandAll`, `CollapseAll` commands).

---

## Standalone SfAgentTrace

`SfAgentTrace` is a public `ContentView` that you can place in any page.

| Property | Type | Default |
|---|---|---|
| `Trace` | `AgentTrace` | `null` |
| `ShowContent` | `bool` | `false` |
| `Title` | `string` | `""` |
| `IsLoading` | `bool` | `false` |
| `FollowLive` | `bool` | `true` |
| `MotionEnabled` | `bool` | `true` |
| `Expanded` | `bool` | `true` |
| `ShowSlowestSpanMarker` | `bool` | `false` |
| `EmptyTemplate`, `RowTemplate`, `DetailsTemplate` | `DataTemplate` | `null` |

`EmptyTemplate` binds to `AgentTraceTemplateContext`. `RowTemplate` and `DetailsTemplate` bind to `AgentTraceSpan`.

Read-only: `IsDetailsOpen`.

Methods: `ShowSpanDetails(string)`, `ScrollToSpan(string)`, `SelectSpan(string)`, and `NextError()` return `bool`. `HideSpanDetails()`, `MergeSpans(IEnumerable<AgentTraceSpan>)`, `ExpandAll()`, and `CollapseAll()` return nothing.

Events: `SpanDetailsOpening` and `SpanToggling` (cancelable, `SfAgentTraceSpanCancelEventArgs`), `SpanDetailsOpened` and `SpanToggled` (`SfAgentTraceSpanEventArgs`), `DetailsClosed` (`EventArgs`), `FilterChanging` (`AgentTraceFilterChangingEventArgs` with `Kinds`, `Failed`, `Open`, `Cancel`).

```xaml
<syncfusion:SfAgentTrace Trace="{Binding Trace}" Title="Run" ShowContent="True" />
```
