# Tooltips

`SfAIAssistView` shows a tooltip when the user hovers over or long-presses a built-in interactive element, such as toolbar, editor, and response action buttons. Tooltip text is localized.

## Table of Contents
- [Enable or Disable Tooltips](#enable-or-disable-tooltips)
- [Custom Tooltip Template](#custom-tooltip-template)
- [Other Views](#other-views)
- [Notes](#notes)

---

## Enable or Disable Tooltips

| Property | Type | Default | Description |
|---|---|---|---|
| `ShowTooltip` | `bool` | `true` | Shows tooltips for built-in interactive elements |
| `TooltipTemplate` | `DataTemplate` | `null` | Custom tooltip layout. When `null`, a built-in template is used |

```xaml
<syncfusion:SfAIAssistView x:Name="sfAIAssistView" ShowTooltip="False" />
```

```csharp
sfAIAssistView.ShowTooltip = false;
```

---

## Custom Tooltip Template

Assign a `DataTemplate` to `TooltipTemplate` to replace the built-in tooltip layout. When `TooltipTemplate` is `null`, the built-in layout is used.

---

## Other Views

These public views have the same `ShowTooltip` (default `true`) and `TooltipTemplate` (default `null`) properties:

- `SfPromptInputView`
- `SfSpeechToTextView`
- `SfConversationView`

```csharp
sfPromptInputView.ShowTooltip = false;
```

---

## Notes

- Tooltip text is localized.
- Setting `ShowTooltip = false` on `SfAIAssistView` turns off tooltips for its built-in elements.
