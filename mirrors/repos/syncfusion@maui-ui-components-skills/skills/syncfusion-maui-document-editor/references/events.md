# Events in the .NET MAUI Document Editor

This reference covers the events that report content, document, zoom, and page changes; events that run before a ribbon command or print; key presses; and the revision event. Document open events are in `open-save-print.md`, and comment events are in `comments.md`.

## Table of Contents

- [ContentChanged](#contentchanged)
- [DocumentChanged](#documentchanged)
- [ZoomChanged](#zoomchanged)
- [PageChanged](#pagechanged)
- [CommandExecuting](#commandexecuting)
- [KeyDown](#keydown)
- [Printing](#printing)
- [BeforeAcceptRejectChanges](#beforeacceptrejectchanges)
- [Troubleshooting](#troubleshooting)

## ContentChanged

The `ContentChanged` event fires when the document content changes. `ContentChangedEventArgs` provides `WordCount` and `IsDirty`. The values come from the last state the editor reported, so they can lag one update behind the change.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ContentChanged="OnContentChanged" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.ContentChanged += OnContentChanged;

private void OnContentChanged(object? sender, ContentChangedEventArgs e)
{
    int words = e.WordCount;
}
```

## DocumentChanged

The `DocumentChanged` event fires when a different document is loaded.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         DocumentChanged="OnDocumentChanged" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.DocumentChanged += OnDocumentChanged;

private void OnDocumentChanged(object? sender, EventArgs e)
{
    // Update the title of the page.
}
```

## ZoomChanged

The `ZoomChanged` event fires when the zoom changes. `ZoomChangedEventArgs.NewZoomFactor` reports the zoom as a percent. The `ZoomFactor` property is a factor, where `1` is 100 percent.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ZoomChanged="OnZoomChanged" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.ZoomChanged += OnZoomChanged;

private void OnZoomChanged(object? sender, ZoomChangedEventArgs e)
{
    double zoom = e.NewZoomFactor;
}
```

## PageChanged

The `PageChanged` event fires when the current page or the page count changes. Read `PageChangedEventArgs.CurrentPage` for the page, or read the `CurrentPage` and `PageCount` properties.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         PageChanged="OnPageChanged" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.PageChanged += OnPageChanged;

private void OnPageChanged(object? sender, PageChangedEventArgs e)
{
    int page = e.CurrentPage;
}
```

## CommandExecuting

The `CommandExecuting` event fires before a ribbon command runs. Set `DocumentEditingEventArgs.Cancel` to `true` to stop the command. The event covers the ribbon buttons that map to an `EditorCommand`. Keyboard shortcuts are not reported.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         CommandExecuting="OnCommandExecuting" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.CommandExecuting += OnCommandExecuting;

private void OnCommandExecuting(object? sender, DocumentEditingEventArgs e)
{
    e.Cancel = e.Command == EditorCommand.Cut;
}
```

## KeyDown

The `KeyDown` event fires when a key is pressed on a hardware keyboard. `KeyEventArgs` provides `Key`, `Ctrl`, `Shift`, `Alt`, `Meta`, and `Handled`.

The event fires after the editor has handled the key, so it cannot block the key. Use it to react to a shortcut, such as saving on Ctrl+S.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         KeyDown="OnKeyDown" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.KeyDown += OnKeyDown;

private void OnKeyDown(object? sender, KeyEventArgs e)
{
    bool isSave = e.Ctrl && e.Key == "s";
}
```

## Printing

The `Printing` event fires before the document prints. Set `PrintingEventArgs.Cancel` to `true` to cancel the print. See `open-save-print.md` for the `PrintAsync` method.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         Printing="OnPrinting" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.Printing += OnPrinting;

private void OnPrinting(object? sender, PrintingEventArgs e)
{
    e.Cancel = false;
}
```

## BeforeAcceptRejectChanges

The `BeforeAcceptRejectChanges` event fires before tracked changes are accepted or rejected. `RevisionActionEventArgs` provides:

- `Action`: a `RevisionAction` value.
- `Cancel`: set to `true` to cancel the change.

Setting `Cancel` cancels changes that the API accepts or rejects. For changes accepted or rejected from the UI, the event fires after the operation, and `Cancel` is ignored.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         BeforeAcceptRejectChanges="OnBeforeAcceptRejectChanges" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.BeforeAcceptRejectChanges += OnBeforeAcceptRejectChanges;

private void OnBeforeAcceptRejectChanges(object? sender, RevisionActionEventArgs e)
{
    e.Cancel = e.Action == RevisionAction.Accept;
}
```

## Troubleshooting

**Problem: `ContentChanged` shows a word count that is one update behind.**
Cause: the values come from the last state the editor reported.
Fix: read the value in a later update, or use `WordCount` only as an approximate count.

**Problem: the zoom value looks 100 times too large.**
Cause: `NewZoomFactor` is a percent, while `ZoomFactor` is a factor.
Fix: use `NewZoomFactor` for percent and `ZoomFactor` for a factor. Do not mix them.

**Problem: `CommandExecuting` does not fire for a keyboard shortcut.**
Cause: the event covers ribbon commands only. Keyboard shortcuts are not reported.
Fix: use `KeyDown` to react to shortcuts.

**Problem: `KeyDown` cannot stop a key.**
Cause: the event fires after the editor has handled the key.
Fix: use `CommandExecuting` to block a ribbon command, or accept that the key still takes effect.

**Problem: printing does nothing.**
Cause: a `Printing` handler set `Cancel` to `true`.
Fix: check the `Printing` handler logic.

**Problem: `BeforeAcceptRejectChanges` does not stop a change made in the UI.**
Cause: for UI actions, the event fires after the operation and `Cancel` is ignored.
Fix: block only API calls with this event. For UI actions, handle the change after it happens.
