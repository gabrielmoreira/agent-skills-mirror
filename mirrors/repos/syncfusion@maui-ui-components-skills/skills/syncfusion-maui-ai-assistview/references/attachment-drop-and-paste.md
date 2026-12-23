# Attachment Drag-and-Drop and Paste

Users can add attachments without the file picker. They can drag files onto the chat, or paste files and images from the clipboard into the prompt editor. Both paths add a `PromptAttachment` (or `AssistAttachment` for `SfAIAssistView`) to the attachment list.

## Table of Contents
- [How It Works](#how-it-works)
- [Platform Support](#platform-support)
- [Drag-and-Drop](#drag-and-drop)
- [Paste from Clipboard](#paste-from-clipboard)
- [Properties That Apply](#properties-that-apply)
- [Rejected Files and Toasts](#rejected-files-and-toasts)
- [Notes](#notes)

---

## How It Works

There is nothing to turn on. The public API has no switch for drop or paste.

- **Drop:** `SfAIAssistView` attaches a native drop handler when it loads. While files are dragged over the chat or banner, it shows a drop overlay. On drop, it copies each accepted file into memory and adds it as an attachment.
- **Paste:** The prompt editor handles Ctrl+V, Cmd+V, and the context-menu Paste. If the clipboard holds files or images, they become attachments. Plain text pastes as normal text.

---

## Platform Support

| Platform | Drop | Paste |
|---|---|---|
| Windows | Yes | Yes |
| iOS | Yes | Yes |
| Mac Catalyst | Yes | Yes |
| Android | No | Yes |

---

## Drag-and-Drop

The drop overlay appears only when:

- The control shows the banner or the chat.
- No other popup is open. These popups are the context menus, the attachment menu, the toolbar menu, the sources popup, and the prompt library.

The overlay text is localized. It reads "Drop files to add them to the chat" with a detail line such as "Up to 10 files, 10 MB each". The count comes from `MaxAttachmentCount`.

### Built-in limits

| Rule | Value |
|---|---|
| Size per file | 10 MB (fixed) |
| Allowed types | `.png .jpg .jpeg .gif .bmp .webp .heic .heif .tif .tiff .pdf .txt .text .md .csv .json .xml .log .doc .docx .rtf .xls .xlsx .ppt .pptx` |
| Count | `MaxAttachmentCount` |
| Several files | `AllowMultiplePick` (when `false`, only the first dropped file is used) |
| Duplicates | `PreventDuplicateAttachments` (matches file name or path) |

> **Note:** The 10 MB limit and the type list are not configurable.

---

## Paste from Clipboard

Paste works in `SfAIAssistView` and in a standalone `SfPromptInputView`. Pasted items without a file name get a generated name that starts with `Pasted` and ends with the content extension, such as `Pasted20250101120000123.png`.

Paste respects `MaxAttachmentCount` and `PreventDuplicateAttachments`. If the list is full, the control stops adding items and shows a toast.

---

## Properties That Apply

Set these on `SfAIAssistView` or on `SfPromptInputView`.

| Property | Type | Default | Effect |
|---|---|---|---|
| `MaxAttachmentCount` | `int` | `10` | Total attachments allowed |
| `PreventDuplicateAttachments` | `bool` | `false` | Skips files that are already attached |
| `AllowMultiplePick` | `bool` | `true` | Allows several files in one drop |

### XAML

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView"
                           MaxAttachmentCount="5"
                           PreventDuplicateAttachments="True"
                           AllowMultiplePick="True" />
```

### C#

```csharp
sfAIAssistView.MaxAttachmentCount = 5;
sfAIAssistView.PreventDuplicateAttachments = true;
sfAIAssistView.AllowMultiplePick = true;
```

---

## Rejected Files and Toasts

When a drop is rejected, the control shows a toast. It reports a full list, a file over 10 MB, an unsupported type, a permission failure, or a read failure. Duplicates and empty drops stay silent.

To suppress these toasts, handle `SfAIAssistView.ToastOpening` and set `ToastNotificationEventArgs.Cancel` to `true`. See `references/toast-notifications.md`.

---

## Notes

- A standalone `SfPromptInputView` supports paste. Drop is owned by `SfAIAssistView`, so a standalone input does not accept drops by itself.
- Attachments stay in memory as `FileContent` streams. For large files, upload them in your send handler and clear the list.
- Image attachments show a thumbnail in the editor.
