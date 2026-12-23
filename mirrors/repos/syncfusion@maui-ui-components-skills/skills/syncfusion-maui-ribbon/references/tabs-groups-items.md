# Tabs, Groups, and Items in the .NET MAUI Ribbon

The ribbon holds tabs, each tab holds groups, and each group holds items. This reference covers each element and the size modes.

## Table of Contents

- [Element overview](#element-overview)
- [Tabs](#tabs)
- [Groups](#groups)
- [Common item properties](#common-item-properties)
- [Item size modes](#item-size-modes)
- [Buttons](#buttons)
- [Split and drop-down buttons](#split-and-drop-down-buttons)
- [Combo box](#combo-box)
- [Item host and items host](#item-host-and-items-host)
- [Desktop and mobile behavior](#desktop-and-mobile-behavior)

## Element overview

| Element | Purpose | Platforms |
|---------|---------|-----------|
| `SfRibbonTab` | Holds the groups shown when selected. | All |
| `SfRibbonGroup` | Holds related items under a header. | All |
| `SfRibbonButton` | Runs an action when clicked. | All |
| `SfRibbonToggleButton` | Switches between checked and unchecked. | All |
| `SfRibbonSplitButton` | A primary action plus a drop-down menu. | All |
| `SfRibbonDropDownButton` | Opens a flyout of menu items or custom content. | All |
| `SfRibbonMenuItem` | An entry in a split or drop-down flyout. | All |
| `SfRibbonComboBox` | Picks a value from a list, or accepts typed text. | All |
| `SfRibbonItemHost` | Places any .NET MAUI control in a group. | All |
| `SfRibbonItemsHost` | Arranges several items in rows. | All |

## Tabs

Add `SfRibbonTab` objects to `SfRibbon.Tabs`.

- **Header** (`object`): The tab text. Default `null`.
- **IsEnabled**: Whether the user can select the tab. Default `true`.
- **Items**: The groups of the tab. In XAML, put groups directly inside the tag.

```xml
<ribbon:SfRibbonTab Header="Review" IsEnabled="False" />
```

A disabled tab cannot be selected with the pointer or keyboard, but code can select it through `SelectedTab` or `SelectedIndex`. A group cannot be added to two tabs. To show colored tabs only in a matching context, such as a picture tab, use contextual tab groups (see the `SfRibbonContextualTabGroup` table in the API reference).

## Groups

An `SfRibbonGroup` collects related commands under a header.

- **Header** (`object`): The text under the items. Default `null`.
- **Items**: Accepts only `SfRibbonItemBase` classes. Wrap other controls in `SfRibbonItemHost`.
- **ShowLauncherButton**: Default `true`. The launcher button raises `LauncherButtonClick`, which you can use to open a dialog. Set `LauncherButtonCommand` to run a command instead.
- **Priority** (`int?`): Controls the order in which groups collapse when space runs out. Default `null`, which means no priority. Groups without a priority collapse first.
- **OverflowItemDisplayMode**: `TabLevel` (default) or `GroupLevel`. See the Overflow menu section of the Layouts reference.

```xml
<ribbon:SfRibbonGroup Header="Font"
                      Priority="1"
                      LauncherButtonClick="OnFontLauncherClick">
    <ribbon:SfRibbonToggleButton Text="Bold" />
    <ribbon:SfRibbonToggleButton Text="Italic" />
</ribbon:SfRibbonGroup>
```

```csharp
SfRibbonGroup fontGroup = new SfRibbonGroup { Header = "Font", Priority = 1 };
fontGroup.LauncherButtonClick += OnFontLauncherClick;
fontGroup.Items.Add(new SfRibbonToggleButton { Text = "Bold" });

private void OnFontLauncherClick(object? sender, SfRibbonLauncherClickedEventArgs e)
{
    // Open the font dialog.
}
```

## Common item properties

Every item derives from `SfRibbonItemBase`:

- **Text** and **Icon**: The label and image.
- **IsEnabled**: Default `true`. A disabled item cannot be invoked by pointer, keyboard, or key tip.
- **Command** and **CommandParameter**: Run only when `CanExecute` returns `true`.
- **DisplayOptions**: Where the item appears in the Simplified layout. Windows and Mac Catalyst only.
- **ScreenTip**: Tooltip popup. Windows and Mac Catalyst only. See the ScreenTip reference.

## Item size modes

Buttons, split buttons, drop-down buttons, and galleries derive from `SfRibbonResizableItem`, so the ribbon can resize them.

- **AllowedSizeModes**: Default `Small | Medium | Large`. Must contain at least one mode.
- **ActiveSizeMode**: Read-only. The mode the ribbon chose.

The modes are:

- `Small`: Icon only.
- `Medium`: Icon beside the text. On Android and iOS, text only. Use `Small` for icon only.
- `Large`: Icon above the text. On Android and iOS, Icon beside the text.

```xml
<ribbon:SfRibbonButton Text="Paste" Icon="paste.png" AllowedSizeModes="Large" />
```

The Simplified layout does not use `Large`.

## Buttons

`SfRibbonButton` runs an action once. It raises `Click`, then runs `Command`. Neither happens when disabled.

```xml
<ribbon:SfRibbonButton Text="Paste" Icon="paste.png" Click="OnPasteClick" />
<ribbon:SfRibbonButton Text="Cut" Icon="cut.png"
                       Command="{Binding CutCommand}" CommandParameter="Selection" />
```

`SfRibbonToggleButton` keeps a checked state.

- **IsChecked**: Two-way bindable. Default `false`.
- **Checked** and **Unchecked**: Raised whenever `IsChecked` changes, by a click or by code.

```xml
<ribbon:SfRibbonToggleButton Text="Bold"
                             IsChecked="{Binding IsBold}"
                             Checked="OnBoldChanged"
                             Unchecked="OnBoldChanged" />
```

## Split and drop-down buttons

`SfRibbonSplitButton` has a primary action, raised through `Click` or `Command`, and a flyout of `MenuItems` or `Content`.

```xml
<ribbon:SfRibbonSplitButton Text="Paste" Icon="paste.png" Click="OnPasteClick">
    <ribbon:SfRibbonSplitButton.MenuItems>
        <ribbon:SfRibbonMenuItem Text="Keep Source Formatting"
                                 Command="{Binding PasteCommand}" CommandParameter="KeepSource" />
        <ribbon:SfRibbonMenuItem Text="Paste Special"
                                 Command="{Binding PasteCommand}" CommandParameter="Special" />
    </ribbon:SfRibbonSplitButton.MenuItems>
</ribbon:SfRibbonSplitButton>
```

`SfRibbonDropDownButton` has no primary action. It opens a flyout that shows either:

- **MenuItems**: `SfRibbonMenuItem` objects, or
- **Content**: A custom `View` that replaces `MenuItems`, such as a color palette.

Use `IsFlyoutOpen` to open or close it in code.

```xml
<ribbon:SfRibbonDropDownButton Text="Find" Icon="find.png">
    <ribbon:SfRibbonDropDownButton.MenuItems>
        <ribbon:SfRibbonMenuItem Text="Find" />
        <ribbon:SfRibbonMenuItem Text="Advanced Find" />
    </ribbon:SfRibbonDropDownButton.MenuItems>
</ribbon:SfRibbonDropDownButton>
```

`SfRibbonMenuItem` is not a ribbon item, so you cannot add it to a group. It has **Text**, **Icon**, **IsEnabled**, **Command**, and **CommandParameter**. It has no `Click` event, so use `Command`. Nest `SfRibbonMenuItem` objects in `Items` to build a sub-menu. Add a `null`, duplicate, or already-parented menu item and you get an error.

## Combo box

`SfRibbonComboBox` picks a value from a list, such as a font name.

- **ItemsSource**: The values.
- **SelectedIndex**: Zero-based. `-1` means none. Two-way bindable. Default `-1`.
- **Text**: The shown or typed text.
- **IsEditable**: Whether users can type. Default `false`.
- **Header** and **Width**: Width `-1` sizes to content.

```xml
<ribbon:SfRibbonComboBox Header="Font" Width="160" IsEditable="True"
                         SelectedIndex="0" ItemsSource="{Binding FontFamilies}" />
```

It has no `AllowedSizeModes`, so use `Width` to size it.

## Item host and items host

`SfRibbonItemHost` places any .NET MAUI view in a group. Set `Content` to a view, or to data shown with `ItemTemplate`.

```xml
<ribbon:SfRibbonItemHost>
    <Slider Minimum="10" Maximum="400" Value="100" WidthRequest="140" />
</ribbon:SfRibbonItemHost>
```

`SfRibbonItemsHost` arranges several items in rows that share one group column. It is how you build stacked rows like a font name above a style row.

- **Children**: Ribbon items, nested `SfRibbonItemsHost` objects, or regular views.
- **MaxRowCount**: 1 to 3. Default `3`. Applies to the Normal layout.
- **ItemsArrangement**: `Start` (default) or `Fill`.

Nest hosts to build rows. Each inner host is one row.

```xml
<ribbon:SfRibbonGroup Header="Font">
    <ribbon:SfRibbonItemsHost MaxRowCount="2">
        <ribbon:SfRibbonItemsHost MaxRowCount="1">
            <ribbon:SfRibbonComboBox Width="150" SelectedIndex="0" ItemsSource="{Binding FontFamilies}" />
            <ribbon:SfRibbonComboBox Width="70" SelectedIndex="0" ItemsSource="{Binding FontSizes}" />
        </ribbon:SfRibbonItemsHost>
        <ribbon:SfRibbonItemsHost MaxRowCount="1">
            <ribbon:SfRibbonToggleButton Text="Bold" Icon="bold.png" />
            <ribbon:SfRibbonToggleButton Text="Italic" Icon="italic.png" />
        </ribbon:SfRibbonItemsHost>
    </ribbon:SfRibbonItemsHost>
</ribbon:SfRibbonGroup>
```

Items inside an items host use the `Medium` size mode, not `Large`.

## Desktop and mobile behavior

| Feature | Windows and Mac Catalyst | Android and iOS |
|---------|--------------------------|-----------------|
| Presentation | Strip below the tabs. | Rows in a ribbon sheet. |
| `ScreenTip` | Supported. | Not supported. |
| `DisplayOptions`, group `Priority`, `OverflowItemDisplayMode` | Supported. | Not supported. |
| Split and drop-down flyouts | Popup. | Full-width rows. Drop-down `Content` fills a drill-in page. |
| `Medium` size mode | Icon beside text. | Text only. |

## Troubleshooting

- **A control in a group throws an error:** Only `SfRibbonItemBase` classes go in `Items`. Wrap other controls in `SfRibbonItemHost`.
- **An item cannot be added to a second group:** An item can belong to one parent only. Create a new instance.
- **A combo box is empty:** Bind `ItemsSource` to a non-empty collection and set a valid `SelectedIndex`.
