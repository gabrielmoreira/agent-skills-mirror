# SfPromptInputView (Standalone Prompt Input)

`SfPromptInputView` is the prompt input used by `SfAIAssistView`. You can also place it on its own page. It gives you a multi-line editor, a send button, a stop button, attachments, action buttons, and a microphone button.

## Table of Contents
- [Add the Control](#add-the-control)
- [Properties](#properties)
- [Send and Stop](#send-and-stop)
- [Attachments](#attachments)
- [Action Buttons](#action-buttons)
- [Voice Input](#voice-input)
- [Expandable Editor and Line Limit](#expandable-editor-and-line-limit)
- [Tooltips](#tooltips)
- [Events](#events)
- [Related Features](#related-features)

---

## Add the Control

```xaml
xmlns:syncfusion="clr-namespace:Syncfusion.Maui.AIAssistView;assembly=Syncfusion.Maui.AIAssistView"

<syncfusion:SfPromptInputView x:Name="promptInput"
                              Placeholder="Ask anything"
                              SendPrompt="OnSendPrompt" />
```

```csharp
var promptInput = new SfPromptInputView { Placeholder = "Ask anything" };
promptInput.SendPrompt += OnSendPrompt;
```

> **Note:** `SfAIAssistView` does not expose its prompt input as a public property. Use the standalone control when you build your own chat surface.

---

## Properties

| Property | Type | Default | Description |
|---|---|---|---|
| `InputText` | `string` | `""` | Text in the editor (two-way) |
| `Placeholder` | `string` | localized text | Hint shown when the editor is empty |
| `MaxLines` | `int` | `5` | Lines the editor grows to before it scrolls. A value below 1 is treated as 1 |
| `IsExpandable` | `bool` | `false` | Enables the full-screen editor |
| `SendButtonIcon` | `ImageSource` | `null` | Custom send icon |
| `SendButtonTemplate` | `DataTemplate` | `null` | Custom send button |
| `EnableStopResponding` | `bool` | `true` | Shows the stop button while a response is generating |
| `IsGeneratingResponse` | `bool` | `false` | When `true`, the stop button replaces the send button |
| `StopRespondingIcon` | `ImageSource` | `null` | Custom stop icon |
| `StopRespondingTemplate` | `DataTemplate` | `null` | Custom stop button |
| `ShowActionButtons` | `bool` | `true` | Shows the action buttons in the prompt input view |
| `ActionButtonType` | `ActionButtonType` | `AttachmentButton` | `AttachmentButton` opens the file picker. `ActionButton` shows your own `ActionButtons` |
| `ActionButtonPosition` | `ActionButtonPosition` | `Start` | `Start` or `End` |
| `ActionButtonIcon` | `ImageSource` | `null` | Icon of the action button |
| `ActionButtons` | `ObservableCollection<ActionButton>` | empty | Items shown when the action button is tapped |
| `Attachments` | `IList<IPromptAttachment>` | empty `ObservableCollection` | Attached files (two-way) |
| `AttachmentItemTemplate` | `DataTemplate` | `null` | Custom attachment chip |
| `AllowMultiplePick` | `bool` | `true` | Allows several files per pick or drop |
| `PreventDuplicateAttachments` | `bool` | `false` | Skips files already attached |
| `MaxAttachmentCount` | `int` | `10` | Maximum number of attachments |
| `ShowSpeechToTextButton` | `bool` | `true` | Shows the microphone button |
| `SendPromptCommand` | `ICommand` | `null` | Runs on send. Parameter is `SendPromptEventArgs` |
| `StopRespondingCommand` | `ICommand` | `null` | Runs when the user taps stop |
| `ShowTooltip` | `bool` | `true` | Shows tooltips on built-in buttons |
| `TooltipTemplate` | `DataTemplate` | `null` | Custom tooltip content |
| `ContextUsageIndicator` | `SfContextUsageIndicator` | created on first use | Read-only. See `references/context-usage-indicator.md` |
| `PromptAutoSuggestionOverlay` | `PromptAutoSuggestionOverlay` | new instance | Inline autocomplete overlay |
| `PromptTopicItemsSource` | `IEnumerable<PromptTopicItem>` | `null` | Topics for `#` mentions |
| `PromptInputCommandItemsSource` | `IEnumerable<PromptInputCommand>` | `null` | Commands for `/` |
| `SelectedPromptInputCommand` | `PromptInputCommand` | `null` | Read-only active command |

---

## Send and Stop

Handle `SendPrompt` or bind `SendPromptCommand`. When a command can run, it runs instead of the event. After your handler returns, the editor clears.

`SendPromptEventArgs` has `Text` (never null) and `Attachments` (`IList<IPromptAttachment>?`).

```csharp
promptInput.SendPrompt += async (s, e) =>
{
    promptInput.IsGeneratingResponse = true;
    await CallModelAsync(e.Text, e.Attachments);
    promptInput.IsGeneratingResponse = false;
};

promptInput.StopResponding += (s, e) => CancelModelCall();
```

> **Note:** If you set both `StopRespondingCommand` and handle `StopResponding`, both run.

---

## Attachments

With the default `ActionButtonType.AttachmentButton`, the button opens the file picker. Each pick adds a `PromptAttachment` to `Attachments`.

`PromptAttachment` (implements `IPromptAttachment`) has these properties: `FileName`, `FilePath`, `FileExtension` (set from `FileName`), `FileSize` (`long`), `FilePreviewIcon` (`ImageSource`), and `FileContent` (`Stream`). Image files show a thumbnail when `FilePath` or `FileContent` is readable.

```csharp
promptInput.MaxAttachmentCount = 5;
promptInput.PreventDuplicateAttachments = true;
promptInput.Attachments.Add(new PromptAttachment { FileName = "report.pdf", FilePath = path });
```

Files can also arrive by paste or drag-and-drop. See `references/attachment-drop-and-paste.md`.

---

## Action Buttons

Set `ActionButtonType="ActionButton"` and fill `ActionButtons`. `ActionButton` has `Text`, `Icon`, `Command`, and `CommandParameter`.

```xaml
<syncfusion:SfPromptInputView ActionButtonType="ActionButton" ActionButtonPosition="End">
    <syncfusion:SfPromptInputView.ActionButtons>
        <syncfusion:ActionButton Text="Camera" Command="{Binding CameraCommand}" />
    </syncfusion:SfPromptInputView.ActionButtons>
</syncfusion:SfPromptInputView>
```

```csharp
promptInput.ActionButtonType = ActionButtonType.ActionButton;
promptInput.ActionButtons.Add(new ActionButton { Text = "Camera", Command = cameraCommand });
```

---

## Voice Input

The microphone button is shown by default. Hide it with `ShowSpeechToTextButton="False"`. See `references/voice-support.md`.

---

## Expandable Editor and Line Limit

```xaml
<syncfusion:SfPromptInputView IsExpandable="True" MaxLines="8" />
```

---

## Tooltips

Built-in buttons show a localized tooltip on hover (desktop) or long press (mobile). Set `ShowTooltip="False"` to turn them off. `TooltipTemplate` replaces the default content.

---

## Events

| Event | Args | Description |
|---|---|---|
| `SendPrompt` | `SendPromptEventArgs` | User sends the prompt. Has `Text` and `Attachments` |
| `StopResponding` | `EventArgs` | User taps the stop button |
| `TopicSelected` | `PromptTopicSelectedEventArgs` | A `#` topic was chosen. Has `Topic` |
| `PromptInputCommandSelected` | `PromptInputCommandSelectedEventArgs` | A `/` command was chosen or cleared. `Command` is `null` when cleared |

---

## Related Features

- `#` topics and `/` commands: `references/mentions-and-commands.md`
- Context window indicator: `references/context-usage-indicator.md`
- Paste and drop: `references/attachment-drop-and-paste.md`
