# Gallery in the .NET MAUI Ribbon

`SfRibbonGallery` shows selectable items in a grid inside a ribbon group. It shows a limited number of rows, with scroll buttons. The expand button opens a popup with all items, grouped by category.

## Table of Contents

- [Add gallery items](#add-gallery-items)
- [Item size and columns](#item-size-and-columns)
- [Scroll and expand](#scroll-and-expand)
- [Group items](#group-items)
- [Selection](#selection)
- [Invoke without selecting](#invoke-an-item-without-selecting-it)
- [Selected item appearance](#selected-item-appearance)
- [Disable an item](#disable-a-gallery-item)
- [Bind to a data source](#bind-to-a-data-source)
- [Hover preview](#preview-an-item-on-pointer-hover)

## Add gallery items

Add `SfRibbonGalleryItem` objects to `Items`. Use `Text` for the label, `Icon` for the image, and `Background` and `TextColor` for appearance.

```xml
<ribbon:SfRibbonGroup Header="Cell Styles">
    <ribbon:SfRibbonGallery ItemHeight="48" ItemWidth="100" MaxColumnCount="2" Text="Styles">
        <ribbon:SfRibbonGalleryItem Text="Normal" Background="White" TextColor="Black" />
        <ribbon:SfRibbonGalleryItem Text="Bad" Background="#ffc7ce" TextColor="#be0006" />
        <ribbon:SfRibbonGalleryItem Text="Good" Background="#c6efce" TextColor="#007b74" />
        <ribbon:SfRibbonGalleryItem Text="Warning Text" TextColor="Red" />
    </ribbon:SfRibbonGallery>
</ribbon:SfRibbonGroup>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbonGallery gallery = new SfRibbonGallery
{
    ItemHeight = 48,
    ItemWidth = 100,
    MaxColumnCount = 2,
    Text = "Styles"
};
gallery.Items.Add(new SfRibbonGalleryItem { Text = "Normal", Background = Colors.White, TextColor = Colors.Black });
gallery.Items.Add(new SfRibbonGalleryItem { Text = "Bad", Background = Color.FromArgb("#ffc7ce"), TextColor = Color.FromArgb("#be0006") });
gallery.Items.Add(new SfRibbonGalleryItem { Text = "Warning Text", TextColor = Colors.Red });
```

`Text` and `Icon` on the gallery are used only in the Simplified layout on desktop. There, the gallery appears as one button with a drop-down arrow, and clicking it opens the popup. In the Normal layout, and on Android and iOS, the gallery shows the inline grid.

## Item size and columns

- **ItemWidth**: Default `88`. Must be greater than zero.
- **ItemHeight**: Default `28`. Must be greater than zero.
- **MaxColumnCount**: Maximum columns in the inline grid. Default `5`, minimum `1`.

```xml
<ribbon:SfRibbonGallery ItemWidth="100" ItemHeight="40" MaxColumnCount="3" />
```

## Scroll and expand

Use the up and down buttons to scroll one row at a time. The expand button opens the popup. `IsExpanded` opens or reports the popup. The popup closes when the user selects an item or taps outside it.

```xml
<ribbon:SfRibbonGallery IsExpanded="True" />
```

## Group items

Set `GroupName` on each `SfRibbonGalleryItem`. Items that share a name are listed under one heading in the popup. Items without a name appear without a heading.

```xml
<ribbon:SfRibbonGallery ItemHeight="40" ItemWidth="100">
    <ribbon:SfRibbonGalleryItem Text="Normal" GroupName="Text" />
    <ribbon:SfRibbonGalleryItem Text="Quote" GroupName="Text" />
    <ribbon:SfRibbonGalleryItem Text="Heading 1" GroupName="Headings" />
    <ribbon:SfRibbonGalleryItem Text="Heading 2" GroupName="Headings" />
</ribbon:SfRibbonGallery>
```

When `ItemsSource` is set, all items appear in one group.

## Selection

The gallery supports single selection. Users select by tapping. In code, use:

- **SelectedItem**: An `SfRibbonGalleryItem`, or a data item from `ItemsSource`. `null` clears the selection.
- **IsSelected** on `SfRibbonGalleryItem`: Stays in sync with the gallery's `SelectedItem`.

```csharp
SfRibbonGalleryItem heading = new SfRibbonGalleryItem { Text = "Heading 1" };
gallery.Items.Add(new SfRibbonGalleryItem { Text = "Normal" });
gallery.Items.Add(heading);
gallery.SelectedItem = heading;
```

### Selection changed event

`SelectionChanged` provides `OldItem` and `NewItem` on `SfRibbonGallerySelectionChangedEventArgs`. It does not fire when the same item is assigned again.

```csharp
gallery.SelectionChanged += OnSelectionChanged;

private void OnSelectionChanged(object? sender, SfRibbonGallerySelectionChangedEventArgs e)
{
    var oldItem = e.OldItem;
    var newItem = e.NewItem;
}
```

### Invoke an item without selecting it

By default, selecting an item makes it `SelectedItem`. Set `SelectsOnInvoked` to `false` for command-like items such as **Clear Formatting**.

```xml
<ribbon:SfRibbonGalleryItem Text="Clear Formatting" SelectsOnInvoked="False" />
```

## Selected item appearance

`SelectedItemBackground` and `SelectedItemTextColor` customize the selected item. When unset, the theme supplies the colors.

```xml
<ribbon:SfRibbonGallery SelectedItemBackground="#0078D4" SelectedItemTextColor="White" />
```

## Disable a gallery item

Set `IsEnabled` to `false` to stop users from selecting the item.

```xml
<ribbon:SfRibbonGalleryItem Text="Heading 3" IsEnabled="False" />
```

## Bind to a data source

`ItemsSource` fills the gallery from a collection. When it is set, `Items` is ignored. Each data item shows its text by default. Use `ItemTemplate` to customize it.

```xml
<ribbon:SfRibbonGallery ItemsSource="{Binding Styles}" SelectedItem="{Binding SelectedStyle}">
    <ribbon:SfRibbonGallery.ItemTemplate>
        <DataTemplate>
            <Label Text="{Binding Name}" HorizontalOptions="Center" VerticalOptions="Center" />
        </DataTemplate>
    </ribbon:SfRibbonGallery.ItemTemplate>
</ribbon:SfRibbonGallery>
```

## Preview an item on pointer hover

`ItemPointerEnter` fires when the pointer enters an item, and `ItemPointerExit` fires when it leaves. Use them to preview an item without changing the selection. Both give `Item` on `SfRibbonGalleryItemPointerEventArgs`.

```csharp
gallery.ItemPointerEnter += OnItemPointerEnter;
gallery.ItemPointerExit += OnItemPointerExit;

private void OnItemPointerEnter(object? sender, SfRibbonGalleryItemPointerEventArgs e)
{
    var item = e.Item;
}

private void OnItemPointerExit(object? sender, SfRibbonGalleryItemPointerEventArgs e)
{
    var item = e.Item;
}
```

N> Hover events are supported only on Windows and Mac Catalyst. They do not fire for disabled items. `ItemPointerExit` also fires when the popup closes.

## Troubleshooting

- **Items do not appear:** `ItemsSource` is set, which replaces `Items`. Bind the data, or remove `ItemsSource`.
- **Selection does not change:** The item is disabled, or `SelectsOnInvoked` is `false`.
- **Text on the gallery is not shown:** `Text` and `Icon` on the gallery show only in the Simplified layout on desktop.
