# Selection and Bookmarks in the .NET MAUI Document Editor

This reference covers selecting content, reading selected text, working with bookmarks, deleting the selection, and reading the selection's formatting and context.

## Table of Contents

- [Select all content](#select-all-content)
- [Get the selected text](#get-the-selected-text)
- [Select a bookmark](#select-a-bookmark)
- [Select a table region](#select-a-table-region)
- [Delete the selection](#delete-the-selection)
- [Get the selection format](#get-the-selection-format)
- [Get the selection context](#get-the-selection-context)
- [Insert a bookmark](#insert-a-bookmark)
- [Delete a bookmark](#delete-a-bookmark)
- [Troubleshooting](#troubleshooting)

The selection methods are asynchronous. Call them after `EditorReady` is raised. Selecting a table region needs the cursor inside a table.

## Select all content

Call `SelectAllAsync` to select the entire document.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Select All" Grid.Row="1" Clicked="OnSelectAllClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnSelectAllClicked(object? sender, EventArgs e)
{
    await documentEditor.SelectAllAsync();
}
```

## Get the selected text

Call `GetSelectedTextAsync` to get the text of the current selection. It returns an empty string when nothing is selected.

```csharp
using Syncfusion.Maui.DocumentEditor;

string selectedText = await documentEditor.GetSelectedTextAsync();
```

## Select a bookmark

Call `GetBookmarksAsync` to get the names of the bookmarks in the document. Call `SelectBookmarkAsync` with a name to select the content of that bookmark.

```csharp
using Syncfusion.Maui.DocumentEditor;

IReadOnlyList<string> bookmarks = await documentEditor.GetBookmarksAsync();

if (bookmarks.Count > 0)
{
    await documentEditor.SelectBookmarkAsync(bookmarks[0]);
}
```

## Select a table region

Call `SelectTableRegionAsync` to select the cell, row, column, or whole table that contains the cursor. The `TableSelectionRegion` values are:

- `Cell`: the cell that contains the cursor.
- `Row`: the row that contains the cursor.
- `Column`: the column that contains the cursor.
- `Table`: the whole table.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.SelectTableRegionAsync(TableSelectionRegion.Row);
```

## Delete the selection

Call `DeleteSelectionAsync` to remove the selected content.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Delete Selection" Grid.Row="1" Clicked="OnDeleteSelectionClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnDeleteSelectionClicked(object? sender, EventArgs e)
{
    await documentEditor.DeleteSelectionAsync();
}
```

## Get the selection format

Call `GetSelectionFormatAsync` to get the character and paragraph formatting of the selection. It returns a `SelectionFormat` with `Character` and `Paragraph` properties.

A property that is `null` means the formatting is mixed or not set in the selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

SelectionFormat format = await documentEditor.GetSelectionFormatAsync();

bool? isBold = format.Character.Bold;
double? fontSize = format.Character.FontSize;
ParagraphAlignment? alignment = format.Paragraph.Alignment;
```

## Get the selection context

Call `GetSelectionContextAsync` to get a `SelectionContext` that describes the selection. It includes the selected text, the font details, the style name, and table, image, and list information.

```csharp
using Syncfusion.Maui.DocumentEditor;

SelectionContext context = await documentEditor.GetSelectionContextAsync();

string text = context.SelectedText;
string style = context.StyleName;
bool inTable = context.IsInTable;
```

## Insert a bookmark

Call `InsertBookmarkAsync` with a name to insert a bookmark at the current selection.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Bookmark" Grid.Row="1" Clicked="OnInsertBookmarkClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertBookmarkClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertBookmarkAsync("Summary");
}
```

## Delete a bookmark

Call `DeleteBookmarkAsync` with the name of an existing bookmark.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Delete Bookmark" Grid.Row="1" Clicked="OnDeleteBookmarkClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnDeleteBookmarkClicked(object? sender, EventArgs e)
{
    await documentEditor.DeleteBookmarkAsync("Summary");
}
```

## Troubleshooting

**Problem: `GetSelectedTextAsync` returns an empty string.**
Cause: nothing is selected.
Fix: select content first, for example with `SelectAllAsync`.

**Problem: `SelectTableRegionAsync` does nothing.**
Cause: the cursor is not inside a table.
Fix: move the cursor into a table, then call the method.

**Problem: `SelectBookmarkAsync` does nothing.**
Cause: the name does not match an existing bookmark.
Fix: get the names with `GetBookmarksAsync` and use one of them exactly.

**Problem: `SelectionContext` values look out of date.**
Cause: the context is built from the last state the editor reported.
Fix: call `GetSelectionContextAsync` after the selection has settled.

**Problem: bookmark markers are not visible.**
Cause: `ShowBookmarks` is `false`, which is the default.
Fix: set `ShowBookmarks` to `true`. See `layout-and-pages.md`.
