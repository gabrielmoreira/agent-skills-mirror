# Customization of the .NET MAUI Ribbon

This reference covers the appearance properties the Ribbon documents: contextual tab colors, gallery item colors, selected gallery item colors, and screen tip templates. It also explains the theme and platform rules.

N> The docs do not list the resource keys that override the Ribbon's theme colors. This reference does not invent them. Set colors through the properties below.

## Table of Contents

- [Theme behavior](#theme-behavior)
- [Contextual tab group colors](#contextual-tab-group-colors)
- [Gallery item colors](#gallery-item-colors)
- [Selected gallery item colors](#selected-gallery-item-colors)
- [Screen tip templates](#screen-tip-templates)
- [Platform notes](#platform-notes)

## Theme behavior

The Ribbon follows light, dark, and high-contrast themes. Any color property left as `null` takes its value from the theme. Set a color property only when the design needs a fixed color, and check the result in each theme the app supports.

## Contextual tab group colors

`Background` sets the background of the tab headers in a contextual tab group. `TextColor` sets the text color of those headers. Both default to `null`, which uses the theme.

```xml
<ribbon:SfRibbonContextualTabGroup Header="Table Tools"
                                   Background="#70AD47"
                                   TextColor="White" />
```

```csharp
SfRibbonContextualTabGroup tableGroup = new SfRibbonContextualTabGroup
{
    Header = "Table Tools",
    Background = Color.FromArgb("#70AD47"),
    TextColor = Colors.White
};
```

## Gallery item colors

Each `SfRibbonGalleryItem` can set its own colors when it is not selected:

- `Background`: The background color. `null` uses the theme.
- `TextColor`: The text color. `null` uses the theme.

```xml
<ribbon:SfRibbonGalleryItem Text="Bad" Background="#ffc7ce" TextColor="#be0006" />
```

## Selected gallery item colors

Set the colors of the selected item on the gallery with `SelectedItemBackground` and `SelectedItemTextColor`. When they are `null`, the colors come from the theme.

```xml
<ribbon:SfRibbonGallery SelectedItemBackground="#0078D4"
                        SelectedItemTextColor="White" />
```

```csharp
SfRibbonGallery gallery = new SfRibbonGallery
{
    SelectedItemBackground = Color.FromArgb("#0078D4"),
    SelectedItemTextColor = Colors.White
};
```

## Screen tip templates

`TitleTemplate` and `TextTemplate` on `SfRibbonScreenTip` replace the default look of the title and text. With no template, the title is bold and the text is plain. The binding context of each template is the matching string. Use `{Binding}` in XAML, or `"."` in code.

```xml
<ribbon:SfRibbonScreenTip Title="Paste (Ctrl+V)" Text="Add the clipboard content.">
    <ribbon:SfRibbonScreenTip.TitleTemplate>
        <DataTemplate>
            <Label Text="{Binding}" FontAttributes="Bold" TextColor="#2B579A" />
        </DataTemplate>
    </ribbon:SfRibbonScreenTip.TitleTemplate>
</ribbon:SfRibbonScreenTip>
```

## Platform notes

- Contextual group colors, gallery colors, and the selected gallery item colors apply on every platform that shows the control.
- Screen tips are shown only on Windows and Mac Catalyst, so their templates have no effect on Android and iOS.
