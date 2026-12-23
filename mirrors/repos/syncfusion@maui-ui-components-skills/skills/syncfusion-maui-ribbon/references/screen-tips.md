# ScreenTip in the .NET MAUI Ribbon

A ScreenTip is an enhanced tooltip. When the pointer rests on a ribbon item, it shows a popup with a title and a short description. It is an `SfRibbonScreenTip` set on the item's `ScreenTip` property.

N> ScreenTips are supported only on Windows and Mac Catalyst.

## Table of Contents

- [Properties](#properties)
- [Add a ScreenTip to an item](#add-a-screentip-to-a-ribbon-item)
- [Customize the title and text](#customize-the-screentip-title-and-text)

## Properties

- **Title**: The title. Shown in bold by default.
- **Text**: The description. It is also the help text for assistive technologies. If `Text` is empty, `Title` is used.
- **TitleTemplate**: A `DataTemplate` for the title.
- **TextTemplate**: A `DataTemplate` for the text.

## Add a ScreenTip to a ribbon item

Set `ScreenTip` on an item such as `SfRibbonButton` or `SfRibbonToggleButton`.

```xml
<ribbon:SfRibbonButton Text="Paste">
    <ribbon:SfRibbonButton.ScreenTip>
        <ribbon:SfRibbonScreenTip Title="Paste (Ctrl+V)"
                                  Text="Add the content on the clipboard to your document." />
    </ribbon:SfRibbonButton.ScreenTip>
</ribbon:SfRibbonButton>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbonButton pasteButton = new SfRibbonButton
{
    Text = "Paste",
    ScreenTip = new SfRibbonScreenTip
    {
        Title = "Paste (Ctrl+V)",
        Text = "Add the content on the clipboard to your document."
    }
};
```

The tip appears below the item when the pointer rests on it for about one second, and hides when the pointer leaves. An item whose tip has no `Title` and no `Text` shows no tip.

## Customize the ScreenTip title and text

`TitleTemplate` and `TextTemplate` change how the title and text look. The binding context of each template is the matching string, so bind with `{Binding}`. In code, bind to `"."`.

```xml
<ribbon:SfRibbonButton Text="Paste">
    <ribbon:SfRibbonButton.ScreenTip>
        <ribbon:SfRibbonScreenTip Title="Paste (Ctrl+V)"
                                  Text="Add the content on the clipboard to your document.">
            <ribbon:SfRibbonScreenTip.TitleTemplate>
                <DataTemplate>
                    <Label Text="{Binding}" FontAttributes="Bold" TextColor="#2B579A" />
                </DataTemplate>
            </ribbon:SfRibbonScreenTip.TitleTemplate>
            <ribbon:SfRibbonScreenTip.TextTemplate>
                <DataTemplate>
                    <Label Text="{Binding}" FontAttributes="Italic" />
                </DataTemplate>
            </ribbon:SfRibbonScreenTip.TextTemplate>
        </ribbon:SfRibbonScreenTip>
    </ribbon:SfRibbonButton.ScreenTip>
</ribbon:SfRibbonButton>
```

```csharp
SfRibbonScreenTip tip = new SfRibbonScreenTip
{
    Title = "Paste (Ctrl+V)",
    Text = "Add the content on the clipboard to your document.",
    TitleTemplate = new DataTemplate(() =>
    {
        Label label = new Label { FontAttributes = FontAttributes.Bold, TextColor = Color.FromArgb("#2B579A") };
        label.SetBinding(Label.TextProperty, ".");
        return label;
    })
};
```

When `TitleTemplate` or `TextTemplate` is not set, the title is bold and the text is plain.

## Troubleshooting

- **No tip appears on Android or iOS:** ScreenTips are not supported there.
- **No tip appears on desktop:** Both `Title` and `Text` are empty, or the pointer did not rest on the item long enough.
