# Row Height and Auto-Fit in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Public APIs](#public-apis)
- [Set the Default Row Height](#set-the-default-row-height)
- [Set the Header Row Height](#set-the-header-row-height)
- [Auto-Fit Data Rows Based on Content](#auto-fit-data-rows-based-on-content)
- [Exclude Columns from the Calculation](#exclude-columns-from-the-calculation)
- [Include Hidden Columns in the Calculation](#include-hidden-columns-in-the-calculation)
- [Auto-Fit the Header Row](#auto-fit-the-header-row)
- [Apply a Custom Height to Specific Rows](#apply-a-custom-height-to-specific-rows)
- [Get the Content-Based Height Outside the Event](#get-the-content-based-height-outside-the-event)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` lets you use fixed row heights or size rows automatically from their content. Data rows use `SfTreeGrid.RowHeight` and the header row uses `SfTreeGrid.HeaderRowHeight` by default.

To auto-fit rows, handle the `QueryRowHeight` event and assign the value returned by `GetIntrinsicRowHeight`.

> There is no separate property that turns auto-fit on. Auto-fit works only by handling `QueryRowHeight`.

## Public APIs

| API | Type | Description |
|---|---|---|
| `SfTreeGrid.RowHeight` | Property | Default height of data rows. |
| `SfTreeGrid.HeaderRowHeight` | Property | Height of the header row. |
| `SfTreeGrid.QueryRowHeight` | Event (`EventHandler<TreeGridQueryRowHeightEventArgs>`) | Raised when the height of a row is queried. |
| `TreeGridQueryRowHeightEventArgs.RowIndex` | `int` | Row index whose height is queried. |
| `TreeGridQueryRowHeightEventArgs.Height` | `double` | Gets or sets the row height. |
| `TreeGridQueryRowHeightEventArgs.Handled` | `bool` | Set to `true` so the specified height is applied. |
| `TreeGridQueryRowHeightEventArgs.GetIntrinsicRowHeight` | Method | Returns the height required to display the content of the specified row. |
| `TreeGridHelper.GetRowHeight` | Extension method | Returns the content-based height of a row outside the event. |

## Set the Default Row Height

```xaml
<syncfusion:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       x:Name="treeGrid"
                       RowHeight="60" />
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.RowHeight = 60;
```

## Set the Header Row Height

```xaml
<syncfusion:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       x:Name="treeGrid"
                       HeaderRowHeight="70" />
```

```csharp
treeGrid.HeaderRowHeight = 70;
```

## Auto-Fit Data Rows Based on Content

Subscribe to `QueryRowHeight`. Row index `0` is the header row, so check `e.RowIndex > 0` to target data rows.

```xaml
<syncfusion:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       x:Name="treeGrid"
                       QueryRowHeight="TreeGrid_QueryRowHeight" />
```

```csharp
treeGrid.QueryRowHeight += TreeGrid_QueryRowHeight;

private void TreeGrid_QueryRowHeight(object? sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex > 0)
    {
        e.Height = e.GetIntrinsicRowHeight(e.RowIndex);
        e.Handled = true;
    }
}
```

`Handled = true` is required. Without it the calculated `Height` is ignored.

## Exclude Columns from the Calculation

Pass a list of mapping names as the `excludedColumns` argument (the second argument is `canIncludeHiddenColumns`).

```csharp
private void TreeGrid_QueryRowHeight(object? sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex > 0)
    {
        e.Height = e.GetIntrinsicRowHeight(e.RowIndex, false, new List<string>() { "Description" });
        e.Handled = true;
    }
}
```

## Include Hidden Columns in the Calculation

Hidden columns are excluded by default. Pass `true` for `canIncludeHiddenColumns` to include them.

```csharp
private void TreeGrid_QueryRowHeight(object? sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex > 0)
    {
        e.Height = e.GetIntrinsicRowHeight(e.RowIndex, true);
        e.Handled = true;
    }
}
```

## Auto-Fit the Header Row

```csharp
private void TreeGrid_QueryRowHeight(object? sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex == 0)
    {
        e.Height = e.GetIntrinsicRowHeight(e.RowIndex);
        e.Handled = true;
    }
}
```

## Apply a Custom Height to Specific Rows

```csharp
private void TreeGrid_QueryRowHeight(object? sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex == 3)
    {
        e.Height = 80;
        e.Handled = true;
    }
}
```

## Get the Content-Based Height Outside the Event

Use the `GetRowHeight` extension method.

```csharp
double height = treeGrid.GetRowHeight(2);

double customHeight = treeGrid.GetRowHeight(2, canIncludeHiddenColumns: false, excludedColumns: new List<string>() { "Description" });
```

## Gotchas

| Situation | Guidance |
|---|---|
| Header row is index 0 | Use `e.RowIndex > 0` for data rows and `e.RowIndex == 0` for the header. |
| Height has no effect | Set `e.Handled = true` after assigning `e.Height`. |
| Long text column inflates every row | Exclude it through `excludedColumns`. |
| Hidden column content should count | Pass `canIncludeHiddenColumns: true`. |
| Stacked headers present | Stacked header rows occupy the first row indexes; see the stacked headers reference for per-row heights. |
