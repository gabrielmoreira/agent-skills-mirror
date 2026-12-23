# Find and Replace in the .NET MAUI Document Editor

This reference covers finding text, moving between matches, search options, replacing text, the search highlight color, and the options pane.

## Table of Contents

- [Find text](#find-text)
- [Navigate between matches](#navigate-between-matches)
- [Search options](#search-options)
- [Replace text](#replace-text)
- [Change the search highlight color](#change-the-search-highlight-color)
- [Show the options pane](#show-the-options-pane)
- [Troubleshooting](#troubleshooting)

## Find text

Call `FindAsync` to select the first match of the text. It returns the total number of matches in the document.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Find" Grid.Row="1" Clicked="OnFindClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnFindClicked(object? sender, EventArgs e)
{
    int matches = await documentEditor.FindAsync("Syncfusion");
}
```

## Navigate between matches

Call `FindNextAsync` to move the selection to the next match. Call `FindPreviousAsync` to move to the previous match. Both methods wrap around at the end or start of the document. Both return the total number of matches.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.FindAsync("Syncfusion");
await documentEditor.FindNextAsync("Syncfusion");
await documentEditor.FindPreviousAsync("Syncfusion");
```

## Search options

Use the `FindOptions` class to control how the text is matched. All find and replace methods accept it as an optional argument.

- `MatchCase`: matches the letter case when `true`. The default is `false`.
- `WholeWord`: matches whole words only when `true`. The default is `false`.

```csharp
using Syncfusion.Maui.DocumentEditor;

FindOptions options = new FindOptions
{
    MatchCase = true,
    WholeWord = true
};

int matches = await documentEditor.FindAsync("Edit", options);
```

## Replace text

Call `ReplaceAsync` to replace the next match. Call `ReplaceAllAsync` to replace every match. Both return the number of replacements made.

```csharp
using Syncfusion.Maui.DocumentEditor;

// Replace the next match.
int replaced = await documentEditor.ReplaceAsync("Hello", "Hi");

// Replace all matches.
int replacedAll = await documentEditor.ReplaceAllAsync("Hello", "Hi", new FindOptions { MatchCase = true });
```

## Change the search highlight color

Set `SearchHighlightColor` to change the color that highlights matches. The default value is `#FFE97F`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         SearchHighlightColor="LightGreen" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    SearchHighlightColor = Colors.LightGreen
};
```

## Show the options pane

Call `ShowOptionsPaneAsync` to show the options pane of the editor.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.ShowOptionsPaneAsync();
```

## Troubleshooting

**Problem: `FindAsync` returns `0`.**
Cause: the text does not appear in the document, or the case or whole-word options exclude it.
Fix: check the text. Set `MatchCase` and `WholeWord` to `false`, or remove them, to widen the search.

**Problem: `ReplaceAsync` changes a different match than expected.**
Cause: `ReplaceAsync` replaces the next match, and the match it picks depends on the current selection.
Fix: select the match you want with `FindAsync` or `FindNextAsync`, then call `ReplaceAsync`.

**Problem: the match highlight is hard to see.**
Cause: the default color is `#FFE97F`.
Fix: set `SearchHighlightColor` to a color that suits your theme.

**Problem: search methods do nothing before the document loads.**
Cause: the editor is not ready.
Fix: call the methods after `EditorReady` is raised.
