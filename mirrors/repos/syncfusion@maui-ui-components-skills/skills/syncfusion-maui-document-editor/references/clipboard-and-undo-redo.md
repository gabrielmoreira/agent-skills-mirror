# Clipboard, Undo, and Redo in the .NET MAUI Document Editor

This reference covers cut, copy, and paste from code, paste formatting, local paste, undo and redo, the availability properties, and batch edits.

## Table of Contents

- [Cut content](#cut-content)
- [Copy content](#copy-content)
- [Paste content](#paste-content)
- [Local paste](#local-paste)
- [Undo an edit](#undo-an-edit)
- [Redo an edit](#redo-an-edit)
- [Check undo and redo availability](#check-undo-and-redo-availability)
- [Batch edit](#batch-edit)
- [Troubleshooting](#troubleshooting)

## Cut content

Call `CutAsync` to cut the selected content to the editor's clipboard.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Cut" Grid.Row="1" Clicked="OnCutClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnCutClicked(object? sender, EventArgs e)
{
    await documentEditor.CutAsync();
}
```

## Copy content

Call `CopyAsync` to copy the selected content to the editor's clipboard. The selection stays unchanged.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Copy" Grid.Row="1" Clicked="OnCopyClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnCopyClicked(object? sender, EventArgs e)
{
    await documentEditor.CopyAsync();
}
```

## Paste content

Call `PasteAsync` to paste the content of the editor's clipboard at the selection. The optional `PasteOption` parameter sets the formatting. When the option is `null`, the paste keeps the source formatting.

The `PasteOption` values are:

- `KeepSourceFormatting`: keeps the formatting of the copied content.
- `MergeFormatting`: merges the copied content with the formatting at the destination.
- `TextOnly`: pastes the content as unformatted text.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Paste as Text" Grid.Row="1" Clicked="OnPasteTextClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnPasteTextClicked(object? sender, EventArgs e)
{
    await documentEditor.PasteAsync(PasteOption.TextOnly);
}
```

To keep the source formatting, pass `PasteOption.KeepSourceFormatting`. To merge with the destination formatting, pass `PasteOption.MergeFormatting`.

## Local paste

The `EnableLocalPaste` property controls whether content copied inside the editor can be pasted back into it. The default value is `true`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         EnableLocalPaste="False" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    EnableLocalPaste = false
};

this.Content = documentEditor;
```

## Undo an edit

Call `Undo` to revert the last edit. The method returns immediately and runs the command on the UI thread. Errors are not reported to the caller.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Undo" Grid.Row="1" Clicked="OnUndoClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private void OnUndoClicked(object? sender, EventArgs e)
{
    documentEditor.Undo();
}
```

## Redo an edit

Call `Redo` to re-apply the last undone edit. Like `Undo`, it returns immediately and does not report errors.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Redo" Grid.Row="1" Clicked="OnRedoClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private void OnRedoClicked(object? sender, EventArgs e)
{
    documentEditor.Redo();
}
```

## Check undo and redo availability

The `CanUndo` property is `true` when an edit can be undone. The `CanRedo` property is `true` when an undone edit can be re-applied. Both are read-only, and both default to `false`. Use them to enable or disable your undo and redo buttons.

```csharp
using Syncfusion.Maui.DocumentEditor;

bool canUndo = documentEditor.CanUndo;
bool canRedo = documentEditor.CanRedo;

undoButton.IsEnabled = documentEditor.CanUndo;
redoButton.IsEnabled = documentEditor.CanRedo;
```

`CanUndo` and `CanRedo` are bindable properties. The editor updates them as edits are made, undone, and redone, so you can bind them in XAML:

```xml
<Button Text="Undo"
        IsEnabled="{Binding CanUndo, Source={x:Reference documentEditor}}"
        Clicked="OnUndoClicked" />
```

## Batch edit

Call `BeginBatchEditAsync` before a group of edits, and `EndBatchEditAsync` after them. While a batch is open, the document is not laid out after each edit. Call `EndBatchEditAsync` in a `finally` block so the batch always closes.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.BeginBatchEditAsync();
try
{
    await documentEditor.InsertTextAsync("Hello");
    await documentEditor.InsertPageBreakAsync();
}
finally
{
    await documentEditor.EndBatchEditAsync();
}
```

## Troubleshooting

**Problem: the Undo or Redo button stays disabled.**
Cause: `CanUndo` or `CanRedo` is `false`. There is no edit to undo, or no undone edit to redo.
Fix: bind the button's `IsEnabled` to `CanUndo` or `CanRedo`, as shown above.

**Problem: `Undo` or `Redo` does nothing, and no error appears.**
Cause: `Undo` and `Redo` do not report errors to the caller.
Fix: check the state with `CanUndo` and `CanRedo` instead of relying on an exception.

**Problem: bulk edits feel slow or stutter.**
Cause: the document is laid out after each edit.
Fix: wrap the edits in `BeginBatchEditAsync` and `EndBatchEditAsync`.

**Problem: pasting from inside the editor does nothing.**
Cause: `EnableLocalPaste` is `false`.
Fix: set `EnableLocalPaste` to `true`.

**Problem: pasted text has the source font and colors.**
Cause: `PasteAsync` keeps the source formatting by default.
Fix: pass `PasteOption.MergeFormatting` or `PasteOption.TextOnly`.
