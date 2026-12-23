# Selection in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Selection Unit](#selection-unit)
- [Current Cell Navigation](#current-cell-navigation)
- [Selection Modes](#selection-modes)
- [Disable Selection for Rows, Cells, and Columns](#disable-selection-for-rows-cells-and-columns)
- [Getting Selected Rows](#getting-selected-rows)
- [Getting Selected Cells](#getting-selected-cells)
- [CurrentCell and CurrentRow](#currentcell-and-currentrow)
- [Programmatic Selection](#programmatic-selection)
- [Programmatic Navigation](#programmatic-navigation)
- [Extended Selection](#extended-selection)
- [Keyboard Behavior](#keyboard-behavior)
- [Selection Behavior Properties](#selection-behavior-properties)
- [Clear Selection](#clear-selection)
- [Disable Focus for a Column](#disable-focus-for-a-column)
- [Disable Delete Key](#disable-delete-key)
- [Selection Events](#selection-events)
- [Customizing Selection Appearance](#customizing-selection-appearance)
- [Binding Selection Properties](#binding-selection-properties)
- [Customize Selection Behavior](#customize-selection-behavior)

## Overview

`SfTreeGrid` selects one or more rows or cells. `SelectionMode` determines how many items can be selected, and `SelectionUnit` determines whether selection is on rows or cells.

## Selection Unit

| Unit | Description |
|------|-------------|
| `Row` | Selects a row or group of rows. Tapping a cell selects the entire row. Default. |
| `Cell` | Selects a cell or group of cells. Tapping a cell selects only that cell. |

```xaml
<treeGrid:SfTreeGrid x:Name="treeGrid"
                     ItemsSource="{Binding PersonDetails}"
                     ChildPropertyName="Children"
                     NavigationMode="Cell"
                     SelectionUnit="Cell"
                     SelectionMode="Multiple">
</treeGrid:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
treeGrid.SelectionUnit = TreeGridSelectionUnit.Cell;
treeGrid.SelectionMode = TreeGridSelectionMode.Multiple;
this.Content = treeGrid;
```

> `SelectionUnit.Cell` requires `NavigationMode` to be `Cell`. An `InvalidOperationException` is thrown if you set `SelectionUnit` to `Cell` while `NavigationMode` is `Row`, or set `NavigationMode` to `Row` while `SelectionUnit` is not `Row`.

## Current Cell Navigation

`NavigationMode` (`TreeGridNavigationMode`) controls keyboard navigation:

- `Cell` (default) - navigates between cells of a row and between rows; the current cell border is displayed.
- `Row` - navigates only between rows; the current row highlight is displayed.

Turn keyboard navigation off with `AllowKeyboardNavigation = false`.

## Selection Modes

`TreeGridSelectionMode` applies to both row and cell selection.

| Mode | Description |
|------|-------------|
| `None` | Disables selection. Default. |
| `Single` | One row or cell. Previous selection is cleared when another is selected. |
| `Multiple` | More than one row or cell. Selection is kept when selecting more; tap a selected item again to deselect it. |
| `SingleDeselect` | One row or cell. Tap it again to deselect; selecting another clears the previous one. |
| `Extended` | Multiple rows or cells by dragging the mouse or using `Ctrl` and `Shift` modifiers. |

```xaml
<treeGrid:SfTreeGrid x:Name="treeGrid"
                     ItemsSource="{Binding PersonDetails}"
                     ChildPropertyName="Children"
                     SelectionMode="Multiple">
</treeGrid:SfTreeGrid>
```

```csharp
treeGrid.SelectionMode = TreeGridSelectionMode.Multiple;
```

When `SelectionMode` changes at runtime: `None` clears the selection, `Single` and `SingleDeselect` keep only one item, `Multiple` and `Extended` keep the selection as is.

### Choosing a mode

| Need | Setting |
|------|---------|
| No selection | `None` |
| One row | `SelectionUnit=Row`, `Single` |
| One cell | `SelectionUnit=Cell`, `NavigationMode=Cell`, `Single` |
| Several rows/cells by tapping | `Multiple` |
| Tap again to deselect, one item | `SingleDeselect` |
| Ranges via drag / Shift / Ctrl | `Extended` |

## Disable Selection for Rows, Cells, and Columns

Handle `CurrentCellActivating` and set `Cancel = true`. `TreeGridCurrentCellActivatingEventArgs` provides `OldRowColumnIndex` and `NewRowColumnIndex`.

```csharp
treeGrid.CurrentCellActivating += TreeGrid_CurrentCellActivating;

private void TreeGrid_CurrentCellActivating(object? sender, TreeGridCurrentCellActivatingEventArgs e)
{
    // Prevent the first column from becoming the current cell.
    if (e.NewRowColumnIndex.ColumnIndex == 0)
        e.Cancel = true;
}
```

## Getting Selected Rows

When `SelectionUnit` is `Row`:

- `SelectedIndex` - row index of `SelectedRow`; the first selected row in multiple selection.
- `SelectedRow` - underlying data object of the (first) selected row.
- `SelectedRows` - all selected records when multiple selection is enabled.
- `CurrentRow` - data object of the row that contains the current cell.

## Getting Selected Cells

When `SelectionUnit` is `Cell`, use `GetSelectedCells` and `GetSelectedCellInfo`. Both return an empty result (empty list or `null`) when `SelectionUnit` is not `Cell`.

```csharp
// One TreeGridCellInfo per selected cell
IList<TreeGridCellInfo> selectedCells = this.treeGrid.GetSelectedCells();

// Cell at the given row/column index (row index includes the header row); null if not a valid data cell
TreeGridCellInfo? cellInfo = this.treeGrid.GetSelectedCellInfo(new RowColumnIndex(2, 1));
```

## CurrentCell and CurrentRow

- `CurrentCell` gets or sets the `RowColumnIndex` of the cell with keyboard focus. It is not always a selected cell.
- `CurrentRow` holds the data of the row containing the current cell. In `Single` mode it equals `SelectedRow`. In `Multiple`, `SingleDeselect`, and `Extended`, `CurrentRow` is the most recently activated record while `SelectedRow` is the first selected record.

```csharp
private void TreeGrid_SelectionChanged(object sender, TreeGridSelectionChangedEventArgs e)
{
    var currentRow = this.treeGrid.CurrentRow;
}
```

## Programmatic Selection

### Using properties

```csharp
// Select using index
this.treeGrid.SelectedIndex = 3;

// Select using data object
this.treeGrid.SelectedRow = viewModel.PersonDetails[3];
```

### Multiple rows

```csharp
treeGrid.SelectedRows.Add(viewModel.PersonDetails[2]);
treeGrid.SelectedRows.Add(viewModel.PersonDetails[4]);
treeGrid.SelectedRows.Add(viewModel.PersonDetails[6]);
```

### Cells (SelectionUnit = Cell)

`SelectCell` selects one cell and makes it the current cell. `SelectCells` selects a range, useful for `Multiple` and `Extended`.

```csharp
this.treeGrid.SelectCell(this.treeGrid.GetRecordAtRowIndex(3), this.treeGrid.Columns[1]);

this.treeGrid.SelectCells(
    this.treeGrid.GetRecordAtRowIndex(3), this.treeGrid.Columns[1],
    this.treeGrid.GetRecordAtRowIndex(7), this.treeGrid.Columns[3]);
```

> `SelectCell` and `SelectCells` take effect only when `SelectionUnit` is `Cell`.

### Select all

`SelectAll()` selects all rows (Row unit) or all cells (Cell unit); `Ctrl+A` does the same. Call it after the grid loads.

```csharp
treeGrid.TreeGridLoaded += TreeGrid_TreeGridLoaded;

private void TreeGrid_TreeGridLoaded(object? sender, EventArgs e)
{
    treeGrid.SelectAll();
}
```

> `SelectAll` selects items only when `SelectionMode` is `Multiple`. It has no effect in `Extended` mode.

## Programmatic Navigation

- `MoveToNextCell` / `MoveToPreviousCell` - when `NavigationMode` is `Cell`.
- `MoveToNextRow` / `MoveToPreviousRow`.
- `MoveCurrentCellTo(RowColumnIndex, needToClearSelection = true)` - moves and scrolls into view.

```csharp
this.treeGrid.MoveCurrentCellTo(new RowColumnIndex(3, 2));
this.treeGrid.MoveToNextCell();
```

> `MoveCurrentCellTo` does nothing when `SelectionMode` is `None` or `NavigationMode` is `Row`.

## Extended Selection

`Extended` mode selects multiple rows or cells (depending on `SelectionUnit`) with keyboard modifiers or the mouse.

```xaml
<treeGrid:SfTreeGrid x:Name="treeGrid"
                     ItemsSource="{Binding PersonDetails}"
                     ChildPropertyName="Children"
                     NavigationMode="Cell"
                     SelectionUnit="Cell"
                     SelectionMode="Extended">
</treeGrid:SfTreeGrid>
```

```csharp
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
treeGrid.SelectionUnit = TreeGridSelectionUnit.Cell;
treeGrid.SelectionMode = TreeGridSelectionMode.Extended;
```

### Mouse interactions

| Interaction | Behavior |
|---|---|
| Click | Clears existing selection and selects the clicked row/cell, which becomes the anchor. |
| `Ctrl` + Click | Selects without clearing existing selection; clicking a selected item deselects it. |
| `Shift` + Click | Selects the range from the anchor to the clicked item and removes selection outside it. For cells the range is rectangular. |
| `Ctrl` + `Shift` + Click | Selects the range and keeps existing selection outside it. |
| Drag | Extends the selection from the anchor to the item under the pointer. Auto-scrolls at the top or bottom edge. |

> Pointer-based range selection and dragging are available for mouse input on Windows and macOS.

### Shift and Ctrl key combinations

Hold `Shift` with navigation keys to extend from the anchor (the current cell before navigation). Adding `Ctrl` jumps to the boundary first and extends up to it.

Supported: `Shift` + `Down/Up/Right/Left/Home/End/PageDown/PageUp`, and the same keys with `Shift` + `Ctrl`.

> When `SelectionUnit` is `Row`, `Shift` + `Up/Down` extends by rows. When `Cell`, the selection is a rectangular range.

### Limitations

- Drag selection with the mouse pointer is not supported on Android or iOS.
- Drag selection cannot be combined with row drag-and-drop. Set `AllowDraggingRow` to `false` to use drag-based selection.

## Keyboard Behavior

Works when `AllowKeyboardNavigation` is `true` and `SelectionMode` is not `None`.

| Key | Action |
|---|---|
| `Up` / `Down` | Move current cell or row by one row. |
| `Left` / `Right` | Move to previous/next column (`NavigationMode=Cell`); reversed for right-to-left. |
| `Enter` | Commits edit (if any) and moves down. |
| `PageUp` / `PageDown` | Move by one page. |
| `Home` / `End` | First/last cell of the current row. |
| `Ctrl`+`Home` / `Ctrl`+`End` | First cell of first row / last cell of last row. |
| `Ctrl`+`Up` / `Ctrl`+`Down` | First / last row. |
| `Ctrl`+`Left` / `Ctrl`+`Right` | Same as `Home` / `End`. |
| `Tab` / `Shift`+`Tab` | Next / previous cell. |
| `Space` | Selects current row or cell; deselects an already selected cell in `SingleDeselect`, `Multiple`, `Extended`. |
| `Ctrl`+`A` | Select all (subject to the `SelectAll` restriction). |
| `Delete` | Deletes selected records when `AllowDeleting` is `true` (default). |

## Selection Behavior Properties

| Property | Default | Description |
|---|---|---|
| `AllowSelectionOnPress` | `false` | Apply selection when the pointer is pressed rather than released. |
| `AllowSelectionOnSecondaryTap` | `false` | Apply selection on right click (Windows and macOS). |
| `AllowSelectionOnExpanderClick` | `true` | Apply selection when a node expander is tapped; when `false`, tapping only expands/collapses. |

```xaml
<treeGrid:SfTreeGrid x:Name="treeGrid"
                     SelectionMode="Single"
                     AllowSelectionOnPress="True"
                     AllowSelectionOnSecondaryTap="True"
                     AllowSelectionOnExpanderClick="False" />
```

## Clear Selection

Set `SelectionMode` to `None` or call `ClearSelection()` (clears both rows and cells).

```csharp
treeGrid.SelectionMode = TreeGridSelectionMode.None;
treeGrid.ClearSelection();
```

## Disable Focus for a Column

Set `TreeGridColumn.AllowFocus` to `false` to stop the current cell from focusing on that column.

```xaml
<treeGrid:SfTreeGrid x:Name="treeGrid"
                     SelectionMode="Single"
                     NavigationMode="Cell"
                     ItemsSource="{Binding PersonDetails}"
                     ChildPropertyName="Children">
    <treeGrid:SfTreeGrid.Columns>
        <treeGrid:TreeGridTextColumn MappingName="FirstName"
                                     AllowFocus="False"
                                     HeaderText="First Name" />
        <treeGrid:TreeGridTextColumn MappingName="LastName"
                                     HeaderText="Last Name" />
    </treeGrid:SfTreeGrid.Columns>
</treeGrid:SfTreeGrid>
```

## Disable Delete Key

```xaml
<treeGrid:SfTreeGrid SelectionMode="Single"
                     NavigationMode="Cell"
                     AllowDeleting="False"
                     ItemsSource="{Binding PersonDetails}"
                     ChildPropertyName="Children" />
```

## Selection Events

Raised for both row and cell selection.

### SelectionChanging

Raised before the selection changes. Set `Cancel` on `TreeGridSelectionChangingEventArgs` to cancel. `AddedRows` and `RemovedRows` hold the items about to be added or removed.

```csharp
treeGrid.SelectionChanging += TreeGrid_SelectionChanging;

private void TreeGrid_SelectionChanging(object sender, TreeGridSelectionChangingEventArgs e)
{
    e.Cancel = true;
}
```

### SelectionChanged

Raised after the selection changes. `TreeGridSelectionChangedEventArgs` has `AddedRows` and `RemovedRows`.

```csharp
treeGrid.SelectionChanged += TreeGrid_SelectionChanged;

private void TreeGrid_SelectionChanged(object sender, TreeGridSelectionChangedEventArgs e)
{
    if (e.AddedRows?.Count > 0)
    {
        var selectedItem = e.AddedRows[0];
    }
}
```

### CurrentCellActivating and CurrentCellActivated

`CurrentCellActivating` is raised before the current cell changes and can be canceled. `CurrentCellActivated` is raised after. Both provide `OldRowColumnIndex` and `NewRowColumnIndex`.

## Customizing Selection Appearance

### Selected row styling

```xaml
<treeGrid:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                     SelectionMode="Multiple">
    <treeGrid:SfTreeGrid.DefaultStyle>
        <treeGrid:TreeGridStyle SelectionBackground="#E3F2FD"
                                SelectedRowTextColor="Black"/>
    </treeGrid:SfTreeGrid.DefaultStyle>
</treeGrid:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.SelectionBackground = Color.FromArgb("#E3F2FD");
treeGrid.DefaultStyle.SelectedRowTextColor = Colors.Black;
```

### Current cell border

Use `CurrentCellStroke` and `CurrentCellBorderWidth`.

```xaml
<treeGrid:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                     SelectionUnit="Cell"
                     SelectionMode="Extended">
    <treeGrid:SfTreeGrid.DefaultStyle>
        <treeGrid:TreeGridStyle CurrentCellStroke="Black"
                                CurrentCellBorderWidth="3"/>
    </treeGrid:SfTreeGrid.DefaultStyle>
</treeGrid:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.CurrentCellStroke = Colors.Black;
treeGrid.DefaultStyle.CurrentCellBorderWidth = 3;
```

### Current row highlight

When `SelectionMode` is `Multiple` and `NavigationMode` is `Row`, customize the highlight with `CurrentRowHighlightColor`.

```xaml
<treeGrid:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                     SelectionUnit="Row"
                     NavigationMode="Row"
                     SelectionMode="Multiple">
    <treeGrid:SfTreeGrid.DefaultStyle>
        <treeGrid:TreeGridStyle CurrentRowHighlightColor="Red"/>
    </treeGrid:SfTreeGrid.DefaultStyle>
</treeGrid:SfTreeGrid>
```

## Binding Selection Properties

```xaml
<treeGrid:SfTreeGrid ItemsSource="{Binding PersonDetails}"
                     SelectedIndex="{Binding TreeGridSelectedIndex}"
                     SelectedRow="{Binding TreeGridSelectedRow}" />
```

```csharp
public class ViewModel : INotifyPropertyChanged
{
    private int treeGridSelectedIndex;
    private object treeGridSelectedRow;

    public int TreeGridSelectedIndex
    {
        get => treeGridSelectedIndex;
        set
        {
            treeGridSelectedIndex = value;
            RaisePropertyChanged(nameof(TreeGridSelectedIndex));
        }
    }

    public object TreeGridSelectedRow
    {
        get => treeGridSelectedRow;
        set
        {
            treeGridSelectedRow = value;
            RaisePropertyChanged(nameof(TreeGridSelectedRow));
        }
    }

    public ViewModel()
    {
        TreeGridSelectedIndex = 2;
        TreeGridSelectedRow = PersonDetails[5];
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    private void RaisePropertyChanged(string propertyName)
    {
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
    }
}
```

## Customize Selection Behavior

Selection and keyboard handling are done by `SfTreeGrid.SelectionController` (`TreeGridSelectionController`). Derive from `TreeGridRowSelectionController` (Row unit) or `TreeGridCellSelectionController` (Cell unit), override the behavior, and assign it. This example disables `Enter` navigation:

```csharp
public class CustomRowSelectionController : TreeGridRowSelectionController
{
    public CustomRowSelectionController(SfTreeGrid treeGrid) : base(treeGrid)
    {
    }

    protected override void ProcessKeyDown(KeyEventArgs args, bool isCtrlKeyPressed, bool isShiftKeyPressed)
    {
        if (args.Key == KeyboardKey.Enter)
            return;

        base.ProcessKeyDown(args, isCtrlKeyPressed, isShiftKeyPressed);
    }
}

treeGrid.SelectionController = new CustomRowSelectionController(treeGrid);
```
