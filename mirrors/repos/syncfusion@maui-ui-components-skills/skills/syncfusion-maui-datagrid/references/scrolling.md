# Scrolling

## Table of Contents
- [Programmatic Scrolling](#programmatic-scrolling)
- [Scrolling Mode](#scrolling-mode)
- [Diagonal Scrolling](#diagonal-scrolling)
- [Scrollbar Visibility](#scrollbar-visibility)
- [Scroll Orientation](#scroll-orientation)
- [Over-Scroll Mode](#over-scroll-mode)
- [Scroll State Changes](#scroll-state-changes)
- [Shrink Wrap Rows and Columns](#shrink-wrap-rows-and-columns)
- [Gotchas](#gotchas)

## Programmatic Scrolling

`SfDataGrid` scrolls to a row/column index or item programmatically. Scrolling is animated by default; the last `bool` argument toggles animation. Pass a `ScrollToPosition` to control where the item lands:

- `MakeVisible` - Scrolls the item into view. No scroll if it is already visible.
- `Start` - Positions the item at the beginning of the view.
- `End` - Positions the item at the end of the view.
- `Center` - Positions the item at the center of the view.

```csharp
// Row and column index; positions are (row position, column position)
dataGrid.ScrollToRowColumnIndex(15, 4, ScrollToPosition.Start, ScrollToPosition.Start, true);

// Row index
dataGrid.ScrollToRowIndex(30, ScrollToPosition.End, true);

// Column index
dataGrid.ScrollToColumnIndex(4, ScrollToPosition.MakeVisible, true);

// Row data object
var order = viewModel.Orders.FirstOrDefault(o => o.OrderID == "1002");
if (order != null)
{
    dataGrid.ScrollToRow(order, ScrollToPosition.Start, true);
}

// DataGridColumn object
var column = dataGrid.Columns.FirstOrDefault(col => col.MappingName == "UnitPrice");
if (column != null)
{
    dataGrid.ScrollToColumn(column, ScrollToPosition.Start, true);
}
```

Trigger from a button:

```xaml
<Grid>
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto"/>
        <RowDefinition Height="*"/>
    </Grid.RowDefinitions>

    <Button Text="Scroll To RowIndex" Grid.Row="0" Clicked="ScrollToRowIndex_Method"/>

    <syncfusion:SfDataGrid x:Name="dataGrid" Grid.Row="1" ItemsSource="{Binding Orders}"/>
</Grid>
```

```csharp
private void ScrollToRowIndex_Method(object sender, EventArgs e)
{
    dataGrid.ScrollToRowIndex(30, ScrollToPosition.End, true);
}
```

## Scrolling Mode

`ScrollingMode` (`DataGridScrollingMode`) applies to vertical and horizontal scrolling. Default is pixel based.

- `Pixel` - Scrolls by pixel offset. A row or column may appear cropped.
- `Line` - Scrolls by lines. The view updates only when the offset reaches the origin of a row or column, so full rows and columns are always visible.
- `PixelLine` - Excel-like. Smooth pixel scrolling, then a clipped row or column at the top automatically scrolls into full view.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       ScrollingMode="PixelLine" />
```

```csharp
dataGrid.ScrollingMode = DataGridScrollingMode.Pixel;      // or Line, PixelLine
```

**Limitations:**
- Switching modes at runtime is not supported.
- `Line` does not support master-details view.
- `Line` does not work as expected when row height is customized through `QueryRowHeight` or width through `ColumnWidthMode`.

## Diagonal Scrolling

Vertical and horizontal scrolling can happen simultaneously by default. Set `AllowDiagonalScrolling` to `false` to scroll in one direction at a time.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowDiagonalScrolling="False" />
```

```csharp
dataGrid.AllowDiagonalScrolling = false;
```

## Scrollbar Visibility

`HorizontalScrollBarVisibility` and `VerticalScrollBarVisibility` default to `ScrollBarVisibility.Default`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       HorizontalScrollBarVisibility="Never"
                       VerticalScrollBarVisibility="Never" />
```

```csharp
dataGrid.HorizontalScrollBarVisibility = ScrollBarVisibility.Never;
dataGrid.VerticalScrollBarVisibility = ScrollBarVisibility.Never;
```

> **Note:** These properties have no effect when there is no scrollable content in that direction; the scrollbar is not shown.

## Scroll Orientation

`ScrollOrientation` controls the scroll direction. Default is `Both`.

- `Both` - Vertical and horizontal.
- `Vertical` - Vertical only.
- `Horizontal` - Horizontal only.
- `Neither` - Scrolling disabled.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" ScrollOrientation="Vertical" />
```

```csharp
dataGrid.ScrollOrientation = ScrollOrientation.Vertical;
```

## Over-Scroll Mode

Controls the bounce effect when scrolling past the content edges, per axis. Platform defaults: iOS `Bounce`, Android `None`.

- `VerticalOverScrollMode` (`DataGridVerticalOverScrollMode`): `Bounce` (elastic rebound) or `None` (stops at the edge).
- `HorizontalOverScrollMode` (`DataGridHorizontalOverScrollMode`): `Bounce` or `None`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       VerticalOverScrollMode="Bounce"
                       HorizontalOverScrollMode="Bounce" />
```

```csharp
dataGrid.VerticalOverScrollMode = DataGridVerticalOverScrollMode.Bounce;
dataGrid.HorizontalOverScrollMode = DataGridHorizontalOverScrollMode.Bounce;
```

## Scroll State Changes

The `ScrollStateChanged` event fires whenever the scroll state changes. `DataGridScrollStateChangedEventArgs.ScrollState` (`DataGridScrollState`) is one of:

- `Dragging` - The grid is being dragged.
- `Fling` - A fling action was performed.
- `Idle` - The grid is not scrolling.
- `Programmatic` - Scrolling through `ScrollToColumnIndex` or `ScrollToRowIndex`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       ScrollStateChanged="dataGrid_ScrollStateChanged" />
```

```csharp
private void dataGrid_ScrollStateChanged(object sender, DataGridScrollStateChangedEventArgs e)
{
    switch (e.ScrollState)
    {
        case DataGridScrollState.Idle:
            DisplayAlert("ScrollState", "Scrolling has stopped", "OK");
            break;
        case DataGridScrollState.Dragging:
            break;
        case DataGridScrollState.Fling:
            break;
        case DataGridScrollState.Programmatic:
            break;
    }
}
```

## Shrink Wrap Rows and Columns

When the grid's height or width is unbounded (infinite), it defaults to 300. Set `ShrinkWrapRows` to size the height to the rows and `ShrinkWrapColumns` to size the width to the columns.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       ShrinkWrapRows="True"
                       ShrinkWrapColumns="True" />
```

```csharp
dataGrid.ShrinkWrapRows = true;
dataGrid.ShrinkWrapColumns = true;
```

> **Note:** Shrink wrapping is considerably more expensive than a fixed size because every row or column must be measured. Use it only with a small number of rows and columns.

## Gotchas

- `ScrollingMode` cannot be switched at runtime.
- `Line` mode: no master-details, and unreliable with `QueryRowHeight` or `ColumnWidthMode`.
- Scrollbar visibility properties do nothing without scrollable content.
- Unbounded containers give a 300 size unless `ShrinkWrapRows`/`ShrinkWrapColumns` is set.
- `MakeVisible` does not scroll if the item is already visible.
