# Export Conversation

`SfAIAssistView` can add an export button to the toolbar. Users copy the conversation to the clipboard or download it as a file. Two formats are built in: Markdown and JSON.

## Table of Contents
- [Enable Export](#enable-export)
- [Export Menu](#export-menu)
- [Exporting and Exported Events](#exporting-and-exported-events)
- [Notes](#notes)

---

## Enable Export

| Property | Type | Default | Description |
|---|---|---|---|
| `EnableExport` | `bool` | `false` | Adds the export button to the toolbar |

The button needs the toolbar. Keep `ShowToolbar` set to `true` (see `references/toolbar.md`).

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           ShowToolbar="True"
                           EnableExport="True" />
```

```csharp
sfAIAssistView.EnableExport = true;
```

---

## Export Menu

The export button opens a menu with four actions.

| Menu item | Format | Destination | Content |
|---|---|---|---|
| Copy as Markdown | Markdown | Clipboard | Prompts, responses, and sources |
| Copy as JSON | JSON | Clipboard | Full message tree, including branches |
| Download .md | Markdown | File | Same as Markdown copy |
| Download .json | JSON | File | Same as JSON copy |

- The items are disabled while an export runs, or when there is nothing to export.
- The control shows a short notice when an export ends. The failure notice suggests Download for large conversations.
- Users can cancel a long export from the progress state.

---

## Exporting and Exported Events

### Exporting

Raised before the export snapshot is captured. Set `Cancel = true` to stop it.

| `ExportingEventArgs` property | Type | Description |
|---|---|---|
| `FormatId` | `string` | Format being exported, such as `markdown` or `json` |
| `Conversation` | `AssistConversationItem` | The conversation being exported, if any |
| `IsTemporaryChat` | `bool` | `true` when the current chat is temporary |
| `Cancel` | `bool` | Set to `true` to cancel |

### Exported

Raised once when an export ends, whether it completed, failed, or was canceled. When it did not complete, `FileName` is empty and `SizeInBytes` is `0`.

| `ExportedEventArgs` property | Type | Description |
|---|---|---|
| `FormatId` | `string` | Format that was exported |
| `FileName` | `string` | Name of the exported file |
| `SizeInBytes` | `long` | Size of the content |
| `MessageCount` | `int` | Number of exported messages |

```xaml
<syncfusion:SfAIAssistView EnableExport="True"
                           Exporting="OnExporting"
                           Exported="OnExported" />
```

```csharp
private void OnExporting(object sender, ExportingEventArgs e)
{
    if (e.IsTemporaryChat)
    {
        e.Cancel = true;
    }
}

private void OnExported(object sender, ExportedEventArgs e)
{
    Debug.WriteLine($"{e.FormatId}: {e.MessageCount} messages, {e.SizeInBytes} bytes");
}
```

---

## Notes

- To add your own entry beside export, use `ToolbarMenuOptions` (see `references/toolbar.md`).
