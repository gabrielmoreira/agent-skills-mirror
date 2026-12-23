# Lists in the .NET MAUI Document Editor

This reference covers bulleted and numbered lists, numbering patterns, indentation, removing a list, checking list state, and continuing or restarting numbering.

## Table of Contents

- [Apply a bulleted list](#apply-a-bulleted-list)
- [Apply a numbered list](#apply-a-numbered-list)
- [Numbering patterns](#numbering-patterns)
- [Change the indent](#change-the-indent)
- [Remove a list](#remove-a-list)
- [Check whether the selection is in a list](#check-whether-the-selection-is-in-a-list)
- [Continue or restart numbering](#continue-or-restart-numbering)
- [Troubleshooting](#troubleshooting)

List methods apply to the paragraphs in the current selection. Call them after `EditorReady` is raised.

## Apply a bulleted list

Call `ApplyBulletAsync` to apply a bulleted list to the selected paragraphs. The method accepts a bullet character and the font of the bullet. With no arguments, the bullet is the default Symbol bullet.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Bullets" Grid.Row="1" Clicked="OnBulletsClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnBulletsClicked(object? sender, EventArgs e)
{
    // Default Symbol bullet.
    await documentEditor.ApplyBulletAsync();
}
```

## Apply a numbered list

Call `ApplyNumberingAsync` to apply a numbered list. The method takes two arguments:

- A number format. `%1` stands for the number. The default is `"%1."`.
- A `ListLevelPattern`. The default is `ListLevelPattern.Number`.

With no arguments, the list reads 1. 2. 3.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Numbering" Grid.Row="1" Clicked="OnApplyNumberingClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnApplyNumberingClicked(object? sender, EventArgs e)
{
    // 1. 2. 3.
    await documentEditor.ApplyNumberingAsync();
}
```

To apply a custom style, pass a number format and a `ListLevelPattern`. This example applies lowercase letters: a) b) c).

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnApplyLowLetterClicked(object? sender, EventArgs e)
{
    // a) b) c)
    await documentEditor.ApplyNumberingAsync("%1)", ListLevelPattern.LowLetter);
}
```

## Numbering patterns

The `ListLevelPattern` enum has these values:

- `Arabic`: Arabic numerals (1, 2, 3).
- `UpRoman`: uppercase Roman numerals (I, II, III).
- `LowRoman`: lowercase Roman numerals (i, ii, iii).
- `UpLetter`: uppercase letters (A, B, C).
- `LowLetter`: lowercase letters (a, b, c).
- `Ordinal`: ordinal numerals (1st, 2nd, 3rd).
- `Number`: numerals.
- `OrdinalText`: ordinal words (First, Second, Third).
- `LeadingZero`: numerals with a leading zero (01, 02, 03).
- `FarEast`: Far East numerals.
- `Special`: the special numbering pattern.
- `KanjiDigit`: Japanese Kanji digits.

## Change the indent

Call `IncreaseIndentAsync` or `DecreaseIndentAsync` to change the left indent of the selected paragraphs.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.IncreaseIndentAsync();
await documentEditor.DecreaseIndentAsync();
```

## Remove a list

Call `ClearListAsync` to remove the list formatting from the selected paragraphs.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.ClearListAsync();
```

## Check whether the selection is in a list

Call `GetSelectionContextAsync` to get a `SelectionContext`. Its `IsBulleted` and `IsNumbered` properties show the type of list at the selection. The context can lag slightly behind the selection.

```csharp
using Syncfusion.Maui.DocumentEditor;

SelectionContext context = await documentEditor.GetSelectionContextAsync();
bool isBulleted = context.IsBulleted;
bool isNumbered = context.IsNumbered;
```

## Continue or restart numbering

Call `ContinueNumberingAsync` to continue the numbering of the previous list at the selection. Call `RestartNumberingAsync` to restart the numbering from the beginning.

```csharp
using Syncfusion.Maui.DocumentEditor;

await documentEditor.ContinueNumberingAsync();
await documentEditor.RestartNumberingAsync();
```

## Troubleshooting

**Problem: a list method does nothing.**
Cause: the editor is not ready, or no paragraph is selected. List methods apply to the selected paragraphs.
Fix: call the method after `EditorReady` is raised, and select the paragraphs first.

**Problem: the numbers do not look as expected.**
Cause: the list continues from an earlier list.
Fix: call `RestartNumberingAsync` at the start of the new list, or `ContinueNumberingAsync` to keep the count going.

**Problem: `IsNumbered` or `IsBulleted` is wrong.**
Cause: `GetSelectionContextAsync` returns the last state the editor reported.
Fix: call it again after the selection has settled.

**Problem: a custom numbering style is not applied.**
Cause: the number format has no `%1` placeholder, so the number does not appear.
Fix: include `%1` in the format, for example `"%1)"`.
