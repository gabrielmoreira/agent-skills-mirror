# Insert Content in the .NET MAUI Document Editor

This reference covers inserting text, fields, page numbers, a table of contents, footnotes, endnotes, and text boxes, and opening an editor dialog from code.

## Table of Contents

- [Insert text](#insert-text)
- [Insert a field](#insert-a-field)
- [Insert a page number](#insert-a-page-number)
- [Table of contents](#table-of-contents)
- [Insert a footnote](#insert-a-footnote)
- [Insert an endnote](#insert-an-endnote)
- [Insert a text box](#insert-a-text-box)
- [Open a dialog](#open-a-dialog)
- [Troubleshooting](#troubleshooting)

Call these methods after the `EditorReady` event is raised.

## Insert text

Call `InsertTextAsync` to insert text at the cursor. The text replaces the current selection. The insert is one undo step.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Text" Grid.Row="1" Clicked="OnInsertTextClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTextClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertTextAsync("Hello World");
}
```

## Insert a field

Call `InsertFieldAsync` with a field code, such as `DATE`. The optional `result` parameter sets the text shown for the field. When `result` is `null`, the editor calculates the text.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertFieldClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertFieldAsync(
            "DATE",
            DateTime.Now.ToString("MM/dd/yyyy"));
}
```

## Page number in a footer

`InsertPageNumberAsync` inserts at the cursor. To put the number in a footer, move the cursor into the footer first, insert the page number, then return to the body.


```csharp
using Syncfusion.Maui.DocumentEditor;

// Add the page number
await documentEditor.InsertPageNumberAsync();
```

The package docs do not show a complete footer recipe. Check the footer on a test document, and confirm that `InsertPageNumberAsync` writes into the footer and not the body. The `DefaultSectionFormat` property sets `FooterDistance`, the distance from the page bottom to the footer. It does not add footer content.

Source note: the Syncfusion docs in this skill do not cover footers. These members come from the package XML documentation. Confirm them against your installed version.

## Insert a page number

Call `InsertPageNumberAsync` to insert a page number. The optional `numberFormat` parameter sets the format. When it is `null`, the editor uses the default format.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertPageNumberClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertPageNumberAsync();
}
```

## Table of contents

Call `InsertTableOfContentsAsync` to insert a table of contents. Pass a `TableOfContentsOptions` object to control it. The options are:

- `StartLevel`: the first heading level to include. The default is `1`.
- `EndLevel`: the last heading level to include. The default is `3`.
- `IncludeHyperlink`: makes each entry a hyperlink.
- `IncludePageNumber`: shows page numbers.
- `RightAlignPageNumber`: aligns page numbers to the right margin.
- `IncludeOutlineLevels`: includes outline levels.
- `TabLeader`: sets the leader character between the entry and the page number.

Call `UpdateTableOfContentsAsync` to refresh the table of contents at the selection.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Table of Contents" Grid.Row="1" Clicked="OnInsertTocClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTocClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertTableOfContentsAsync(new TableOfContentsOptions { StartLevel = 1, EndLevel = 2 });
    await documentEditor.UpdateTableOfContentsAsync();
}
```

## Insert a footnote

Call `InsertFootnoteAsync` to insert a footnote at the current selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertFootnoteClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertFootnoteAsync();
}
```

## Insert an endnote

Call `InsertEndnoteAsync` to insert an endnote at the current selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertEndnoteClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertEndnoteAsync();
}
```

## Insert a text box

Call `InsertTextBoxAsync` to open the editor's dialog for inserting a text box. The user finishes the insert in the dialog.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertTextBoxClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertTextBoxAsync();
}
```

## Open a dialog

Call `ShowDialogAsync` with a `DocumentDialogType` value to open one of the editor's dialogs. The supported values are:

- `Hyperlink`, `Table`, `Bookmark`, `TableOfContents`
- `PageSetup`, `ContentControlProperties`, `PictureContentControl`, `DatepickerContentControl`
- `Columns`, `List`, `Style`, `Styles`, `Paragraph`, `Font`
- `TableProperties`, `BordersAndShading`, `TableOptions`, `TextBox`

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Page Setup" Grid.Row="1" Clicked="OnPageSetupClicked" />
</Grid>
```

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnPageSetupClicked(object? sender, EventArgs e)
{
    await documentEditor.ShowDialogAsync(DocumentDialogType.PageSetup);
}
```

## Troubleshooting

**Problem: an insert call does nothing.**
Cause: the editor is not ready. The insert methods run after `EditorReady`.
Fix: call the insert method from the `EditorReady` handler or after it has fired.

**Problem: the table of contents is empty or out of date.**
Cause: the table of contents is built from headings at the levels you set. It does not refresh on its own after later edits.
Fix: check `StartLevel` and `EndLevel`, then call `UpdateTableOfContentsAsync` after you change the headings.

**Problem: the inserted field shows the wrong text.**
Cause: `result` is `null`, so the editor calculates the text.
Fix: pass the text you want in `result`.

**Problem: `InsertTextBoxAsync` shows a dialog instead of inserting text.**
Cause: the method opens the editor's text box dialog. It does not insert text directly.
Fix: this is expected. Use `InsertTextAsync` for plain text.
