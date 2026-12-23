# Styles and Formatting in the .NET MAUI Document Editor

This reference covers reading the styles defined in a document, reading the style at the selection, and applying or clearing character and paragraph formatting.

## Table of Contents

- [Get styles](#get-styles)
- [Get the style at the selection](#get-the-style-at-the-selection)
- [Format the selection directly](#format-the-selection-directly)
- [Get style names](#get-style-names)
- [Troubleshooting](#troubleshooting)

Call the style methods after the `EditorReady` event is raised and a document is loaded.

## Get Style Names Async

Use `GetStyleNamesAsync` to list the names available in the document first.

```csharp
using Syncfusion.Maui.DocumentEditor;

IReadOnlyList<string> names = await documentEditor.GetStyleNamesAsync(StyleType.Paragraph);

```

A table of contents is built from heading styles. Apply `Heading 1` or `Heading 2` to the title and section headings before you call `InsertTableOfContentsAsync`. If the list from `GetStyleNamesAsync` has no heading names, the document has no heading styles. Add them with `CreateStyle` or use a template that defines them.

Use `CreateStyle` to add a style from its JSON definition. Pass `modifyExisting` as `false` to create a new style, or `true` to change one with the same name. The JSON must use the editor's style format.

Source note: the Syncfusion docs in this skill do not cover `ApplyStyle` or `CreateStyle`. These members are documented in the `Syncfusion.Maui.DocumentEditor` 36.1.28 package XML documentation. Confirm them against your installed version.

## Direct formatting

Direct formatting changes how text looks. It does not add the paragraph to a table of contents. Use `ApplyCharacterFormatAsync` and `ApplyParagraphFormatAsync` for font and alignment changes that do not need a heading style.

## Get styles

Call `GetStylesAsync` with a `StyleType` to get the styles in the document as `StyleInfo` objects. Each `StyleInfo` provides:

- `Name`: the name of the style.
- `Type`: the type of the style, as a `StyleType` value.

```csharp
using Syncfusion.Maui.DocumentEditor;

IReadOnlyList<StyleInfo> styles = await documentEditor.GetStylesAsync(StyleType.Paragraph);
foreach (StyleInfo style in styles)
{
    System.Diagnostics.Debug.WriteLine($"{style.Name} ({style.Type})");
}
```

## Get the style at the selection

Call `GetSelectionContextAsync` to get a `SelectionContext`. Its `StyleName` property is the name of the style at the selection. The context is built from the last state the editor reported, so it can lag slightly behind the selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

SelectionContext context = await documentEditor.GetSelectionContextAsync();
string styleName = context.StyleName;
```

## Format the selection directly

Apply character and paragraph formatting to the selection with these methods:

- `ApplyCharacterFormatAsync` takes a `CharacterFormat`.
- `ApplyParagraphFormatAsync` takes a `ParagraphFormat`.

Any member of `CharacterFormat` or `ParagraphFormat` that is `null` is left unchanged.

Call `ClearFormattingAsync` to clear the formatting of the selection. Call `GetSelectionFormatAsync` to read it.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.ApplyCharacterFormatAsync(new CharacterFormat { Bold = true, FontSize = 16 });
await documentEditor.ApplyParagraphFormatAsync(new ParagraphFormat { Alignment = ParagraphAlignment.Center });

SelectionFormat format = await documentEditor.GetSelectionFormatAsync();
await documentEditor.ClearFormattingAsync();
```

## Get style names

Call `GetStyleNamesAsync` to get only the names of the styles. Pass a `StyleType` to filter the names: `Paragraph`, `Character`, or `Table`. With no argument, the method returns all styles.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Get Style Names" Grid.Row="1" Clicked="OnGetStyleNamesClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnGetStyleNamesClicked(object? sender, EventArgs e)
{
    IReadOnlyList<string> paragraphStyles = await documentEditor.GetStyleNamesAsync(StyleType.Paragraph);
}
```

## Troubleshooting

**Problem: `GetStylesAsync` or `GetStyleNamesAsync` returns no styles.**
Cause: the methods run before a document is loaded.
Fix: call them after `EditorReady` is raised and a document is open.

**Problem: `StyleName` is not the style the user just clicked.**
Cause: `GetSelectionContextAsync` returns the last state the editor reported, so it can lag behind the selection.
Fix: call it again after the selection has settled.

**Problem: a formatting call has no effect on one property.**
Cause: a `null` member of `CharacterFormat` or `ParagraphFormat` is left unchanged.
Fix: set the members you want to change. Leave the others `null`.

**Problem: formatting calls do nothing before the document loads.**
Cause: the editor is not ready.
Fix: call them after `EditorReady` is raised.
