# Agent activity, tool calls, and approvals

## Overview

`SfAIAssistView` can show what an agent is doing. It has three cards:

- **Agent activity card**: run status, progress, and a list of steps.
- **Tool call card**: one tool call with its arguments, result, state, and duration.
- **Approval card**: asks the user to allow or deny a tool call before it runs.

## Table of Contents

- [Agent activity card](#agent-activity-card)
- [Tool call card](#tool-call-card)
- [Approval card](#approval-card)
- [Run state and run events](#run-state-and-run-events)
- [Events](#events)
- [Enums](#enums)
- [Custom templates](#custom-templates)

---

## Agent activity card

The card appears when `AgentRunStatus` is not `Idle` or `AgentSteps` has items. Your app owns the status. The control never changes it.

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           AgentName="Research Agent"
                           AgentRunStatus="Running"
                           AgentSteps="{Binding Steps}"
                           AllowPause="True"
                           AllowRetry="True"
                           ShowSteps="True" />
```

```csharp
using Syncfusion.Maui.AIAssistView;

var search = new AgentActivityStep("search", "Search the web", "3 sources");
search.Status = AgentStepStatus.Active;

sfAIAssistView.AgentSteps = new List<AgentActivityStep>
{
    search,
    new AgentActivityStep("summarize", "Summarize results")
};
sfAIAssistView.AgentRunStatus = AgentRunStatus.Running;

// Later
search.Status = AgentStepStatus.Completed;
```

| Property | Type | Default | Description |
|---|---|---|---|
| `AgentName` | `string` | `null` | Agent name in the card |
| `AgentRunStatus` | `AgentRunStatus` | `Idle` | Run status shown in the card |
| `AgentSteps` | `IList<AgentActivityStep>` | `null` | Steps shown in the card |
| `AgentProgress` | `double` (read-only) | – | Fraction of steps that are `Completed` or `Skipped`, 0 to 1 |
| `AllowPause` | `bool` | `false` | Shows a Pause action |
| `AllowRetry` | `bool` | `false` | Shows Retry after a failed or stopped run |
| `ShowSteps` | `bool` | `true` | Shows the step list |

`AgentActivityStep(string id, string label, string detail = null)` has `Id` (read-only), `Label`, `Detail`, `Status` (`AgentStepStatus`), and `Duration` (`TimeSpan?`). It raises `PropertyChanged`, so updates show at once.

Pause, resume, retry, and review clicks raise the [run events](#events).

---

## Tool call card

Add an `AssistToolCallPartItem` to the `Parts` collection of an `AssistItem` response.

```csharp
var response = new AssistItem { Text = "Checking the weather.", Profile = botProfile };

response.Parts.Add(new AssistToolCallPartItem(
    toolCallId: "call-1",
    toolName: "get_weather",
    displayName: "Get weather",
    origin: "service")
{
    SideEffect = ToolSideEffect.ReadOnly,
    RequiresApproval = false,
    Arguments = System.Text.Json.JsonDocument.Parse("{\"city\":\"Paris\"}").RootElement
});

sfAIAssistView.AssistItems.Add(response);
```

Set `State`, `ResultText`, and `ErrorMessage` as the tool runs. Setting a terminal state raises `ToolCallCompleted`.

| Property | Type | Default | Description |
|---|---|---|---|
| `ToolCallId` | `string` | new GUID | Unique call ID |
| `ToolName` | `string` | `""` | Tool function name |
| `DisplayName` | `string` | `""` | Friendly name in the card |
| `Origin` | `string` | `"service"` | Client, service, or MCP server name |
| `State` | `ToolCallCardState` | `Pending` | Current state |
| `SideEffect` | `ToolSideEffect` | `ReadOnly` | Effect of the tool |
| `IsOpenWorld` / `IsIdempotent` | `bool` | `false` | Tool hints |
| `Arguments` | `JsonElement?` | `null` | Call arguments |
| `FormattedArguments` / `MaskedFormattedArguments` | `string` | `""` | Display text, and a masked copy |
| `ResultText` / `MaskedResultText` | `string` | `""` | Result text, and a masked copy |
| `DurationText` | `string` | `""` | Duration shown in the card |
| `ErrorMessage` / `UserFriendlyErrorMessage` / `DeveloperErrorDetails` | `string` | `""` | Error texts |
| `AllowRetry` / `AllowCancel` | `bool` | `false` | Show Retry or Cancel |
| `RequiresApproval` | `bool` | `true` | Ask before running |
| `IsArgumentsExpanded` / `IsResultExpanded` | `bool` | `false` | Section expanded |
| `IsArgumentsShowAll` / `IsResultShowAll` | `bool` | `false` | Show all text, not the truncated view |
| `IsArgumentsTruncated` / `IsResultTruncated` | `bool` | `false` | Text was truncated |

Constants: `AssistToolCallPartItem.DefaultMaxDisplayCharacters` (2000) and `DefaultMaxDisplayLines` (40). `AssistTextPartItem(partId, text)` adds a text part. Both derive from `AssistMessagePartItem` (`PartId`, `Kind`).

---

## Approval card

A tool call with `RequiresApproval = true` shows an approval card.

1. A new call starts in `Pending`.
2. The control raises `ToolCallRequested`, then sets `AwaitingApproval`.
3. If an earlier "always allow" grant covers the tool, it approves the call on its own (cause `Service`).
4. Otherwise it raises `ToolApprovalRequested` and shows the card.
5. The user, or your code, resolves the call. `ToolApprovalResolved` is raised.
6. An approved call goes on. A denied call ends in `Denied`.

A call that stays in `AwaitingApproval` for 20 seconds is denied with cause `Service`.

Describe the request with these properties on `AssistToolCallPartItem`:

| Property | Type | Description |
|---|---|---|
| `ApprovalRisk` | `ApprovalRisk?` | Risk pill. `null` shows none |
| `ApprovalReason` | `string` | Why the tool wants to run |
| `ApprovalAffectedItems` | `IList<ApprovalAffectedItem>` | Rows in the "Affects" section |
| `ApprovalPreview` | `ApprovalPreview` | Preview of the call |
| `ApprovalFields` | `IList<ApprovalField>` | Editable fields sent as arguments |

```csharp
var tool = new AssistToolCallPartItem(toolName: "delete_file", displayName: "Delete file")
{
    SideEffect = ToolSideEffect.Destructive,
    ApprovalRisk = ApprovalRisk.High,
    ApprovalReason = "The agent wants to remove a file.",
    ApprovalAffectedItems = new List<ApprovalAffectedItem>
    {
        new ApprovalAffectedItem("report.docx", "Documents folder", "Write")
    },
    ApprovalPreview = new ApprovalPreview(ApprovalPreviewKind.Command, "rm report.docx"),
    ApprovalFields = new List<ApprovalField>
    {
        new ApprovalField("path", "File path", ApprovalFieldType.Text, isRequired: true, value: "report.docx")
    }
};
```

- `ApprovalAffectedItem(label, description, role)`: read-only `Label`, `Description`, `Role`, `HasDescription`.
- `ApprovalPreview(kind, commandText = null)`: read-only `Kind`, `CommandText`.
- `ApprovalField(name, label, type = Text, isRequired = false, value = "", options = null)`: `Value` is editable. Toggle fields store `"true"` or `"false"`. `Options` feeds `Choice` fields.
- `ApprovalHunk`: `Id`, `Type`, `Before`, `After`, `IsAccepted`. Used for change review.

### Resolve an approval from code

```csharp
sfAIAssistView.ToolApprovalRequested += async (s, e) =>
{
    await sfAIAssistView.ResolveToolApprovalAsync(
        e.ToolCallId, approved: true, scope: ApprovalScope.ThisConversation);
};
```

`ResolveToolApprovalAsync(toolCallId, approved, scope = Once, editedArguments = null, denialReason = null, hunks = null, cancellationToken = default)` only acts on a call in `Pending` or `AwaitingApproval`. The resolved event reports cause `Programmatic`.

### Always-allow grants

| Member | Description |
|---|---|
| `GetAlwaysAllowGrants()` | Returns `IReadOnlyDictionary<string, ApprovalScope>` of tool name to scope |
| `RevokeAlwaysAllowGrant(string toolName, ApprovalScope? scope = null)` | Removes a grant. Returns `true` if one was removed |

---

## Run state and run events

| Property | Type | Default | Description |
|---|---|---|---|
| `IsRunning` | `bool` | `false` | A run is active |
| `ActiveRunState` | `AssistRunState` | `Idle` | Current run state (one-way-to-source) |
| `RunStatusText` | `string` | `""` | Status text (two-way) |
| `StillWorkingThreshold` | `TimeSpan` | 10 seconds | Wait before a "still working" hint |
| `RunConcurrencyPolicy` | `AssistRunConcurrencyPolicy` | `Block` | What to do when a new run starts during a run |
| `ClientToolTimeout` | `TimeSpan` | 30 seconds | Timeout for client tools |
| `ConversationId` | `string` | `null` | Conversation ID, used for approval grants (two-way) |

---

## Events

Each event has a matching `ICommand` property named `<Event>Command` (for example `ToolApprovalRequestedCommand`). Event args that derive from `CancelEventArgs` let you cancel the action.

| Event | Args | Notes |
|---|---|---|
| `ResponseUpdated` | `AssistResponseUpdatedEventArgs` | `RunId`, `MessageItem`, `ChangedPartIds`, `DeltaText`, `AccumulatedText`, `Cause` |
| `ToolCallRequested` | `ToolCallRequestedEventArgs` (cancelable) | `ToolCallId`, `ToolName`, `DisplayName`, `Origin`, `SideEffect`, `Arguments`, `EffectivePolicy`, `CustomResultJson` (settable) |
| `ToolApprovalRequested` | `ToolApprovalRequestedEventArgs` | `ToolCallId`, `ToolName`, `OfferedScopes`, `TimeoutSeconds` |
| `ToolApprovalResolved` | `AssistToolApprovalResolvedEventArgs` | `Decision`, `Scope`, `DenialReason`, `IsEdited`, `OriginalArguments`, `EditedArguments`, `Hunks`, `DecidedBy`, `Timestamp` |
| `ToolCallCompleted` | `ToolCallCompletedEventArgs` | `Outcome`, `ResultText`, `DeveloperErrorDetails`, `Duration` |
| `ToolCallRetryRequested` | `ToolCallRetryRequestedEventArgs` (cancelable) | `ToolCallId`, `ToolName` |
| `ToolCallCancelRequested` | `ToolCallCancelRequestedEventArgs` (cancelable) | `ToolCallId`, `ToolName` |
| `RunPauseRequested` / `RunResumeRequested` / `RunRetryRequested` | `Run…RequestedEventArgs` (cancelable) | `RunId` |
| `RunReviewRequested` | `RunReviewRequestedEventArgs` (cancelable) | `RunId`, `ToolCallId` |
| `RunStopping` | `AssistRunStoppingEventArgs` | `RunId`, `Reason` |
| `RunCompleted` | `AssistRunCompletedEventArgs` | `Outcome`, `FinishReason`, `TotalDuration`, `TimeToFirstToken`, `TokenUsage` (`TokenCounts`: `InputTokens`, `OutputTokens`, `Total`) |
| `ToolExecutionStateChanged` | `AssistToolExecutionStateChangedEventArgs` | `ToolCallId`, `ToolName`, `NewState` |
| `ToolExecutionCompleted` | `AssistToolExecutionCompletedEventArgs` | `FinalState`, `ResultText` |
| `ActivityError` | `AssistActivityErrorEventArgs` | `RunId`, `Exception`, `ErrorMessage` |

All args also carry `Cause` (`AssistActionCause`), except the last three rows.

---

## Enums

| Enum | Values |
|---|---|
| `AssistActionCause` | `User`, `Programmatic`, `Restore`, `Service` |
| `AssistRunState` | `Idle`, `Submitting`, `Queued`, `Pending`, `Streaming`, `AwaitingApproval`, `Stopping`, `Completed`, `Stopped`, `Failed`, `Filtered` |
| `AssistRunConcurrencyPolicy` | `Block`, `Queue`, `Replace` |
| `AgentRunStatus` | `Idle`, `Running`, `Paused`, `WaitingForApproval`, `Completed`, `Failed`, `Stopped` |
| `AgentStepStatus` | `Pending`, `Active`, `Completed`, `Failed`, `Skipped`, `Cancelled` |
| `ToolCallCardState` | `StreamingArguments`, `Pending`, `AwaitingApproval`, `Running`, `Completed` (alias `Succeeded`), `Failed`, `Denied`, `Cancelled`, `Interrupted` |
| `ToolSideEffect` | `ReadOnly`, `Write`, `Destructive` |
| `ToolApprovalPolicy` | `Auto`, `Ask`, `Blocked` |
| `ApprovalRisk` | `Low`, `Medium`, `High` |
| `ApprovalPreviewKind` | `Json`, `Command`, `Text`, `Fields` |
| `ApprovalFieldType` | `Text`, `Choice`, `Toggle` |
| `ApprovalScope` | `Once`, `ThisConversation`, `Always` |
| `ApprovalResult` | `Approved`, `Denied` |

---

## Custom templates

| Property | Type | Default |
|---|---|---|
| `ToolCallItemTemplate` | `DataTemplate` | `null` |
| `ToolResultItemTemplate` | `DataTemplate` | `null` |
| `ToolApprovalHeaderTemplate` | `DataTemplate` | `null` |
| `ChangeReviewItemTemplate` | `DataTemplate` | `null` |

```xaml
<syncfusion:SfAIAssistView ToolCallItemTemplate="{StaticResource toolCallTemplate}" />
```

## Notes

- Arguments given as `Arguments` (JSON) are shown with the values of secret-like names masked: `api_key`, `apikey`, `password`, `secret`, `client_secret`, `access_token`, `refresh_token`, `token`, `authorization`, and `private_key`.
