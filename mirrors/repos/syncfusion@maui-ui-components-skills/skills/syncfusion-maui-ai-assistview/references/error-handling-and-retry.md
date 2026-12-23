# Error Handling and Retry in SfAIAssistView

`SfAIAssistView` shows structured errors on response items. It keeps partial response content, offers retry and continue actions, queues prompts while offline, and raises events so your app can react.

## Table of Contents
- [Structured Errors (AssistItem.Error)](#structured-errors-assistitemerror)
- [AssistError Properties](#assisterror-properties)
- [Error Categories](#error-categories)
- [Recovery Actions](#recovery-actions)
- [Retry](#retry)
- [Continue an Interrupted Response](#continue-an-interrupted-response)
- [Connectivity and Offline Queue](#connectivity-and-offline-queue)
- [Timeouts and Re-authentication](#timeouts-and-re-authentication)
- [Events](#events)
- [Response and Delivery State](#response-and-delivery-state)

---

## Structured Errors (AssistItem.Error)

Set `AssistItem.Error` to an `AssistError` when a call fails. The control shows the error inline and keeps any response content already on the item.

### C#

```csharp
try
{
    await GetResultAsync(request);
}
catch (HttpRequestException ex)
{
    AssistItems.Add(new AssistItem
    {
        IsRequested = false,
        Error = new AssistError(AssistErrorCategory.Network)
        {
            AllowRetry = true,
            Exception = ex   // original exception for diagnostics
        }
    });
}
```

> **Obsolete:** `AssistItem.ErrorMessage` is legacy. It hides response content and is ignored when `Error` is set. Use `Error`.

---

## AssistError Properties

Create an error with `new AssistError(AssistErrorCategory category)`. The category is read-only. The constructor throws `ArgumentOutOfRangeException` for an undefined or combined category.

| Property | Type | Default | Description |
|---|---|---|---|
| `Category` | `AssistErrorCategory` | constructor value | Exactly one category (read-only) |
| `AllowRetry` | `bool` | set by category | `true` for Network, Offline, HostConnection, Timeout, RateLimited, Unauthenticated, Server, ServiceUnavailable, MalformedStream, Resource, Clipboard, Suggestions, Storage; otherwise `false` |
| `RetryAfter` | `TimeSpan?` | `null` | Delay before retry is allowed |
| `HttpStatus` | `int?` | `null` | HTTP status code, if known |
| `RunId` | `string?` | `null` | Your identifier for the failed run |
| `Attempt` | `int` | `1` | One-based attempt number kept by the control |
| `Message` | `string?` | `null` | User-safe text that replaces the default category message |
| `Exception` | `Exception?` | `null` | Original exception for diagnostics |
| `Actions` | `IList<AssistErrorAction>` | empty | Recovery actions (read-only list) |

Use the static `AssistError.ParseRetryAfter(string? headerValue, DateTimeOffset? now = null)` to turn a `Retry-After` header (seconds or HTTP date) into a `TimeSpan?`.

```csharp
error.RetryAfter = AssistError.ParseRetryAfter(response.Headers.RetryAfter?.ToString());
```

---

## Error Categories

`AssistErrorCategory` is a `[Flags]` enum, but an `AssistError` accepts one value only.

| Group | Values |
|---|---|
| Connection | `Network`, `Offline`, `HostConnection`, `Timeout` |
| Service limits | `RateLimited`, `QuotaExceeded`, `Server`, `ServiceUnavailable` |
| Access and request | `Unauthenticated`, `Forbidden`, `BadRequest`, `ContextLengthExceeded`, `ContentFiltered` |
| Stream | `MalformedStream` |
| Client-side | `Client`, `Render`, `Template`, `Resource`, `Clipboard`, `Suggestions`, `Speech`, `Storage` |
| Other | `Unknown` |

Client-side categories (`Client`, `Render`, `Template`, `Resource`, `Clipboard`, `Suggestions`, `Speech`, `Storage`) do not render inline in the response. They are reported through `ErrorOccurred`.

### Custom Error Template

`ErrorTemplate` (`DataTemplate?`, default `null`) replaces the inline error content.

```xaml
<syncfusion:SfAIAssistView ErrorTemplate="{StaticResource errorTemplate}" />
```

---

## Recovery Actions

Add `AssistErrorAction` entries to `AssistError.Actions`. Each action is a button shown with the error.

| Property | Type | Default | Description |
|---|---|---|---|
| `Text` | `string` | `""` | Localized button text |
| `Command` | `ICommand?` | `null` | Runs when the user taps the action |
| `CommandParameter` | `object?` | `null` | Value passed to `Command` |

```csharp
var error = new AssistError(AssistErrorCategory.Unauthenticated);
error.Actions.Add(new AssistErrorAction
{
    Text = "Sign in",
    Command = SignInCommand
});
item.Error = error;
```

---

## Retry

Set `ItemRetryCommand` to handle retry. The control runs it when the user taps Retry on a response, and for automatic and reconnect retries.

```csharp
sfAIAssistView.ItemRetryCommand = new Command<object>(async payload =>
{
    // payload is an IAssistItem, or a RetryContext when EnableAlternativeResponses is true
    await RegenerateAsync(payload);
});
```

- **Automatic retry.** When `ItemRetryCommand` is set and no response content has arrived, errors with `AllowRetry = true` in the `Network`, `Server`, `ServiceUnavailable`, `HostConnection`, or `MalformedStream` category retry on their own, up to 2 times. `HostConnection` retries once. The delay grows with each attempt (1 s base, factor 2, 30 s cap). You cannot configure this policy. Cancel a retry in `ItemRetrying` instead.
- **Retry timing.** For `RateLimited` and `ServiceUnavailable` errors, `AssistError.RetryAfter` delays the Retry button.
- **Alternatives.** See [alternative-responses.md](alternative-responses.md).

`AssistRetryTrigger` tells you why a retry started: `User`, `Automatic`, or `Reconnect`.

---

## Continue an Interrupted Response

Set `AssistItem.CanContinue = true` on a response you can resume. Set `SfAIAssistView.ItemContinueCommand` to run it. The command receives a `ContinueContext`.

| ContinueContext member | Type | Description |
|---|---|---|
| `Response` | `IAssistItem` | The response to continue |
| `Request` | `IAssistItem?` | The originating request, if available |

```csharp
item.CanContinue = true;
item.ResponseState = AssistResponseState.Incomplete;

sfAIAssistView.ItemContinueCommand = new Command<ContinueContext>(async ctx =>
{
    await ContinueStreamAsync(ctx.Response, ctx.Request);
});
```

`ContinueContext` has a public constructor `(IAssistItem response, IAssistItem? request)`.

---

## Connectivity and Offline Queue

| Property | Type | Default | Description |
|---|---|---|---|
| `IsOffline` | `bool` | `false` | Whether service connectivity is unavailable |
| `EnableOfflineQueue` | `bool` | `true` | Queue prompts submitted while offline |
| `OfflineQueueLimit` | `int` | `3` | Maximum queued prompts per conversation (negative values are rejected) |
| `OfflineQueueExpiry` | `TimeSpan` | 24 hours | Maximum age for an automatic send (negative values are rejected) |
| `ConnectivityProbe` | `IAssistConnectivityProbe?` | `null` | Your service reachability check |

Implement `IAssistConnectivityProbe` to check your own service. Keep it light and honor the token.

```csharp
public class ServiceProbe : IAssistConnectivityProbe
{
    public async Task<bool> IsServiceReachableAsync(CancellationToken cancellationToken)
    {
        using var client = new HttpClient();
        var response = await client.GetAsync("https://example.com/health", cancellationToken);
        return response.IsSuccessStatusCode;
    }
}

sfAIAssistView.ConnectivityProbe = new ServiceProbe();
```

`ConnectivityChanged` reports `ConnectivityChangedEventArgs`: `IsOffline` and `Source` (`AssistConnectivitySource`: `Platform`, `RequestFailure`, `RequestSuccess`, `Host`).

---

## Timeouts and Re-authentication

| Property | Type | Default | Description |
|---|---|---|---|
| `FirstActivityTimeout` | `TimeSpan` | 120 s | Wait for the first response activity. Zero disables it |
| `InactivityTimeout` | `TimeSpan` | 60 s | Wait between response activities. Zero disables it |
| `ReAuthenticationHandler` | `Func<AssistError, CancellationToken, Task<bool>>?` | `null` | Refresh credentials after an `Unauthenticated` error. Return `true` to retry |
| `ReAuthenticationTimeout` | `TimeSpan` | 30 s | Time allowed for the handler |

```csharp
sfAIAssistView.ReAuthenticationHandler = async (error, token) => await RefreshTokenAsync(token);
```

---

## Events

| Event | Args | Description |
|---|---|---|
| `ErrorOccurred` | `ErrorOccurredEventArgs` | Raised when a failure is reported. Has `Error`, `Item` (`IAssistItem?`), and `Stage` |
| `ItemRetrying` | `ItemRetryingEventArgs` | Raised before a retry. Set `Cancel = true` to stop it. Has `Item`, `Attempt`, `Delay`, `Trigger` |
| `ConnectivityChanged` | `ConnectivityChangedEventArgs` | Raised when the offline state changes |

`AssistErrorStage` values: `Submit`, `Generation`, `Render`, `Handler`, `Template`, `Storage`, `Speech`, `Clipboard`.

```csharp
sfAIAssistView.ErrorOccurred += (s, e) =>
    logger.LogWarning("Assist error {Category} at {Stage}", e.Error.Category, e.Stage);

sfAIAssistView.ItemRetrying += (s, e) =>
{
    if (e.Attempt > 3) e.Cancel = true;
};
```

---

## Response and Delivery State

| Property | Type | Default | Description |
|---|---|---|---|
| `AssistItem.ResponseState` | `AssistResponseState` | `Complete` | `Complete`, `Incomplete` (interrupted content kept), or `Stopped` |
| `AssistItem.DeliveryState` | `AssistDeliveryState` | `Sent` | Request state: `Sent`, `Queued` (waiting offline), or `NotSent` |
| `AssistItem.IsReconnecting` | `bool` | `false` | Your app is reattaching to the response stream |
| `AssistItem.CanContinue` | `bool` | `false` | Response can be continued |
| `AssistItem.RequestKey` | `string?` | `null` | Read-only key reused across retries of one turn |

> **Notes**
> - Put the raw exception in `Exception` and use `Message` for user-safe text.
> - `AssistError.Category` cannot change after creation. Create a new error instead.
