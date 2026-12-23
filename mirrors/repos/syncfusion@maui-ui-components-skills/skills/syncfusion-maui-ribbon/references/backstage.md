# Backstage in the .NET MAUI Ribbon

The backstage is a full-size view that replaces the ribbon content. It hosts application tasks such as open, save, print, and settings. It is an `SfRibbonBackstage` assigned to the `Backstage` property of `SfRibbon`.

## Table of Contents

- [Add a backstage](#add-a-backstage)
- [Backstage items](#backstage-items)
- [Open and close](#open-and-close-the-backstage)
- [Selection](#selection)
- [Back button](#back-button)

## Add a backstage

When `Backstage` is set, a menu button appears in the tab strip. `BackstageMenuButtonContent` sets its text.

`SfRibbonBackstage` has two collections:

- **Items**: The navigation pane. Accepts tab items, button items, and separators.
- **FooterItems**: The bottom of the pane. Accepts button items and separators. It does not accept tab items.

```xml
<ribbon:SfRibbon BackstageMenuButtonContent="File">
    <ribbon:SfRibbon.Tabs>
        <ribbon:SfRibbonTab Header="Home" />
    </ribbon:SfRibbon.Tabs>
    <ribbon:SfRibbon.Backstage>
        <ribbon:SfRibbonBackstage>
            <ribbon:SfRibbonBackstage.Items>
                <ribbon:SfRibbonBackstageTabItem Text="Info">
                    <ribbon:SfRibbonBackstageTabItem.Content>
                        <Label Text="Document properties are shown here." Padding="24" />
                    </ribbon:SfRibbonBackstageTabItem.Content>
                </ribbon:SfRibbonBackstageTabItem>
                <ribbon:SfRibbonBackstageSeparator />
                <ribbon:SfRibbonBackstageButtonItem Text="Save" />
            </ribbon:SfRibbonBackstage.Items>
            <ribbon:SfRibbonBackstage.FooterItems>
                <ribbon:SfRibbonBackstageButtonItem Text="Options" />
            </ribbon:SfRibbonBackstage.FooterItems>
        </ribbon:SfRibbonBackstage>
    </ribbon:SfRibbon.Backstage>
</ribbon:SfRibbon>
```

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbon ribbon = new SfRibbon { BackstageMenuButtonContent = "File" };
SfRibbonBackstage backstage = new SfRibbonBackstage();

backstage.Items.Add(new SfRibbonBackstageTabItem
{
    Text = "Info",
    Content = new Label { Text = "Document properties are shown here.", Padding = 24 }
});
backstage.Items.Add(new SfRibbonBackstageSeparator());
backstage.Items.Add(new SfRibbonBackstageButtonItem { Text = "Save" });
backstage.FooterItems.Add(new SfRibbonBackstageButtonItem { Text = "Options" });

ribbon.Backstage = backstage;
```

## Backstage items

**Tab item** (`SfRibbonBackstageTabItem`): A selectable entry. Its `Content` view appears when selected. Properties: **Text**, **Icon**, **Content**, **IsEnabled** (default `true`).

**Button item** (`SfRibbonBackstageButtonItem`): Runs an action instead of showing content. Properties:

- **Text** and **Icon**.
- **Command** and **CommandParameter**.
- **CloseOnClick**: Default `true`. Set `false` to keep the backstage open.
- **IsEnabled**: A disabled item does not run `Command` or raise `Click`.

`Click` is raised after `Command` runs.

```xml
<ribbon:SfRibbonBackstageButtonItem Text="Save a Copy" CloseOnClick="False" Click="OnSaveCopyClick" />
```

```csharp
SfRibbonBackstageButtonItem saveCopyButton = new SfRibbonBackstageButtonItem
{
    Text = "Save a Copy",
    CloseOnClick = false
};
saveCopyButton.Click += OnSaveCopyClick;
```

**Separator** (`SfRibbonBackstageSeparator`): A divider. Valid in both collections.

## Open and close the backstage

`IsBackstageOpen` opens (`true`) or closes (`false`) the backstage. It works only when `Backstage` is set. When it opens, the first enabled tab item is selected.

```xml
<ribbon:SfRibbon IsBackstageOpen="{Binding IsFileMenuOpen}">
    <ribbon:SfRibbon.Backstage>
        <ribbon:SfRibbonBackstage />
    </ribbon:SfRibbon.Backstage>
</ribbon:SfRibbon>
```

```csharp
ribbon.IsBackstageOpen = true;
```

The backstage closes when:

- The back button is clicked, unless `BackButtonClick` is handled.
- A button item with `CloseOnClick` set to `true` is clicked.
- `IsBackstageOpen` is set to `false`.
- `Backstage` is set to `null`.
- Escape is pressed on a keyboard device.

To hide the menu button and open the backstage only from code, set `ShowBackstageMenuButton` to `false`.

```xml
<ribbon:SfRibbon ShowBackstageMenuButton="False" />
```

## Selection

`SelectedItem` gets or sets the selected tab item. Only an enabled tab item in `Items` can be selected. `SelectItem` returns `true` if the selection changed and `false` otherwise.

`SelectionChanged` provides `OldItem` and `NewItem` on `SfRibbonBackstageSelectionChangedEventArgs`.

```csharp
backstage.SelectionChanged += OnBackstageSelectionChanged;
bool isSelected = backstage.SelectItem(settingsTab);

private void OnBackstageSelectionChanged(object? sender, SfRibbonBackstageSelectionChangedEventArgs e)
{
    SfRibbonBackstageTabItem? newTab = e.NewItem as SfRibbonBackstageTabItem;
}
```

## Back button

The back button sits above the navigation pane and closes the backstage.

- **ShowBackButton**: Default `true`.
- **BackButtonCommand** and **BackButtonCommandParameter**: If the command cannot run, the backstage stays open.
- **BackButtonClick**: Raised after the command. Set `e.Handled = true` to keep the backstage open, for example when there are unsaved changes.

```csharp
backstage.BackButtonClick += OnBackButtonClick;

private void OnBackButtonClick(object? sender, SfRibbonBackstageBackButtonEventArgs e)
{
    if (hasUnsavedChanges)
    {
        e.Handled = true;
    }
}
```

## Troubleshooting

- **No menu button:** `Backstage` is not set, or `ShowBackstageMenuButton` is `false`.
- **`IsBackstageOpen` has no effect:** `Backstage` is not set.
- **A tab item in `FooterItems` is ignored:** Footer items accept only button items and separators. Move the tab item to `Items`.
