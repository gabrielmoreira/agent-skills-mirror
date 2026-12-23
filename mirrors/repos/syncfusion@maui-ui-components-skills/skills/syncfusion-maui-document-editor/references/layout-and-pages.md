# Layout, Zoom, and Pages in the .NET MAUI Document Editor

This reference covers how the document is displayed: the layout type, zoom, page count and navigation, page gaps, the ruler, bookmark markers, the navigation pane, page setup, page and section breaks, and screen reader support.

## Table of Contents

- [Change the layout type](#change-the-layout-type)
- [Zoom the document](#zoom-the-document)
- [Page count](#page-count)
- [Current page](#current-page)
- [Scroll to a page](#scroll-to-a-page)
- [Page gap](#page-gap)
- [Scroll position](#scroll-position)
- [Show the ruler](#show-the-ruler)
- [Show bookmarks](#show-bookmarks)
- [Show the navigation pane](#show-the-navigation-pane)
- [Default section format](#default-section-format)
- [Insert page and section breaks](#insert-page-and-section-breaks)
- [Screen reader](#screen-reader)
- [Troubleshooting](#troubleshooting)

## Change the layout type

The `LayoutType` property sets how the document is displayed. The default is `Pages`.

- `LayoutType.Pages`: shows separate pages, the way the document prints (Print Layout).
- `LayoutType.Continuous`: shows the document as one continuous page without page breaks (Web Layout).

### Print layout

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         LayoutType="Pages" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.LayoutType = LayoutType.Pages;
this.Content = documentEditor;
```

### Web layout

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         LayoutType="Continuous" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.LayoutType = LayoutType.Continuous;
this.Content = documentEditor;
```

### Switch the layout at runtime

Users can switch between Print Layout and Web Layout from the **View** tab of the ribbon. On Windows and Mac Catalyst, they can also use the layout buttons in the status bar. Your code does not need to add these controls.

## Zoom the document

The `ZoomFactor` property sets the zoom. It is a factor, so `1` means 100 percent.

- The value is clamped between `0.1` and `5` (10 to 500 percent).
- The default value is `1`.
- The property also updates when the user zooms the document.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ZoomFactor="1.5" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor
{
    ZoomFactor = 1.5
};

this.Content = documentEditor;
```

### Fit the page

Call the `FitPage` method with a `PageFitType` value to fit the page into the viewport:

- `PageFitType.FitOnePage`: fits the whole page.
- `PageFitType.FitPageWidth`: fits the page width.
- `PageFitType.None`: removes the fit.

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.FitPage(PageFitType.FitPageWidth);
```

The `ZoomChanged` event reports zoom changes. See `events.md`.

## Page count

The `PageCount` property is read-only. It returns the number of pages in the document. The default value is `0`. The `PageChanged` event fires when the page count changes.

XAML:

```xml
<Grid RowDefinitions="Auto, *">
    <Label Text="{Binding PageCount, Source={x:Reference documentEditor}, StringFormat='Pages: {0}'}" />
    <editor:SfDocumentEditor x:Name="documentEditor" Grid.Row="1" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
Grid grid = new Grid
{
    RowDefinitions = new RowDefinitionCollection
    {
        new RowDefinition { Height = GridLength.Auto },
        new RowDefinition { Height = GridLength.Star }
    }
};

Label pageCountLabel = new Label();
pageCountLabel.SetBinding(Label.TextProperty, new Binding(
    nameof(documentEditor.PageCount),
    source: documentEditor,
    stringFormat: "Pages: {0}"));

Grid.SetRow(documentEditor, 1);
grid.Children.Add(pageCountLabel);
grid.Children.Add(documentEditor);

Content = grid;
```

## Current page

The `CurrentPage` property is read-only. It returns the number of the page in view. The `PageChanged` event fires when the current page changes.

XAML:

```xml
<Grid RowDefinitions="Auto, *">
    <Label Text="{Binding CurrentPage, Source={x:Reference documentEditor}, StringFormat='Page: {0}'}" />
    <editor:SfDocumentEditor x:Name="documentEditor" Grid.Row="1" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();

Grid grid = new Grid
{
    RowDefinitions = new RowDefinitionCollection
    {
        new RowDefinition { Height = GridLength.Auto },
        new RowDefinition { Height = GridLength.Star }
    }
};

Label currentPageLabel = new Label();
currentPageLabel.SetBinding(Label.TextProperty, new Binding(
    nameof(documentEditor.CurrentPage),
    source: documentEditor,
    stringFormat: "Page: {0}"));

Grid.SetRow(documentEditor, 1);
grid.Children.Add(currentPageLabel);
grid.Children.Add(documentEditor);

Content = grid;
```

## Scroll to a page

Call `ScrollToPageAsync` with a one-based page number. The method returns `false` when the page number is out of range.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Go to Last Page" Grid.Row="1" Clicked="OnScrollToPageClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnScrollToPageClicked(object? sender, EventArgs e)
{
    bool scrolled = await documentEditor.ScrollToPageAsync(documentEditor.PageCount);
}
```

## Page gap

The `PageGap` property sets the space between pages. The default value is `20`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         PageGap="10" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.PageGap = 10;
this.Content = documentEditor;
```

## Scroll position

Call `SetScrollPositionAsync` with a `DocumentScrollPosition` to scroll to a specific offset. `ScrollTop` sets the vertical offset and `ScrollLeft` sets the horizontal offset.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Scroll" Grid.Row="1" Clicked="OnScrollClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnScrollClicked(object? sender, EventArgs e)
{
    await documentEditor.SetScrollPositionAsync(new DocumentScrollPosition { ScrollTop = 500, ScrollLeft = 0 });
}
```

## Show the ruler

Set `ShowRuler` to `true` to show the ruler. The default value is `false`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ShowRuler="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.ShowRuler = true;
this.Content = documentEditor;
```

## Show bookmarks

Set `ShowBookmarks` to `true` to show the bookmark markers. The default value is `false`. The bookmarks themselves are described in `selection-and-bookmarks.md`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ShowBookmarks="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.ShowBookmarks = true;
this.Content = documentEditor;
```

## Show the navigation pane

Set `ShowNavigationPane` to `true` to show the navigation pane. The default value is `false`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         ShowNavigationPane="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.ShowNavigationPane = true;
this.Content = documentEditor;
```

## Default section format

The `DefaultSectionFormat` property sets the page size, margins, and header and footer distances for new content. Members of `SectionFormat` that are `null` keep the editor default.

Assign a new `SectionFormat` object to apply a change. Changing members of an existing object does not reach the editor.

```csharp
using Syncfusion.Maui.DocumentEditor;

documentEditor.DefaultSectionFormat = new SectionFormat
{
    TopMargin = 72,
    BottomMargin = 72
};
```

## Insert page and section breaks

Call `InsertPageBreakAsync` to insert a page break.

Call `InsertSectionBreakAsync` with a `SectionBreakType` to insert a section break. The values are:

- `SectionBreakType.NextPage` (the default)
- `SectionBreakType.Continuous`
- `SectionBreakType.EvenPage`
- `SectionBreakType.OddPage`

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.InsertPageBreakAsync();
await documentEditor.InsertSectionBreakAsync(SectionBreakType.Continuous);
```

## Screen reader

Set `EnableScreenReader` to `true` to give screen readers accessibility information about the document. The default value is `false`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         EnableScreenReader="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.EnableScreenReader = true;
this.Content = documentEditor;
```

## Troubleshooting

**Problem: `PageCount` reads `0`.**
Cause: the default value is `0`. The value stays `0` until a document is loaded.
Fix: read `PageCount` after `EditorReady` or inside a `PageChanged` handler.

**Problem: `ScrollToPageAsync` returns `false`.**
Cause: the page number is outside the range `1` to `PageCount`. Page numbers are one-based.
Fix: check the value against `PageCount` before calling the method.

**Problem: the zoom value looks wrong in `ZoomChanged`.**
Cause: `ZoomFactor` is a factor (`1` is 100 percent), but `ZoomChangedEventArgs.NewZoomFactor` reports a percent.
Fix: use the property for a factor and the event argument for a percent. Do not mix them.

**Problem: setting `ZoomFactor` above `5` or below `0.1` has no effect beyond the limit.**
Cause: the value is clamped to the range 0.1 to 5.
Fix: keep values inside that range.

**Problem: changing a margin in `DefaultSectionFormat` does nothing.**
Cause: the editor reads the object when you assign it. Changing a member of the existing object is not sent to the editor.
Fix: assign a new `SectionFormat` object with the values you need.

**Problem: the document still shows pages instead of one continuous page.**
Cause: `LayoutType` is `Pages`, which is the default.
Fix: set `LayoutType` to `LayoutType.Continuous`.
