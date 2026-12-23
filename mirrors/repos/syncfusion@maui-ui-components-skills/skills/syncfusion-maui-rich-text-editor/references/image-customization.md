# Image Customization

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Image Quick Toolbar Workflow](#image-quick-toolbar-workflow)
- [Configure Image Settings](#configure-image-settings)
- [Customize the Quick Toolbar Items](#customize-the-quick-toolbar-items)
- [Resize Bounds and Aspect Ratio](#resize-bounds-and-aspect-ratio)
- [Programmatic Image API](#programmatic-image-api)
- [ImageChanged Event](#imagechanged-event)
- [Reading the Selected Image](#reading-the-selected-image)
- [Accessibility Guidance](#accessibility-guidance)
- [Image Customization in the Block Schema](#image-customization-in-the-block-schema)
- [Export Considerations](#export-considerations)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) lets users edit and format images directly in the editor. Selecting an image opens an **image quick toolbar** with commands to:

- Add or edit **alt text**
- Add or remove a **caption**
- Set **alignment**
- Switch the **display mode** (block or inline)
- Set **text wrapping** (none, left, right)
- **Resize** the image
- **Replace** the image
- **Delete** the image

You choose which commands appear, set resize limits, and drive the same operations from code. For inserting images in the first place, see [images and tables](images-and-tables.md).

## Architecture

| Part | Role |
|---|---|
| Image quick toolbar | Popup shown when an image is selected; its items come from `ImageSettings.ImageQuickToolbarItems` |
| `RichTextEditorImageSettings` | Turns the quick toolbar on or off, picks its items, and sets resize bounds |
| Public image methods | `ReplaceImage`, `SetImageAlignment`, `SetImageDisplay`, `SetImageWrap`, `SetImageDimension`, `SetImageCaption`, `RemoveImageCaption`, `DeleteImage`, `GetSelectedImage` |
| `ImageChanged` event | Reports user and programmatic image changes with a snapshot of the image |

> N> Each public image method is gated by the matching quick toolbar item. If you remove an item from the quick toolbar (for example `Delete`), the matching method (`DeleteImage`) does nothing.

## Image Quick Toolbar Workflow

1. The user taps an image in the editor.
2. The quick toolbar appears next to the image.
3. The user picks a command: alt text or caption open a small dialog, alignment, display, and wrap open a menu, resize opens a size dialog, replace opens the image picker, and delete removes the image.
4. The editor applies the change and raises `ImageChanged`.

## Configure Image Settings

Use the `ImageSettings` property of type `RichTextEditorImageSettings`.

| Property | Type | Default | Description |
|---|---|---|---|
| `ShowQuickToolbar` | `bool` | `true` | Shows the quick toolbar when an image is selected. When `false`, no popup appears but the programmatic methods keep working |
| `ImageQuickToolbarItems` | `ImageToolBarItemCollection` | Empty (the full default set is used) | Items shown in the quick toolbar |
| `MinWidth`, `MaxWidth` | `double?` | `null` (uncapped) | Width limits in pixels |
| `MinHeight`, `MaxHeight` | `double?` | `null` (uncapped) | Height limits in pixels |
| `AlwaysPreserveAspectRatio` | `bool` | `false` | Keeps the original aspect ratio when one dimension changes |

### XAML

```xaml
<rte:SfRichTextEditor x:Name="richTextEditor" TValue="HTML" Value="{Binding InitialHtml}">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="Bold" />
        <rte:RichTextToolbarItem Type="Italic" />
        <rte:RichTextToolbarItem Type="Separator" />
        <rte:RichTextToolbarItem Type="Image" />
    </rte:SfRichTextEditor.ToolbarItems>
    <rte:SfRichTextEditor.ImageSettings>
        <rte:RichTextEditorImageSettings ShowQuickToolbar="True"
                                         MinWidth="50"
                                         MaxWidth="800"
                                         AlwaysPreserveAspectRatio="True" />
    </rte:SfRichTextEditor.ImageSettings>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

richTextEditor.ImageSettings = new RichTextEditorImageSettings
{
    ShowQuickToolbar = true,
    MinWidth = 50,
    MaxWidth = 800,
    AlwaysPreserveAspectRatio = true
};
```

## Customize the Quick Toolbar Items

`ImageQuickToolbarItems` takes `ImageToolbarItem` entries whose `Type` is an `ImageQuickToolbarItem`:

| Value | Command |
|---|---|
| `AltText` | Edit the alternative text |
| `Caption` | Add or remove a caption |
| `Alignment` | Left, center, or right alignment |
| `Display` | Block or inline display |
| `Wrap` | Text wrapping (none, left, right) |
| `Resize` | Resize dialog |
| `Replace` | Replace the image source |
| `Delete` | Remove the image |
| `Separator` | Visual separator |

When the collection is empty, the editor shows the default layout: AltText, Caption, Separator, Alignment, Display, Wrap, Separator, Resize, Replace, Delete. When you add items, your list **replaces** the defaults.

```xaml
<rte:SfRichTextEditor.ImageSettings>
    <rte:RichTextEditorImageSettings>
        <rte:RichTextEditorImageSettings.ImageQuickToolbarItems>
            <rte:ImageToolBarItemCollection>
                <rte:ImageToolbarItem Type="AltText" />
                <rte:ImageToolbarItem Type="Caption" />
                <rte:ImageToolbarItem Type="Separator" />
                <rte:ImageToolbarItem Type="Resize" />
                <rte:ImageToolbarItem Type="Delete" />
            </rte:ImageToolBarItemCollection>
        </rte:RichTextEditorImageSettings.ImageQuickToolbarItems>
    </rte:RichTextEditorImageSettings>
</rte:SfRichTextEditor.ImageSettings>
```

```csharp
using Syncfusion.Maui.RichTextEditor;

var settings = new RichTextEditorImageSettings();
settings.ImageQuickToolbarItems.Add(new ImageToolbarItem { Type = ImageQuickToolbarItem.AltText });
settings.ImageQuickToolbarItems.Add(new ImageToolbarItem { Type = ImageQuickToolbarItem.Caption });
settings.ImageQuickToolbarItems.Add(new ImageToolbarItem { Type = ImageQuickToolbarItem.Separator });
settings.ImageQuickToolbarItems.Add(new ImageToolbarItem { Type = ImageQuickToolbarItem.Resize });
settings.ImageQuickToolbarItems.Add(new ImageToolbarItem { Type = ImageQuickToolbarItem.Delete });

richTextEditor.ImageSettings = settings;
```

## Resize Bounds and Aspect Ratio

The bounds apply to both the resize dialog and the drag handles. A value of `null` leaves that axis unconstrained; when set, requested sizes are clamped to the range. With `AlwaysPreserveAspectRatio="True"`, changing width also updates height (and the reverse) using the image's original proportions.

```csharp
richTextEditor.ImageSettings = new RichTextEditorImageSettings
{
    MinWidth = 100,
    MaxWidth = 640,
    MaxHeight = 480,
    AlwaysPreserveAspectRatio = true
};
```

## Programmatic Image API

All methods act on the **currently selected image** and do nothing when no image is selected or when the matching quick toolbar item is not enabled.

| Method | Description |
|---|---|
| `Task ReplaceImage(RichTextEditorImageSource? newSource)` | Replaces the image source, keeping position, size, alignment, and caption |
| `Task ReplaceImage(string dataUri, string? altText = null)` | Replaces the source from a data URI or remote URL; optionally updates alt text |
| `Task SetImageAlignment(RichTextEditorImageAlignment alignment)` | Sets alignment: `Left`, `Center`, `Right`, `None` |
| `Task SetImageDisplay(RichTextEditorImageDisplay display)` | Switches between `Block` and `Inline` |
| `Task SetImageWrap(RichTextEditorImageWrap wrap)` | Sets wrapping: `None`, `Left`, `Right` |
| `Task SetImageDimension(double? width = null, double? height = null)` | Sets width and/or height in pixels |
| `Task SetImageCaption(string caption)` | Adds or replaces the caption |
| `Task RemoveImageCaption()` | Removes the caption |
| `Task DeleteImage()` | Deletes the image |
| `Task<RichTextEditorImageInfo?> GetSelectedImage()` | Returns a snapshot of the selected image, or `null` |

```csharp
// Center the selected image and give it a caption
await richTextEditor.SetImageAlignment(RichTextEditorImageAlignment.Center);
await richTextEditor.SetImageCaption("Figure 1. Quarterly revenue");

// Constrain the size
await richTextEditor.SetImageDimension(width: 480);

// Float the image to the left so text wraps on its right side
await richTextEditor.SetImageWrap(RichTextEditorImageWrap.Left);
```

> N> There is no public method for alt text. Users edit it from the quick toolbar `AltText` command. `ReplaceImage(string dataUri, string? altText)` can set alt text when replacing an image.

## ImageChanged Event

`ImageChanged` fires after a user action or a programmatic call changes an image. The event arguments are `RichTextEditorImageChangedEventArgs`:

| Property | Description |
|---|---|
| `Action` | `string` describing the change: `Resize`, `Replace`, `Alignment` (also used for wrap and display changes), `CaptionChanged`, or `CaptionRemoved` |
| `ImageInfo` | `RichTextEditorImageInfo` snapshot of the image after the change |

```csharp
richTextEditor.ImageChanged += (sender, e) =>
{
    System.Diagnostics.Debug.WriteLine(
        $"{e.Action}: {e.ImageInfo.Width} x {e.ImageInfo.Height}, alt = '{e.ImageInfo.AltText}'");
};
```

## Reading the Selected Image

`GetSelectedImage()` returns a `RichTextEditorImageInfo` with these read-only properties: `Source`, `AltText`, `Title`, `Width`, `Height`, `Display`, `Alignment`, `Wrap`, `HasCaption`, `CaptionText`, `X`, `Y`, and `Indent`. Dimensions are in device-independent pixels, and `null` means the editor reported no value (natural size). The method returns `null` until an image has been selected.

```csharp
RichTextEditorImageInfo? image = await richTextEditor.GetSelectedImage();
if (image != null && string.IsNullOrWhiteSpace(image.AltText))
{
    await DisplayAlertAsync("Accessibility", "Add alt text to this image.", "OK");
}
```

## Accessibility Guidance

- Keep `AltText` in the quick toolbar so authors can describe every image.
- Check `RichTextEditorImageInfo.AltText` in `ImageChanged` or before saving, and prompt authors when it is empty.
- Use captions for context that sighted readers also need; use alt text for what the image shows.
- Do not rely on color alone inside images; describe the information in alt text.
- Keep `MinWidth` large enough that images stay recognizable on small screens.

## Image Customization in the Block Schema

In schema mode (`TValue="Schema"`), an image is an `ImageNode`. Its `ImageAttrs` hold `Src`, `Alt`, `Title`, `Width`, `Height`, `Display`, `Align`, `Wrap`, `Caption`, and `Indent`. A caption is stored as `TextNode` children, readable through `ImageNode.CaptionText`.

```csharp
new ImageNode
{
    Attrs = new ImageAttrs
    {
        Src = "https://example.com/chart.png",
        Alt = "Quarterly revenue chart",
        Width = 480
    }
};
```

See [schema block](schema-block.md).

## Export Considerations

- **Word export** — Images are included in the HTML that is posted to the Word conversion service. Embed images as Base64 (see `RichTextEditorImageFormat.Base64` in [images and tables](images-and-tables.md)) so the service does not need to reach local or blob URLs. See [Word import and export](word-import-export.md).
- **PDF export** — The same applies to PDF: the HTML is posted to your PDF service, so use Base64 or publicly reachable image URLs. See [PDF export](pdf-export.md).
- **Markdown export** — Check the exported `.md` file for image content before publishing it. See [Markdown import and export](markdown-import-export.md).

## Use Cases and Patterns

- **Documentation authoring** — Center screenshots, add captions, and require alt text.
- **Marketing content** — Float images left or right so text wraps around them.
- **Product manuals** — Constrain width with `MaxWidth` so figures fit the page.
- **Blog creation** — Replace stock images without losing their position or caption.
- **Accessibility-focused content** — Enforce alt text through `ImageChanged`.

## Troubleshooting

### The quick toolbar does not appear
Check that `ImageSettings.ShowQuickToolbar` is `true` and that the image is selected (tap it once).

### A public image method does nothing
No image is selected, or the matching item was removed from `ImageQuickToolbarItems`. Add the item back, for example `Delete` for `DeleteImage`.

### My custom items replaced the defaults
This is expected. A non-empty `ImageQuickToolbarItems` replaces the default layout. Add every item you want to show.

### `GetSelectedImage` returns `null`
It returns the cached selection, which is empty until the user (or code) has selected an image.

### Resize ignores my limits
Limits apply to the resize dialog and drag handles. Confirm `MinWidth`, `MaxWidth`, `MinHeight`, and `MaxHeight` are set on the `RichTextEditorImageSettings` instance assigned to `ImageSettings`.

### Images are missing in the exported Word or PDF file
The conversion service cannot read local or blob image URLs. Insert images as Base64.

## Best Practices

- Show only the commands your authors need to keep the quick toolbar short on phones.
- Set `AlwaysPreserveAspectRatio="True"` to avoid distorted images.
- Use `ImageChanged` to validate alt text and image size before saving.
- Keep a single `RichTextEditorImageSettings` instance per editor.
- Prefer Base64 images when the content is exported.

## Next Steps

- Insert images with [images and tables](images-and-tables.md)
- Bind structured content with [schema block](schema-block.md)
- Export documents with [Word import and export](word-import-export.md) and [PDF export](pdf-export.md)
- Handle [events and interactions](events-and-interactions.md)
