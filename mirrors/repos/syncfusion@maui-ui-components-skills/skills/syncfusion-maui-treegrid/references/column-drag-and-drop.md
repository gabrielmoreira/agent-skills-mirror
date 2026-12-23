# Column Drag and Drop in TreeGrid

## Table of Contents
- [Overview](#overview)
- [How Column Dragging Works](#how-column-dragging-works)
- [Column Drag and Drop Events](#column-drag-and-drop-events)
- [Control Drag and Drop Behavior](#control-drag-and-drop-behavior)
- [Prevent Dragging a Column by Its Mapping Name](#prevent-dragging-a-column-by-its-mapping-name)
- [Restrict Drag and Drop Between Frozen and Non-Frozen Columns](#restrict-drag-and-drop-between-frozen-and-non-frozen-columns)
- [Customize the Appearance](#customize-the-appearance)
- [Column Drag-and-Drop Template](#column-drag-and-drop-template)
- [Cancel Auto Scrolling](#cancel-auto-scrolling)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` lets users reorder columns by dragging a column header and dropping it at a new position. Set `AllowDraggingColumn` to `true` to enable it. A drag view is displayed while dragging, and a drop indicator line shows where the column will be placed. Handle the `QueryColumnDragging` event to control the operation.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Projects}"
                       ChildPropertyName="Tasks"
                       AllowDraggingColumn="True" />
```

```csharp
treeGrid.AllowDraggingColumn = true;
```

## How Column Dragging Works

- Press a header cell and drag it horizontally. A drag view showing the header text follows the pointer.
- A drop indicator line is displayed where the column will be placed. It is not displayed over the column's own position, or immediately after it, because the drop would not change the order.
- When the drag view reaches the left or right edge of the TreeGrid, the grid scrolls horizontally and the drop indicator is updated as new columns scroll into view.
- On release, the column moves to the new position in the `Columns` collection. The drop is not applied when no drop indicator is displayed or when it is canceled in `QueryColumnDragging`.
- Right-to-left `FlowDirection` is supported.

Only columns are reordered. The row hierarchy and the expand/collapse state of nodes are not changed by a column drag.

## Column Drag and Drop Events

`QueryColumnDragging` is an `EventHandler<TreeGridQueryColumnDraggingEventArgs>` raised at each stage of the drag. Use it to cancel dragging of a column, cancel a drop at a position, or disable auto-scrolling.

| Stage (`TreeGridDragAction`) | When it occurs | Effect of setting `Cancel` to `true` |
|---|---|---|
| `DragStarted` | The drag of a column header begins. | The column is not dragged. No drag view is displayed. |
| `Dragging` | Continuously while the drag view moves over the header, and while the grid auto-scrolls. | The drop indicator is hidden for the current position, so the column cannot be dropped there. |
| `DragEnded` | The drag view is released, if a drop indicator is displayed. | The drop is canceled and the column order is unchanged. |

> **Note:** The event is not raised in the `Dragging` action while the drag view is over the original position of the dragged column.

### TreeGridQueryColumnDraggingEventArgs

Derives from `System.ComponentModel.CancelEventArgs`.

| Property | Type | Access | Description |
|---|---|---|---|
| `From` | `int` | Get | Index of the column being dragged. |
| `To` | `int` | Get | Index of the column over which the drag view is placed, or at which the column is dropped. |
| `DraggingPosition` | `Point` | Get | Position of the drag view during the operation. |
| `DraggingAction` | `TreeGridDragAction` | Get | Current stage: `DragStarted`, `Dragging`, or `DragEnded`. |
| `CanAutoScroll` | `bool` | Get/Set | Whether the grid auto-scrolls when the drag view reaches the left or right end. Default `true`. |
| `Cancel` | `bool` | Get/Set | Set to `true` to cancel the current action. The effect depends on `DraggingAction`. |

### TreeGridDragAction

| Value | Description |
|---|---|
| `DragStarted` | A drag begins. |
| `Dragging` | A drag is in progress. |
| `DragEnded` | The drag ends and the drop is about to be applied. |

## Control Drag and Drop Behavior

`From` and `To` are indices in the `SfTreeGrid.Columns` collection, so you can read the dragged column with `treeGrid.Columns[e.From].MappingName`.

| Scenario | Condition | Code |
|---|---|---|
| Prevent dragging a specific column | `DragStarted` and the column index | `if (e.From == 1 && e.DraggingAction == TreeGridDragAction.DragStarted) e.Cancel = true;` |
| Prevent dropping in a range | `Dragging` or `DragEnded` and the target index | `if (e.To > 3 && e.To < 6 && e.DraggingAction != TreeGridDragAction.DragStarted) e.Cancel = true;` |
| Prevent dropping of a specific column | `DragEnded` and the source index | `if (e.From == 1 && e.DraggingAction == TreeGridDragAction.DragEnded) e.Cancel = true;` |
| Prevent dropping at specific positions | `DragEnded` and the target index | `if ((e.To == 3 \|\| e.To == 5) && e.DraggingAction == TreeGridDragAction.DragEnded) e.Cancel = true;` |

```csharp
treeGrid.QueryColumnDragging += TreeGrid_QueryColumnDragging;

private void TreeGrid_QueryColumnDragging(object? sender, TreeGridQueryColumnDraggingEventArgs e)
{
    // Prevent dragging the column at index 1.
    if (e.From == 1 && e.DraggingAction == TreeGridDragAction.DragStarted)
    {
        e.Cancel = true;
    }

    // Prevent dropping between the indices 3 and 5.
    if (e.To > 3 && e.To < 6 && e.DraggingAction != TreeGridDragAction.DragStarted)
    {
        e.Cancel = true;
    }
}
```

## Prevent Dragging a Column by Its Mapping Name

This locks the column mapped to `Name`: it cannot be dragged, and other columns cannot be dropped at the first position.

```csharp
private void TreeGrid_QueryColumnDragging(object? sender, TreeGridQueryColumnDraggingEventArgs e)
{
    if (e.DraggingAction == TreeGridDragAction.DragStarted
        && treeGrid.Columns[e.From].MappingName == "Name")
    {
        e.Cancel = true;
    }

    // Keep the first column in place.
    if (e.To == 0 && e.DraggingAction != TreeGridDragAction.DragStarted)
    {
        e.Cancel = true;
    }
}
```

> **Note:** Use the same condition for the `Dragging` and `DragEnded` actions so the drop indicator and the drop result are consistent.

## Restrict Drag and Drop Between Frozen and Non-Frozen Columns

Columns are frozen with `FrozenColumnCount` and `FooterFrozenColumnCount`. The source states that the column drag-and-drop implementation has no separate handling for frozen columns, so the behavior of dragging between frozen and non-frozen regions is not confirmed. To prevent such moves explicitly, compare `From` and `To` with the frozen column count.

```csharp
treeGrid.FrozenColumnCount = 2; // The first 2 columns are frozen.
treeGrid.QueryColumnDragging += TreeGrid_QueryColumnDragging;

private void TreeGrid_QueryColumnDragging(object? sender, TreeGridQueryColumnDraggingEventArgs e)
{
    if (e.DraggingAction == TreeGridDragAction.DragStarted)
        return;

    bool isFromFrozen = e.From < treeGrid.FrozenColumnCount;
    bool isToFrozen = e.To < treeGrid.FrozenColumnCount;

    // Prevent dropping a column across the boundary of the frozen region.
    if (isFromFrozen != isToFrozen)
    {
        e.Cancel = true;
    }
}
```

With this code, frozen columns can be reordered among themselves, and non-frozen columns among themselves, but not across the boundary.

## Customize the Appearance

Use these `TreeGridStyle` properties through `SfTreeGrid.DefaultStyle`:

| Property | Type | Description |
|---|---|---|
| `ColumnDraggingIndicatorLineColor` | `Color` | Color of the drop indicator line. |
| `ColumnDragViewBackgroundColor` | `Color` | Background color of the drag view. |
| `ColumnDragViewTextColor` | `Color` | Text color of the drag view. |

Indicator color:

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Projects}"
                       ChildPropertyName="Tasks"
                       AllowDraggingColumn="True">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle ColumnDraggingIndicatorLineColor="DeepPink" />
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.ColumnDraggingIndicatorLineColor = Colors.DeepPink;
```

Drag view text and background:

```xaml
<syncfusion:SfTreeGrid.DefaultStyle>
    <syncfusion:TreeGridStyle ColumnDragViewTextColor="#FFFFFF"
                              ColumnDragViewBackgroundColor="#FFBF69" />
</syncfusion:SfTreeGrid.DefaultStyle>
```

```csharp
treeGrid.DefaultStyle.ColumnDragViewTextColor = Colors.White;
treeGrid.DefaultStyle.ColumnDragViewBackgroundColor = Color.FromArgb("#FFBF69");
```

## Column Drag-and-Drop Template

`ColumnDragDropTemplate` loads custom content in the drag view, from a `DataTemplate` or a `DataTemplateSelector`.

- With a `DataTemplate`, the binding context is the dragged `TreeGridColumn`, so you can bind properties such as `HeaderText`.
- With a `DataTemplateSelector`, the dragged `TreeGridColumn` is passed as the item to `SelectTemplate`.
- The drag view size is the size of the dragged header cell. If the template content sets `WidthRequest` or `HeightRequest`, those values are used instead.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Projects}"
                       ChildPropertyName="Tasks"
                       AllowDraggingColumn="True">
    <syncfusion:SfTreeGrid.ColumnDragDropTemplate>
        <DataTemplate>
            <Grid BackgroundColor="LightBlue" Padding="10">
                <Label Text="{Binding HeaderText}"
                       TextColor="Orange"
                       FontAttributes="Bold"
                       HorizontalTextAlignment="Center"
                       VerticalTextAlignment="Center" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfTreeGrid.ColumnDragDropTemplate>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowDraggingColumn = true;
treeGrid.ColumnDragDropTemplate = new DataTemplate(() =>
{
    var label = new Label
    {
        TextColor = Colors.Orange,
        FontAttributes = FontAttributes.Bold,
        HorizontalTextAlignment = TextAlignment.Center,
        VerticalTextAlignment = TextAlignment.Center
    };
    label.SetBinding(Label.TextProperty, nameof(TreeGridColumn.HeaderText));

    return new Grid
    {
        BackgroundColor = Colors.LightBlue,
        Padding = 10,
        Children = { label }
    };
});
```

## Cancel Auto Scrolling

Set `CanAutoScroll` to `false` in the `QueryColumnDragging` handler.

```csharp
private void TreeGrid_QueryColumnDragging(object? sender, TreeGridQueryColumnDraggingEventArgs e)
{
    // Disable scrolling while dragging the columns.
    e.CanAutoScroll = false;
}
```

## Gotchas

- The event is not raised in the `Dragging` action while the drag view is over the dragged column's original position.
- Apply the same cancel condition to `Dragging` and `DragEnded` so the indicator and drop result agree.
- `From`/`To` are indices into `SfTreeGrid.Columns`.
- Dropping between frozen and non-frozen columns is not specially handled; guard it in `QueryColumnDragging`.
- Column drag reorders columns only; row hierarchy and expand state are unaffected.
