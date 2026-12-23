# AI Assistant

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Toolbar Items](#toolbar-items)
- [Predefined AI Commands](#predefined-ai-commands)
- [Settings Configuration](#settings-configuration)
- [AI Workflow](#ai-workflow)
- [Prompt Customization](#prompt-customization)
- [Suggestions](#suggestions)
- [Applying AI Output to the Editor](#applying-ai-output-to-the-editor)
- [Complete Integration Example](#complete-integration-example)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) includes a built-in AI Assistant that lets users generate, rewrite, summarize, refine, and expand content without leaving the editor. The assistant opens in a popup that hosts a conversation view, so users can send a prompt, read the response, retry it, and insert the result into the document.

The editor owns the popup and the conversation UI. Your application supplies only the AI-specific pieces: the conversation collection, the command that sends a prompt to your AI provider, and (optionally) the retry and stop commands. This keeps the editor independent of any specific AI provider, so you can connect Azure OpenAI, OpenAI, a local model, or any custom service.

> N> The AI Assistant uses the Syncfusion `SfAIAssistView` control inside its popup. The editor creates and styles this control for you; you do not add `SfAIAssistView` to your page.

## Architecture

| Part | Owner | Role |
|---|---|---|
| `AICommands` and `AIQuery` toolbar items | Editor | Entry points that open the assistant |
| AI Assistant popup and `SfAIAssistView` | Editor | Shows the conversation, the prompt box, suggestion cards, and the Copy, Retry, and Insert actions |
| `RichTextEditorAIAssistantSettings` | Application | Supplies `AssistItems`, `RequestCommand`, `ItemRetryCommand`, and `StopRespondingCommand` |
| AI service (Azure OpenAI, OpenAI, local model, and so on) | Application | Receives the prompt and returns the response text |

The editor never calls an AI service itself. When the user sends a prompt, the editor adds a request item to `AssistItems` and runs your `RequestCommand`. Your code calls the AI provider and adds a response item to the same collection.

## Toolbar Items

Two toolbar items open the AI Assistant. Add them to the `ToolbarItems` collection.

| Toolbar item | Behavior |
|---|---|
| `AICommands` | Opens a dropdown of predefined AI actions and runs the chosen action against the current selection (or the whole document when nothing is selected) |
| `AIQuery` | Opens the assistant with an empty conversation so the user can type a free-form prompt |

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML" ShowToolbar="True" IsGrouped="True">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="AICommands" />
        <rte:RichTextToolbarItem Type="AIQuery" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Underline" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor
{
    ShowToolbar = true
};

richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.AICommands });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.AIQuery });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.Separator });
richTextEditor.ToolbarItems.Add(new RichTextToolbarItem { Type = RichTextToolbarOptions.Bold });
```

## Predefined AI Commands

The `AICommands` dropdown offers eight predefined actions, shown in this order:

| Action | Type | Purpose |
|---|---|---|
| Improve Content | Direct | Improves clarity, coherence, and overall quality |
| Shorten | Direct | Condenses the content while keeping the core message |
| Elaborate | Direct | Expands the content with more detail |
| Summarize | Direct | Produces a concise summary |
| Check Grammar & Spelling | Direct | Corrects grammar and spelling mistakes |
| Change Tone | Suggestion | Rewrites the content in the tone the user picks |
| Change Style | Suggestion | Rewrites the content in the writing style the user picks |
| Translate | Suggestion | Translates the content into the language the user picks |

- A **direct** action sends its request as soon as it is chosen.
- A **suggestion** action opens the popup with suggestion cards and waits until the user picks one. See [Suggestions](#suggestions).

## Settings Configuration

Configure the assistant through the `AIAssistantSettings` property of type `RichTextEditorAIAssistantSettings`. The property has a default instance, so you only set the members you need.

### RichTextEditorAIAssistantSettings Properties

| Property | Type | Description |
|---|---|---|
| `AssistItems` | `ObservableCollection<IAssistItem>?` | The conversation shown in the assistant. The editor adds request items; your code adds response items. Two-way bindable |
| `RequestCommand` | `ICommand?` | Runs when the user sends a prompt. The command parameter is the request `AssistItem`; its `Text` holds the prompt |
| `ItemRetryCommand` | `ICommand?` | Runs when the user taps Retry on a response. The command parameter is the response `AssistItem`; use its `RequestItem` to find the original prompt |
| `StopRespondingCommand` | `ICommand?` | Stops an in-flight AI request |

All four properties default to `null`. Setting `AIAssistantSettings` to `null` removes the supplied values, so the assistant opens with no conversation and no commands.

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML" Value="{Binding InputText}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="AICommands" />
        <rte:RichTextToolbarItem Type="AIQuery" />
    </rte:SfRichTextEditor.ToolbarItems>
    <rte:SfRichTextEditor.AIAssistantSettings>
        <rte:RichTextEditorAIAssistantSettings AssistItems="{Binding AssistItems}"
                                               RequestCommand="{Binding RequestCommand}"
                                               ItemRetryCommand="{Binding RetryCommand}"
                                               StopRespondingCommand="{Binding StopCommand}" />
    </rte:SfRichTextEditor.AIAssistantSettings>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.AIAssistView;
using Syncfusion.Maui.RichTextEditor;
using System.Collections.ObjectModel;

richTextEditor.AIAssistantSettings = new RichTextEditorAIAssistantSettings
{
    AssistItems = new ObservableCollection<IAssistItem>(),
    RequestCommand = new Command<AssistItem>(OnRequest),
    ItemRetryCommand = new Command<AssistItem>(OnRetry),
    StopRespondingCommand = new Command(OnStop)
};
```

## AI Workflow

1. The user selects text and chooses an action from `AICommands`, or opens `AIQuery` and types a prompt.
2. The editor opens the AI Assistant popup. For `AICommands`, the selected text (or the whole document when nothing is selected) is attached to the request as context.
3. The editor adds a request item to `AssistItems` and runs `RequestCommand` with that item.
4. Your command sends the prompt to the AI provider.
5. When the provider replies, your code adds a response item to `AssistItems`.
6. The user reviews the response and chooses **Insert** to place it in the document, **Copy** to copy it, or **Retry** to ask again.

## Prompt Customization

The instructions behind the predefined actions (for example, "Shorten the following content without losing its core message:") are built into the editor and are not configurable through a public API. Customize the prompt in your `RequestCommand` instead:

- Read the prompt from the request item (`requestItem.Text`) and the attached content from `requestItem.Data`.
- Add your own system instructions, tone guidelines, or output-format rules before sending the prompt to the provider.

```csharp
private static string BuildPrompt(AssistItem requestItem)
{
    // Instruction typed or chosen by the user, followed by the attached content.
    return $"{requestItem.Text}\n{requestItem.Data as string}";
}
```

## Suggestions

Suggestion cards help users pick a direction without typing a prompt.

| Command | Suggestions |
|---|---|
| Change Tone | Professional, Casual, Direct, Friendly, Inspirational |
| Change Style | Business, Legal, Journalistic, Academic |
| Translate | English, German, French, Spanish, Japanese, Hindi, Arabic |

When the user opens `AIQuery`, the assistant shows these starter suggestions for the free-form prompt: **Summarize this page**, **Translate this page**, **Analyze for insights**, and **Create a task tracker**.

> N> The suggestion lists are fixed by the editor. To offer other tones, styles, or languages, ask the user to type the instruction in the `AIQuery` prompt box.

## Applying AI Output to the Editor

The assistant's **Insert** action writes the response into the document. You can also apply AI output from your own code with two public methods on `SfRichTextEditor`:

| Method | Description |
|---|---|
| `Task<bool> ReplaceSelectionAsync(string content)` | Replaces the current selection with plain text. When nothing is selected, the text is inserted at the cursor |
| `Task<bool> InsertAtCursorAsync(string content)` | Inserts plain text at the cursor position |

Both methods return `true` when the content was applied, and both take part in the undo and redo history.

```csharp
bool applied = await richTextEditor.ReplaceSelectionAsync("A shorter version of the selected text.");
if (!applied)
{
    // The editor is not initialized or has been disposed.
}
```

> N> Both methods accept plain text only. HTML or Markdown in the string is inserted as literal text.

## Complete Integration Example

The view model below owns the conversation, forwards prompts to an AI service, and supports Retry. `IAiService` stands for your own AI provider wrapper.

```csharp
using Syncfusion.Maui.AIAssistView;
using System.Collections.ObjectModel;
using System.Windows.Input;

public class AIAssistantViewModel
{
    private readonly IAiService aiService;

    public ObservableCollection<IAssistItem> AssistItems { get; set; } = new();

    public ICommand RequestCommand { get; set; }
    public ICommand RetryCommand { get; set; }

    public string InputText { get; set; } =
        "<p>In today's competitive landscape, effective marketing focuses on building lasting customer relationships.</p>";

    public AIAssistantViewModel(IAiService aiService)
    {
        this.aiService = aiService;
        RequestCommand = new Command<AssistItem>(OnRequest);
        RetryCommand = new Command<AssistItem>(OnRetry);
    }

    private async void OnRequest(AssistItem? requestItem)
    {
        if (requestItem == null)
        {
            return;
        }

        string response = await aiService.GetResponseAsync($"{requestItem.Text}\n{requestItem.Data as string}");

        AssistItems.Add(new AssistItem
        {
            Text = response,
            IsRequested = false,
            RequestItem = requestItem
        });
    }

    private void OnRetry(AssistItem? responseItem)
    {
        if (responseItem?.RequestItem is AssistItem requestItem)
        {
            OnRequest(requestItem);
        }
    }
}
```

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      IsGrouped="True"
                      Value="{Binding InputText}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="AICommands" />
        <rte:RichTextToolbarItem Type="AIQuery" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Underline" />
        <rte:RichTextToolbarItem Type="ParagraphFormat" />
        <rte:RichTextToolbarItem Type="ClearFormat" />
        <rte:RichTextToolbarItem Type="Undo" />
        <rte:RichTextToolbarItem Type="Redo" />
    </rte:SfRichTextEditor.ToolbarItems>
    <rte:SfRichTextEditor.AIAssistantSettings>
        <rte:RichTextEditorAIAssistantSettings AssistItems="{Binding AssistItems}"
                                               RequestCommand="{Binding RequestCommand}"
                                               ItemRetryCommand="{Binding RetryCommand}" />
    </rte:SfRichTextEditor.AIAssistantSettings>
</rte:SfRichTextEditor>
```

## Use Cases and Patterns

- **Draft generation** — Open `AIQuery` and ask for a first draft, then edit it in place.
- **Rewrite with a different tone** — Select a paragraph and use **Change Tone** to move between professional, casual, or friendly writing.
- **Grammar and readability** — Use **Check Grammar & Spelling** or **Improve Content** on selected text before publishing.
- **Summarize long documents** — Clear the selection and choose **Summarize** to work on the whole document.
- **Expand notes** — Use **Elaborate** to grow short bullet notes into full paragraphs.
- **Cleanup after import** — Combine the assistant with [Word, Markdown, and PDF workflows](word-import-export.md) to polish imported content before export.
- **Mention-aware writing** — Pair the assistant with [mentions](mentions.md) so reviewers can tag colleagues in the text the assistant produced.

## Limitations

- The editor does not ship an AI provider. Without a `RequestCommand` that returns a response item, the assistant shows no response.
- The predefined action prompts and suggestion lists are fixed and not configurable through public APIs.
- `ReplaceSelectionAsync` and `InsertAtCursorAsync` insert plain text only; formatting from the original selection is not preserved in the inserted text.
- The popup size and the response-loader state are internal and not configurable.

## Troubleshooting

### The AI toolbar items do not appear
Populating `ToolbarItems` replaces the default items. Add `AICommands` and `AIQuery` explicitly.

### Sending a prompt shows no response
Confirm that `AIAssistantSettings.RequestCommand` is set, and that your command adds an `AssistItem` with `IsRequested = false` to `AssistItems`.

### Retry does nothing
Set `ItemRetryCommand`. In the handler, read `responseItem.RequestItem` and resend the original request.

### The response replaces nothing when I call `ReplaceSelectionAsync`
The method returns `false` when the editor is not yet initialized or has been disposed. When the selection is collapsed, the content is inserted at the cursor instead of replacing text.

### The assistant is empty after setting `AIAssistantSettings` to null
This is expected. A `null` settings value removes the conversation and commands. Assign a new `RichTextEditorAIAssistantSettings` instead.

## Best Practices

- Keep `AssistItems` in a view model and bind it two-way so conversations survive popup open and close.
- Never hard-code AI provider keys in the app. Read them from a secure store or call your own backend that holds the key.
- Show failures as a response item with a clear message instead of leaving the conversation blank.
- Honor cancellation in `StopRespondingCommand` by cancelling the in-flight HTTP request.
- Use `IsGrouped="True"` on mobile so the AI items fit in the overlay toolbar. See [toolbar grouping](toolbar-grouping.md).
- Treat AI output as untrusted text: review it before inserting it into published content.

## Next Steps

- Add [word import and export](word-import-export.md), [PDF export](pdf-export.md), and [Markdown import and export](markdown-import-export.md) to move AI-edited content out of the editor
- Combine with [mentions](mentions.md) for collaborative review workflows
- Use [paste cleanup](paste-cleanup.md) and [clear format](clear-format.md) to normalize text before sending it to the AI
- Configure the toolbar with [toolbar configuration](toolbar.md)
- Handle content changes with [events and interactions](events-and-interactions.md)
