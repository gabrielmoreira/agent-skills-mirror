# Track Changes, Form Fields, and Protection in the .NET MAUI Document Editor

This reference covers tracking changes, listing revisions, accepting and rejecting them, reading form fields, restricting editing, and managing editing regions.

## Table of Contents

- [Enable track changes](#enable-track-changes)
- [Get the revisions](#get-the-revisions)
- [Accept changes](#accept-changes)
- [Accept all changes](#accept-all-changes)
- [Reject changes](#reject-changes)
- [Reject all changes](#reject-all-changes)
- [Get form fields](#get-form-fields)
- [Restrict editing pane](#restrict-editing-pane)
- [Insert editing region](#insert-editing-region)
- [Remove editing region](#remove-editing-region)
- [Navigate to next editing region](#navigate-to-next-editing-region)
- [Toggle editing region highlight](#toggle-editing-region-highlight)
- [Check selection in editing region](#check-selection-in-editing-region)
- [Read-only protection](#read-only-protection)
- [Troubleshooting](#troubleshooting)

## Enable track changes

Set `EnableTrackChanges` to `true` to track edits as revisions. The default value is `false`. The user can also turn tracking on or off in the UI, and the property updates when they do.

Set `ShowRevisions` to `true` to show tracked changes in the review pane. The default value is `false`.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         EnableTrackChanges="True"
                         ShowRevisions="True" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
documentEditor.EnableTrackChanges = true;
documentEditor.ShowRevisions = true;
this.Content = documentEditor;
```

## Get the revisions

Call `GetRevisionsAsync` to get the tracked changes. Each `RevisionInfo` provides `Index`, `Author`, `Type`, `Text`, and `Date`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Get Revisions" Grid.Row="1" Clicked="OnGetRevisionsClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnGetRevisionsClicked(object? sender, EventArgs e)
{
    IReadOnlyList<RevisionInfo> revisions =
        await documentEditor.GetRevisionsAsync();

    foreach (RevisionInfo revision in revisions)
    {
        System.Diagnostics.Debug.WriteLine(
            $"Index: {revision.Index}, " +
            $"Author: {revision.Author}, " +
            $"Type: {revision.Type}, " +
            $"Text: {revision.Text}, " +
            $"Date: {revision.Date}");
    }
}
```

## Accept changes

Call `AcceptChangeAsync` with `RevisionInfo.Index` to accept one tracked change. Get the revisions again after you change the document, because the indices can change.

The `BeforeAcceptRejectChanges` event fires first, and a handler can cancel the operation. See `events.md`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Accept Change" Grid.Row="1" Clicked="OnAcceptChangeClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnAcceptChangeClicked(object? sender, EventArgs e)
{
    IReadOnlyList<RevisionInfo> revisions =
        await documentEditor.GetRevisionsAsync();

    if (revisions.Count > 0)
    {
        await documentEditor.AcceptChangeAsync(revisions[0].Index);
    }
}
```

## Accept all changes

Call `AcceptAllChangesAsync` to accept every tracked change in the document. If the document has no tracked changes, the method does nothing.

The `BeforeAcceptRejectChanges` event fires before the operation. A handler can set `RevisionActionEventArgs.Cancel` to `true` to cancel the operation.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnAcceptAllClicked(object? sender, EventArgs e)
{
    await documentEditor.AcceptAllChangesAsync();
}
```

## Reject changes

Call `RejectChangeAsync` with `RevisionInfo.Index` to reject one tracked change. The `BeforeAcceptRejectChanges` event fires first and can cancel the operation.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Reject Change" Grid.Row="1" Clicked="OnRejectChangeClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnRejectChangeClicked(object? sender, EventArgs e)
{
    IReadOnlyList<RevisionInfo> revisions =
        await documentEditor.GetRevisionsAsync();

    if (revisions.Count > 0)
    {
        await documentEditor.RejectChangeAsync(revisions[0].Index);
    }
}
```

## Reject all changes

Call `RejectAllChangesAsync` to reject every tracked change in the document. If the document has no tracked changes, the method does nothing.

The `BeforeAcceptRejectChanges` event fires before the operation. A handler can set `RevisionActionEventArgs.Cancel` to `true` to cancel the operation.

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnRejectAllClicked(object? sender, EventArgs e)
{
    await documentEditor.RejectAllChangesAsync();
}
```

## Get form fields

Call `GetFormFieldsAsync` to get every form field in the document with its type and value. Each `FormFieldInfo` provides `Name`, `HelpText`, and `FieldType`. The `FieldType` values are `Text`, `CheckBox`, and `DropDown`.

The derived types add these members:

- `TextFormFieldInfo`: `Value`, `DefaultValue`, `MaxLength`, and `Format`.
- `CheckBoxFormFieldInfo`: `IsChecked`.
- `DropDownFormFieldInfo`: `Items` and `SelectedIndex`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Get Form Fields" Grid.Row="1" Clicked="OnGetFormFieldsClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnGetFormFieldsClicked(object? sender, EventArgs e)
{
    IReadOnlyList<FormFieldInfo> fields = await documentEditor.GetFormFieldsAsync();
    foreach (FormFieldInfo field in fields)
    {
        if (field is TextFormFieldInfo text)
        {
            string? value = text.Value;
        }
    }
}
```

## Restrict editing pane

Call `ShowRestrictEditingPaneAsync` to show or hide the restrict editing pane. The `show` parameter defaults to `true`.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Restrict Editing" Grid.Row="1" Clicked="OnRestrictEditingClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnRestrictEditingClicked(object? sender, EventArgs e)
{
    await documentEditor.ShowRestrictEditingPaneAsync(true);
}
```

## Insert editing region

Call `InsertEditingRegionAsync` to insert an editable region at the selection. The optional `user` parameter assigns the region to one user. When `user` is `null`, the region is editable by everyone.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Insert Editing Region" Grid.Row="1" Clicked="OnInsertEditingRegionClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnInsertEditingRegionClicked(object? sender, EventArgs e)
{
    await documentEditor.InsertEditingRegionAsync();
}
```

## Remove editing region

Call `RemoveEditingRegionAsync` to remove the editing region at the selection.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Remove Editing Region" Grid.Row="1" Clicked="OnRemoveEditingRegionClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnRemoveEditingRegionClicked(object? sender, EventArgs e)
{
    await documentEditor.RemoveEditingRegionAsync();
}
```

## Navigate to next editing region

Call `NavigateToNextEditingRegionAsync` to move the selection to the next editable region that the current user can edit.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Next Editing Region" Grid.Row="1" Clicked="OnNextEditingRegionClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnNextEditingRegionClicked(object? sender, EventArgs e)
{
    await documentEditor.NavigateToNextEditingRegionAsync();
}
```

## Toggle editing region highlight

Call `ToggleEditingRegionHighlightAsync` to turn the highlight of editable regions on or off.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Toggle Editing Region Highlight" Grid.Row="1" Clicked="OnToggleEditingRegionHighlightClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnToggleEditingRegionHighlightClicked(object? sender, EventArgs e)
{
    await documentEditor.ToggleEditingRegionHighlightAsync();
}
```

## Check selection in editing region

Call `IsSelectionInEditingRegionAsync` to check whether the selection is inside an editable region. It returns `true` when it is.

XAML:

```xml
<Grid RowDefinitions="0.9*, 0.1*">
    <editor:SfDocumentEditor x:Name="documentEditor" />
    <Button Text="Check Editing Region" Grid.Row="1" Clicked="OnCheckEditingRegionClicked" />
</Grid>
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnCheckEditingRegionClicked(object? sender, EventArgs e)
{
    bool inRegion = await documentEditor.IsSelectionInEditingRegionAsync();

    System.Diagnostics.Debug.WriteLine($"Selection is in editing region: {inRegion}");
}
```

## Read-only protection

`IsReadOnly` stops all editing. Use it when a document must stay open for viewing without changes. It is described in `open-save-print.md`.

For a document where only some parts can change, use editing regions. Set the regions with `InsertEditingRegionAsync`, and let users move between them with `NavigateToNextEditingRegionAsync`.

## Troubleshooting

**Problem: edits are not tracked.**
Cause: `EnableTrackChanges` is `false`, which is the default.
Fix: set `EnableTrackChanges` to `true`. The user can also turn tracking on from the ribbon, and the property updates to match.

**Problem: `AcceptChangeAsync` or `RejectChangeAsync` acts on the wrong change.**
Cause: revision indices change after edits.
Fix: call `GetRevisionsAsync` again right before the accept or reject call, and use the index from the new list.

**Problem: an accept or reject does not happen, and no error appears.**
Cause: a `BeforeAcceptRejectChanges` handler set `Cancel` to `true` for an API call. For changes accepted or rejected from the UI, the event runs after the operation and `Cancel` is ignored.
Fix: check the handler logic. See `events.md`.

**Problem: `GetFormFieldsAsync` returns a field, but `Value` is `null`.**
Cause: `Value` is a property of `TextFormFieldInfo` only. A check box or drop-down field does not have it.
Fix: check the type first with `is TextFormFieldInfo`, then read `Value`.

**Problem: `IsSelectionInEditingRegionAsync` returns `false` inside a region.**
Cause: the selection is outside the region, or the region is not set for the current user.
Fix: select text inside the region. Check the `user` value you passed to `InsertEditingRegionAsync`.

**Problem: the user can edit text outside the editing regions.**
Cause: `IsReadOnly` is `false`, so the whole document is editable.
Fix: set `IsReadOnly` to `true`, or restrict the document with editing regions.
