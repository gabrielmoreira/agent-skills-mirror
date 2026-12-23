# Column Operations

Resize, drag and drop, hover-highlight, and freeze columns. Related files: [column-stacked-headers.md](column-stacked-headers.md), [column-unbound.md](column-unbound.md), [column-sizing.md](column-sizing.md), [column-menu.md](column-menu.md).

## Table of Contents
- [Column Resizing](#column-resizing)
- [Column Hovering](#column-hovering)
- [Header Cell Hovering](#header-cell-hovering)
- [Column Drag and Drop](#column-drag-and-drop)
- [Freeze Panes](#freeze-panes)
- [Gotchas](#gotchas)

## Column Resizing

Users resize a column by tapping and dragging the right border of its header; a resizing indicator shows during the drag. Enable with `AllowResizingColumns`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AllowResizingColumns="True"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.AllowResizingColumns = true;
```

### Width constraints

Resizing respects `DataGridColumn.MinimumWidth` and `DataGridColumn.MaximumWidth` (no limits by default). To let users hide a column interactively, set `MinimumWidth` to zero and drag the border to zero width.

```xaml
<syncfusion:DataGridTextColumn MappingName="Notes" MinimumWidth="0" />
```

### Resize modes

Set `ColumnResizeMode`:

- `OnMoved` - the column width updates as the indicator moves (real-time feedback).
- `OnTouchUp` - the indicator moves with the touch but width updates on touch up (better for large datasets). **Default.**

```xaml
<syncfusion:SfDataGrid AllowResizingColumns="True" ColumnResizeMode="OnMoved"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.ColumnResizeMode = DataGridColumnResizeMode.OnMoved;
```

### ColumnResizing event

`SfDataGrid.ColumnResizing` fires repeatedly while resizing, until it completes. `DataGridColumnResizingEventArgs`:

- `Index` - index of the column being resized
- `NewValue` - current width of the column
- `ResizingState` - `DataGridProgressState`: `Started`, `Progressing`, `Completed`
- `Cancel` - set `true` to cancel resizing

```xaml
<syncfusion:SfDataGrid AllowResizingColumns="True"
                       ColumnResizing="DataGrid_ColumnResizing"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.ColumnResizing += DataGrid_ColumnResizing;

private void DataGrid_ColumnResizing(object? sender, DataGridColumnResizingEventArgs e)
{
    // Cancel resizing for a specific column
    if (e.Index == 2)
        e.Cancel = true;

    // Cancel when width exceeds a maximum
    if (e.NewValue > 100)
        e.Cancel = true;

    // Cancel while the user is actively dragging
    if (e.ResizingState == DataGridProgressState.Progressing)
        e.Cancel = true;
}
```

### Resizing indicator color

```xaml
<syncfusion:SfDataGrid AllowResizingColumns="True" ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ColumnResizingIndicatorColor="Blue"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.DefaultStyle = new DataGridStyle { ColumnResizingIndicatorColor = Colors.Blue };
```

## Column Hovering

Highlight a column on pointer hover.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" AllowColumnHoverHighlighting="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ColumnHoveredBackground="#F0F0F0" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowColumnHoverHighlighting = true;
dataGrid.DefaultStyle.ColumnHoveredBackground = Color.FromArgb("#F0F0F0");
```

## Header Cell Hovering

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" AllowHeaderCellHoverHighlighting="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle HeaderCellHoveredBackground="#D0D0D0" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowHeaderCellHoverHighlighting = true;
dataGrid.DefaultStyle.HeaderCellHoveredBackground = Color.FromArgb("#D0D0D0");
```

## Column Drag and Drop

Set `AllowDraggingColumn` to let users drag column headers; a drag view shows while dragging. Control the operation with `QueryColumnDragging`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding OrderInfoCollection}"
                       AllowDraggingColumn="True" />
```

```csharp
dataGrid.AllowDraggingColumn = true;
```

### QueryColumnDragging event

Fires continuously during drag and drop. `DataGridQueryColumnDraggingEventArgs`:

- `From` - index of the dragged column
- `To` - index where the drop is attempted
- `DraggingAction` - `DataGridDragAction`: `DragStarted`, `Dragging`, `DragEnded`
- `DraggingPosition` - `Point` position of the drag view relative to the grid
- `CanAutoScroll` - whether auto-scroll happens when the drag view reaches the left or right edge
- `Cancel` - `true` cancels the action. During `DragStarted` it stops the drag; during `Dragging`/`DragEnded` it prevents the drop at the target.

| Scenario | Condition |
|----------|-----------|
| Prevent dragging a column | `e.From == 1 && e.DraggingAction == DataGridDragAction.DragStarted` |
| Prevent dropping in a range | `(e.To > 3 && e.To < 6) && e.DraggingAction == DataGridDragAction.DragEnded` |
| Prevent dropping a specific column | `e.From == 1 && e.DraggingAction == DataGridDragAction.DragEnded` |
| Prevent dropping at positions | `(e.To == 3 \|\| e.To == 5) && e.DraggingAction == DataGridDragAction.DragEnded` |
| Prevent dropping at coordinates | `e.DraggingPosition == new Point(100, 100) && e.DraggingAction == DataGridDragAction.DragEnded` |

Set `e.Cancel = true` when the condition holds.

```csharp
dataGrid.QueryColumnDragging += SfDataGrid_QueryColumnDragging;

private void SfDataGrid_QueryColumnDragging(object? sender, DataGridQueryColumnDraggingEventArgs e)
{
    if (e.From == 1 && e.DraggingAction == DataGridDragAction.DragStarted)
        e.Cancel = true;

    if ((e.To > 3 && e.To < 6) && e.DraggingAction == DataGridDragAction.DragEnded)
        e.Cancel = true;
}
```

### Restrict drag between frozen and non-frozen columns

```csharp
dataGrid.FrozenColumnCount = 2;
dataGrid.QueryColumnDragging += SfDataGrid_QueryColumnDragging;

private void SfDataGrid_QueryColumnDragging(object? sender, DataGridQueryColumnDraggingEventArgs e)
{
    int frozenCount = dataGrid.FrozenColumnCount;

    // Frozen column out of the frozen region
    if (e.From < frozenCount && e.To >= frozenCount && e.DraggingAction == DataGridDragAction.DragStarted)
        e.Cancel = true;

    // Non-frozen column into the frozen region
    if (e.From >= frozenCount && e.To < frozenCount && e.DraggingAction == DataGridDragAction.DragStarted)
        e.Cancel = true;
}
```

> **Note:** Frozen columns can still be reordered among themselves, and non-frozen columns among themselves.

### Cancel auto scrolling

```csharp
private void SfDataGrid_QueryColumnDragging(object? sender, DataGridQueryColumnDraggingEventArgs e)
{
    e.CanAutoScroll = false;   // no scroll while dragging
}
```

### Appearance

```xaml
<syncfusion:SfDataGrid AllowDraggingColumn="True" ItemsSource="{Binding OrderInfoCollection}">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ColumnDraggingIndicatorLineColor="DeepPink"
                                  ColumnDragViewTextColor="#FFFFFF"
                                  ColumnDragViewBackgroundColor="#FFBF69"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

- `ColumnDraggingIndicatorLineColor` - drop indicator color
- `ColumnDragViewTextColor` / `ColumnDragViewBackgroundColor` - drag view text and background

### ColumnDragDropTemplate

`SfDataGrid.ColumnDragDropTemplate` loads custom content into the drag view, as a `DataTemplate` or `DataTemplateSelector`. The binding context is the dragged `DataGridColumn`, so you can bind `HeaderText` and other properties.

```xaml
<syncfusion:SfDataGrid AllowDraggingColumn="True" ItemsSource="{Binding OrderInfoCollection}">
    <syncfusion:SfDataGrid.ColumnDragDropTemplate>
        <DataTemplate>
            <Grid BackgroundColor="LightBlue" Padding="10">
                <Label Text="{Binding HeaderText}" TextColor="Orange" FontAttributes="Bold"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.ColumnDragDropTemplate>
</syncfusion:SfDataGrid>
```

## Freeze Panes

Freeze columns to keep them visible while scrolling horizontally.

```xaml
<syncfusion:SfDataGrid FrozenColumnCount="2" FrozenRowCount="3" ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.FrozenColumnCount = 2;   // freeze first 2 columns
dataGrid.FrozenRowCount = 3;      // freeze first 3 rows
```

Freeze from the right/bottom:

```xaml
<syncfusion:SfDataGrid FooterFrozenColumnCount="1" FooterFrozenRowCount="2" />
```

```csharp
dataGrid.FooterFrozenColumnCount = 1;
dataGrid.FooterFrozenRowCount = 2;
```

Customize the freeze pane line:

```xaml
<syncfusion:SfDataGrid FrozenColumnCount="1">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle FreezePaneLineColor="Red" FreezePaneLineStrokeThickness="3" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

## Gotchas

- Resizing does nothing if `AllowResizingColumns` is not `true`.
- `ColumnResizeMode` defaults to `OnTouchUp`; use `OnMoved` for live feedback.
- Cancel in `QueryColumnDragging` has different effects: during `DragStarted` it blocks the drag; otherwise it blocks the drop.
- Check `DraggingAction` in `QueryColumnDragging`; the event fires continuously.
- Dragging across the frozen boundary needs your own `QueryColumnDragging` checks.
