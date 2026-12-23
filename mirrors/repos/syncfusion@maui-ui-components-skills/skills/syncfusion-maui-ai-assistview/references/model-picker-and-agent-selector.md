# Model Picker and Agent Selector

Two pickers can sit in the composer footer. The **model picker** (`SfModelPicker`) lets the user choose an AI model. The **agent selector** (`SfAgentSelector`) lets the user choose an agent with a richer list than the `@` mention.

## Table of Contents
- [Model Picker](#model-picker)
- [Agent Selector](#agent-selector)

---

## Model Picker

`SfAIAssistView.ModelPicker` returns the picker hosted in the default composer. It is a read-only property, so you cannot assign it in XAML. Reach it from code-behind and fill `Models` there. The picker appears once `Models` has enough items. It stays hidden while `Models` is empty (or has fewer than two items when `GroupByProvider` is `true`).

### ModelInfo

| Property | Type | Default | Description |
|---|---|---|---|
| `Id` | `string` | `""` | Unique ID |
| `DisplayName` | `string` | `""` | Name shown in the picker |
| `Description` | `string` | `""` | Short description |
| `Provider` | `string` | `""` | Provider name. Used for grouping |
| `Consumption` | `string` | `""` | Cost label, such as "1x". Hidden when empty |
| `Icon` | `ImageSource` | `null` | Model icon |

### SfModelPicker properties

| Property | Type | Default | Description |
|---|---|---|---|
| `Models` | `IList<ModelInfo>` | `null` | Models to choose from |
| `SelectedModel` | `ModelInfo` | `null` | Current model (two-way) |
| `GroupByProvider` | `bool` | `false` | Groups models under provider headers, in the order you list them |
| `SelectedModelTemplate` | `DataTemplate` | `null` | Custom header that shows the current model |
| `ModelItemTemplate` | `DataTemplate` | `null` | Custom row for each model |
| `AnchorView` | `View?` | `null` | Anchors the popup to this view instead of the built-in button |

### Events

| Event | Args | Description |
|---|---|---|
| `ModelChanging` | `ModelChangingEventArgs` | Before the change. Has `PreviousModel` and `ProposedModel`. Set `Cancel = true` to keep the old model |
| `ModelChanged` | `ModelChangedEventArgs` | After the change. Has `PreviousModel` and `NewModel` |

### C#

```csharp
var picker = sfAIAssistView.ModelPicker;
picker.GroupByProvider = true;
picker.Models = new List<ModelInfo>
{
    new ModelInfo { Id = "gpt-4o", DisplayName = "GPT-4o", Provider = "OpenAI", Consumption = "1x" },
    new ModelInfo { Id = "claude", DisplayName = "Claude Sonnet", Provider = "Anthropic", Consumption = "1x" }
};
picker.SelectedModel = picker.Models[0];

picker.ModelChanging += (s, e) =>
{
    if (e.ProposedModel.Id == "claude" && !userHasAccess) e.Cancel = true;
};
picker.ModelChanged += (s, e) => currentModelId = e.NewModel?.Id;
```

> **Tip:** The selected model's `DisplayName` also appears in the context usage details. See `references/context-usage-indicator.md`.

---

## Agent Selector

The agent selector is a picker for `AssistAgent` items. Turn it on with `ShowAgentSelector`. The control creates the selector, binds it to `Agents` and `SelectedAgent`, and puts it beside the attachment button. While it shows, the selected-agent chip is hidden.

`references/agents.md` explains `Agents`, `SelectedAgent`, and the `@` mention. The selector uses the same collection and selection. It adds the properties below.

### SfAIAssistView members

| Member | Type | Default | Description |
|---|---|---|---|
| `ShowAgentSelector` | `bool` | `false` | Shows the selector in the composer |
| `AgentSelector` | `SfAgentSelector?` | `null` | The hosted selector. `null` until `ShowAgentSelector` is `true` |

### XAML

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView" ShowAgentSelector="True" />
```

### C#

```csharp
sfAIAssistView.Agents = new ObservableCollection<AssistAgent>
{
    new AssistAgent
    {
        Id = "writer", Name = "Writer", Role = "Drafts and edits text", Model = "GPT-4o",
        Category = "Content", Availability = AssistAgentAvailability.Available,
        Capabilities = new List<AssistAgentCapability> { new AssistAgentCapability { Name = "Drafting" } },
        Tools = new List<AssistAgentTool> { new AssistAgentTool { Name = "Spell check", Description = "Fixes spelling" } }
    },
    new AssistAgent { Id = "analyst", Name = "Analyst", Availability = AssistAgentAvailability.Offline, AvailabilityText = "Back at 9:00" }
};
sfAIAssistView.ShowAgentSelector = true;
sfAIAssistView.AgentSelector.ShowRole = true;
sfAIAssistView.AgentSelector.ShowAvailability = true;
```

The selector always offers three built-in agents before yours: **Agent**, **Ask**, and **Plan**. If nothing is selected, it picks the first visible agent.

### Extra AssistAgent properties

| Property | Type | Default | Description |
|---|---|---|---|
| `Id` | `string` | `""` | Your routing ID. It is never used to match a selection |
| `Role` | `string` | `""` | One-line role under the name |
| `Model` | `string` | `""` | Text for the model badge |
| `Category` | `string` | `""` | Group header |
| `Capabilities` | `IList<AssistAgentCapability>` | empty list | Tags. `AssistAgentCapability` has `Name` and `Icon` |
| `Tools` | `IList<AssistAgentTool>` | empty list | Tools in the details panel. `AssistAgentTool` has `Name` and `Description` |
| `Availability` | `AssistAgentAvailability` | `Available` | `Available`, `Busy`, or `Offline` |
| `AvailabilityText` | `string` | `""` | Extra status text, such as "3 tasks queued" |
| `LockedReason` | `string` | `""` | A non-empty value locks the agent (policy restriction) |
| `IsHidden` | `bool` | `false` | Always removes the agent from the list |
| `Keywords` | `IList<string>` | empty list | Extra search terms |
| `Glyph` | `string` | `""` | `MauiMaterialAssets` icon code point drawn in place of the initials when `Icon` is `null` |

An agent is **unavailable** when `Availability` is `Offline` or `LockedReason` is not empty. `Busy` agents stay selectable.

### SfAgentSelector properties

| Property | Type | Default | Description |
|---|---|---|---|
| `Agents` | `IList<AssistAgent>` | empty `ObservableCollection` | Agents to show |
| `SelectedAgent` | `AssistAgent?` | first visible | Must be a member of the list (reference match), or the setter throws `ArgumentException` |
| `Display` | `AgentSelectorDisplay` | `Dropdown` | `Dropdown` (trigger and popup) or `List` (in-place list) |
| `UnavailableAgentBehavior` | `UnavailableAgentBehavior` | `Disable` | `Disable` dims unavailable agents. `Hide` removes them |
| `ShowRole` | `bool` | `true` | Shows the role line |
| `ShowAvailability` | `bool` | `false` | Shows the status dot and label |
| `ShowModel` | `bool` | `false` | Shows the model badge |
| `ShowCapabilities` | `bool` | `false` | Shows capability tags |
| `MaxCapabilities` | `int` | `3` | Tags per agent before a "+n" tag. `0` or less shows all |
| `Placeholder` | `string` | `""` | Trigger text with no selection. Empty uses "Select an agent" |
| `AnchorView` | `View?` | `null` | Popup anchor. `null` uses the trigger |
| `IsOpen` | `bool` | `false` | Read-only |

Methods: `Open()` and `Close()`. Both do nothing when `Display` is `List`.

### Events

| Event | Args | Description |
|---|---|---|
| `AgentChanging` | `AgentChangingEventArgs` | Before a user pick. Has `PreviousAgent`, `ProposedAgent`, `IsInteracted`. Set `Cancel = true` to keep the old agent |
| `AgentChanged` | `AgentChangedEventArgs` | After any change. Has `PreviousAgent`, `NewAgent`, `IsInteracted` |
| `UnavailableAgentSelected` | `UnavailableAgentSelectedEventArgs` | User picks an unavailable agent. Has `Agent`, `Availability`, `Reason` |
| `Opening` | `CancelEventArgs` | Before the list opens. Set `Cancel = true` to block it |
| `Opened` / `Closed` | `EventArgs` | After the list opens or closes |

```csharp
var selector = sfAIAssistView.AgentSelector;
selector.AgentChanging += (s, e) => { if (e.ProposedAgent.Id == "admin") e.Cancel = true; };
selector.UnavailableAgentSelected += (s, e) => ShowToast(e.Reason);
```
