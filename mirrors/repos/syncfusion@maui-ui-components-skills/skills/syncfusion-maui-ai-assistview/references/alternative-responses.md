# Alternative Responses in SfAIAssistView

When alternative responses are on, each retry adds a new response to the same group instead of a separate item. The user moves between the versions of one answer.

## Table of Contents
- [Enable Alternative Responses](#enable-alternative-responses)
- [Handle Retry with RetryContext](#handle-retry-with-retrycontext)
- [Add an Alternative](#add-an-alternative)
- [API Reference](#api-reference)

---

## Enable Alternative Responses

| Property | Type | Default | Description |
|---|---|---|---|
| `EnableAlternativeResponses` | `bool` | `false` | Keeps retried responses as alternatives of one response |
| `ItemRetryCommand` | `ICommand` | `null` | Runs when the user retries a response |

Set `EnableAlternativeResponses` before any response group exists. Changing it later throws `InvalidOperationException`.

### XAML

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           EnableAlternativeResponses="True"
                           ItemRetryCommand="{Binding RetryCommand}" />
```

### C#

```csharp
sfAIAssistView.EnableAlternativeResponses = true;
sfAIAssistView.ItemRetryCommand = viewModel.RetryCommand;
```

---

## Link the Response to Its Request

Set `RequestItem` on every response to the request it answers. Retry and alternatives need this link. Without it, the control treats the response as not eligible: `ItemRetryCommand` does not receive a `RetryContext` for it, so no alternative group is created.

```csharp
var request = new AssistItem { Text = "Plan a trip.", IsRequested = true };
var response = new AssistItem
{
    Text = "Here is a plan.",
    RequestItem = request
};
AssistItems.Add(request);
AssistItems.Add(response);
```

---

## Handle Retry with RetryContext

With this feature on, `ItemRetryCommand` receives a `RetryContext` as its parameter. Without it, the parameter is the tapped `IAssistItem`. Check the type to be safe.

```csharp
RetryCommand = new Command<object>(async payload =>
{
    if (payload is RetryContext context)
    {
        var response = await GenerateAsync(context.Request);
        sfAIAssistView.AddAlternativeResponse(context.ResponseGroup, response);
    }
});
```

---

## Add an Alternative

Call `AddAlternativeResponse(ResponseGroup group, IAssistItem response)` on the control. It adds the response to the group and shows it as the current version.

Rules:
- Pass the `ResponseGroup` you got from `RetryContext`. Keep the reference.
- The response must be an `AssistItem` with `IsRequested = false`.
- The same response cannot be added twice.
- `EnableAlternativeResponses` must be `true`.
- The group must belong to this control.

Each rule breaks with `InvalidOperationException` (a null argument throws `ArgumentNullException`).


---

## API Reference

### RetryContext (sealed)

| Member | Type | Description |
|---|---|---|
| `Request` | `IAssistItem` | The request that produced the responses |
| `ResponseGroup` | `ResponseGroup` | The group to pass to `AddAlternativeResponse` |
| `Trigger` | `AssistRetryTrigger` | `User`, `Automatic`, or `Reconnect` |
| `ReplacesCurrent` | `bool` | `true` when the response failed with an `Error` and has no content. The new response replaces it |

### ResponseGroup

A public class with no public members and no public constructor. You get it only from `RetryContext`.

> **Notes**
> - Only `AssistItem` responses can be added as alternatives.
> - Failed responses with no content are replaced by a successful retry. See [error-handling-and-retry.md](error-handling-and-retry.md).
