# Images and Hyperlinks in the .NET MAUI Document Editor

This reference covers inserting images from a stream, setting their size, alternative text, and wrapping, turning the resize handles on or off, reading the selected image, and inserting, removing, and handling hyperlinks.

## Table of Contents

- [Insert an image](#insert-an-image)
- [Set image size, alternative text, and text wrapping](#set-image-size-alternative-text-and-text-wrapping)
- [Enable or disable the image resizer](#enable-or-disable-the-image-resizer)
- [Check whether an image is selected](#check-whether-an-image-is-selected)
- [Insert a hyperlink](#insert-a-hyperlink)
- [Remove a hyperlink](#remove-a-hyperlink)
- [Handle hyperlink clicks](#handle-hyperlink-clicks)
- [Troubleshooting](#troubleshooting)

## Insert an image

Call `InsertImageAsync` to insert an image at the cursor. Pass a `Stream` that contains the image. You can also pass optional `ImageInsertOptions`.

The editor detects the image format from its content. It supports JPEG, PNG, GIF, BMP, WebP, and SVG. An image in another format is inserted as PNG.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Image" Grid.Row="1" Clicked="OnInsertImageClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertImageClicked(object? sender, EventArgs e)
{
    FileResult? file = await FilePicker.PickAsync(new PickOptions
    {
        FileTypes = FilePickerFileType.Images
    });

    if (file == null)
        return;

    using Stream stream = await file.OpenReadAsync();
    await documentEditor.InsertImageAsync(stream);
}
```

## Set image size, alternative text, and text wrapping

Use `ImageInsertOptions` to configure the image while it is inserted. It has these properties:

- `Width`: width in points. When `null`, the image keeps its own width.
- `Height`: height in points. When `null`, the image keeps its own height.
- `AltText`: alternative text for the image.
- `WrapStyle`: how text wraps around the image. When `null`, the editor's default wrapping applies.

```csharp
using Syncfusion.Maui.DocumentEditor;

using Stream stream = await file!.OpenReadAsync();
await documentEditor.InsertImageAsync(stream, new ImageInsertOptions
{
    Width = 200,
    Height = 150,
    AltText = "Company logo",
});
```

## Enable or disable the image resizer

Set `EnableImageResizer` to `false` to hide the resize handles that users drag to resize an image. The default value is `true`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         EnableImageResizer="False" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    EnableImageResizer = false
};
```

## Check whether an image is selected

Call `GetSelectionContextAsync` to get a `SelectionContext`. Its image properties describe the selected image:

- `IsImageSelected`
- `ImageWidth`
- `ImageHeight`
- `ImageAltText`

The context comes from the last state the editor reported. It can lag slightly behind the selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

SelectionContext context = await documentEditor.GetSelectionContextAsync();
if (context.IsImageSelected)
{
    double width = context.ImageWidth;
    double height = context.ImageHeight;
    string altText = context.ImageAltText;
}
```

## Insert a hyperlink

Call `InsertHyperlinkAsync` to insert a hyperlink at the cursor. Pass the target and the text to display.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Hyperlink" Grid.Row="1" Clicked="OnInsertHyperlinkClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertHyperlinkClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertHyperlinkAsync("https://www.syncfusion.com", "Syncfusion");
}
```

## Remove a hyperlink

Call `RemoveHyperlinkAsync` to remove the hyperlink at the selection. The display text stays in the document.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.RemoveHyperlinkAsync();
```

## Handle hyperlink clicks

The `HyperlinkClicked` event fires when the user follows a hyperlink in the document. `HyperlinkEventArgs` provides:

- `Url`: the target of the hyperlink.
- `LinkType`: a `HyperlinkType` value: `WebPage`, `Bookmark`, or `Email`.
- `Handled`: set to `true` when your app handles the link. The default is `false`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         HyperlinkClicked="OnHyperlinkClicked" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.HyperlinkClicked += OnHyperlinkClicked;

private async void OnHyperlinkClicked(object? sender, HyperlinkEventArgs e)
{
    if (e.LinkType == HyperlinkType.WebPage)
    {
        e.Handled = true;
        await Launcher.OpenAsync(e.Url);
    }
}
```

Set `Handled` to `true` for web links that your app opens itself.

## Troubleshooting

**Problem: the inserted image does not appear.**
Cause: the stream does not contain an image in a supported format. Formats other than JPEG, PNG, GIF, BMP, WebP, and SVG are inserted as PNG.
Fix: check that the stream holds an image file. Convert unusual formats to one of the supported types before you insert them.

**Problem: the image has no resize handles.**
Cause: `EnableImageResizer` is `false`.
Fix: set `EnableImageResizer` to `true`.

**Problem: the image has the wrong size.**
Cause: `Width` and `Height` are `null` by default, so the image keeps its own size.
Fix: set `Width` and `Height` in `ImageInsertOptions`.

**Problem: `ImageWidth` or `ImageAltText` is stale after you select an image.**
Cause: `GetSelectionContextAsync` returns the last state the editor reported.
Fix: call it again after the selection has settled.

**Problem: clicking a hyperlink does nothing in the app.**
Cause: the `HyperlinkClicked` handler is not attached, or it sets `Handled` without opening the link.
Fix: attach the handler and open the link in it, or leave `Handled` as `false` if the editor should handle the click.

**Problem: hyperlink methods do nothing.**
Cause: the methods run after `EditorReady`.
Fix: call them after the event fires.
