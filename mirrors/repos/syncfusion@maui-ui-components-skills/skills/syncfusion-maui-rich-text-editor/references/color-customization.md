# Color Customization

## Table of Contents
- [Overview](#overview)
- [Supported Customization Targets](#supported-customization-targets)
- [Configure Colors](#configure-colors)
- [Theme Integration](#theme-integration)
- [Styling Examples](#styling-examples)
- [Related Color Properties](#related-color-properties)
- [Accessibility Recommendations](#accessibility-recommendations)
- [Use Cases and Patterns](#use-cases-and-patterns)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)
- [Next Steps](#next-steps)

## Overview

The .NET MAUI Rich Text Editor (`SfRichTextEditor`) exposes bindable color properties for editor-specific visual elements that are not covered by text color or highlight color. You can match them to your brand, theme, or dark mode with one property each.

The defaults keep the built-in editor appearance, so you only set the properties you want to change.

## Supported Customization Targets

| Property | Type | Default | Target |
|---|---|---|---|
| `BlockQuoteBorderColor` | `Color` | `#6B7280` | Left border of [blockquote](blockquote.md) blocks |
| `HorizontalLineColor` | `Color` | `#CFD8DC` | [Horizontal line](horizontal-line.md) dividers |
| `InlineCodeTextColor` | `Color` | `#FF0000` (red) | Text color of [inline code](inline-code.md) |
| `TaskListFillColor` | `Color` | `#5A4EF5` | Checkbox fill of [task lists](task-list.md) |

Changing a property updates the editor at runtime.

## Configure Colors

### XAML

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      BlockQuoteBorderColor="#0F766E"
                      HorizontalLineColor="#94A3B8"
                      InlineCodeTextColor="#B91C1C"
                      TaskListFillColor="#0F766E">
    <rte:SfRichTextEditor.ToolbarItems>
        <rte:RichTextToolbarItem Type="BlockQuote" />
        <rte:RichTextToolbarItem Type="HorizontalLine" />
        <rte:RichTextToolbarItem Type="InlineCode" />
        <rte:RichTextToolbarItem Type="TaskList" />
    </rte:SfRichTextEditor.ToolbarItems>
</rte:SfRichTextEditor>
```

### C#

```csharp
using Syncfusion.Maui.RichTextEditor;

SfRichTextEditor richTextEditor = new SfRichTextEditor
{
    BlockQuoteBorderColor = Color.FromArgb("#0F766E"),
    HorizontalLineColor = Color.FromArgb("#94A3B8"),
    InlineCodeTextColor = Color.FromArgb("#B91C1C"),
    TaskListFillColor = Color.FromArgb("#0F766E")
};
```

## Theme Integration

Because these are normal bindable properties, use `AppThemeBinding` to switch colors with the system theme.

```xaml
<rte:SfRichTextEditor TValue="HTML"
                      BlockQuoteBorderColor="{AppThemeBinding Light=#6B7280, Dark=#9CA3AF}"
                      HorizontalLineColor="{AppThemeBinding Light=#CFD8DC, Dark=#475569}"
                      InlineCodeTextColor="{AppThemeBinding Light=#B91C1C, Dark=#FCA5A5}"
                      TaskListFillColor="{AppThemeBinding Light=#5A4EF5, Dark=#A5B4FC}" />
```

You can also bind to colors in your app's resource dictionary:

```xaml
<rte:SfRichTextEditor BlockQuoteBorderColor="{StaticResource BrandAccent}"
                      TaskListFillColor="{StaticResource BrandAccent}" />
```

## Styling Examples

### Brand colors

```csharp
Color brand = Color.FromArgb("#0F766E");
richTextEditor.BlockQuoteBorderColor = brand;
richTextEditor.TaskListFillColor = brand;
```

### Subtle dividers

```csharp
richTextEditor.HorizontalLineColor = Color.FromArgb("#E2E8F0");
```

### High-contrast inline code

```csharp
richTextEditor.InlineCodeTextColor = Color.FromArgb("#7F1D1D");
```

## Related Color Properties

Other color properties cover different parts of the editor:

| Property | Purpose |
|---|---|
| `EditorBackgroundColor` | Editor background |
| `BorderColor` | Editor border |
| `PlaceholderColor` | Placeholder text |
| `TableCellColor`, `TableCellSelectionColor` | Table cells and selection |
| `ToolbarSettings` colors | Toolbar background, text, separators, and selection. See [toolbar configuration](toolbar.md) |

Text color and highlight color for the selected text are separate: use the `TextColor` and `HighlightColor` toolbar items, or `ApplyTextColor` and `ApplyHighlightColor`. See [formatting and customization](formatting-and-customization.md).

## Accessibility Recommendations

- Keep a contrast ratio of at least 4.5:1 for `InlineCodeTextColor` against the editor background, and 3:1 for borders, dividers, and checkbox fills.
- Do not use color as the only signal. Blockquotes and task lists also have structure (indentation and checkboxes), so keep it.
- Test both light and dark themes after you choose colors.
- Match `EditorBackgroundColor` to the theme when you change it, so inline code and dividers stay visible.

## Use Cases and Patterns

- **Branding** — Use your accent color for blockquote borders and task checkboxes.
- **Theming** — Switch colors with `AppThemeBinding`.
- **Accessibility** — Increase contrast of inline code and dividers.
- **Dark mode support** — Lighter tints for dark backgrounds.
- **Design consistency** — Use the same accent across [task list](task-list.md), [blockquote](blockquote.md), [horizontal line](horizontal-line.md), and [inline code](inline-code.md).

## Troubleshooting

### The color does not change
Set the property on the `SfRichTextEditor` instance, not on `ToolbarSettings`.

### Dark mode shows low-contrast elements
Provide a dark value with `AppThemeBinding`.

### A color I set on text does not affect these elements
These properties style editor elements. Text colors use `TextColor` and `HighlightColor` formatting.

### The task list checkbox color looks different from `TaskListFillColor`
`TaskListFillColor` sets the fill color of the task list checkboxes. Confirm the value is set on the editor and has enough contrast with the background.

## Best Practices

- Define colors once in resources and reuse them.
- Choose colors per theme.
- Check contrast after every palette change.
- Keep the defaults unless a brand or accessibility need requires a change.

## Next Steps

- Learn the elements being styled: [task list](task-list.md), [blockquote](blockquote.md), [horizontal line](horizontal-line.md), [inline code](inline-code.md)
- Customize the toolbar colors in [toolbar configuration](toolbar.md)
- Explore [advanced features](advanced-features.md) for theme keys and Liquid Glass
- Clean pasted styling with [paste cleanup](paste-cleanup.md)
