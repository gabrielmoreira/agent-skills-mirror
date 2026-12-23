# Selection

## Table of Contents
- [Selection Unit](#selection-unit)
- [Selection Modes](#selection-modes)
- [Navigation Mode](#navigation-mode)
- [Disable Selection for Rows, Cells or Columns](#disable-selection-for-rows-cells-or-columns)
- [Get Selected Rows](#get-selected-rows)
- [Get Selected Cells](#get-selected-cells)
- [Programmatic Selection](#programmatic-selection)
- [Programmatic Navigation](#programmatic-navigation)
- [Move Current Cell](#move-current-cell)
- [Clear Selection](#clear-selection)
- [Column Selection](#column-selection)
- [Extended Selection](#extended-selection)
- [Selection Behavior (Mouse)](#selection-behavior-mouse)
- [Keyboard Behavior](#keyboard-behavior)
- [Disable Focus, Delete Key and Keyboard Navigation](#disable-focus-delete-key-and-keyboard-navigation)
- [Selection Events](#selection-events)
- [Customize Selection Behavior](#customize-selection-behavior)
- [Selection Appearance](#selection-appearance)
- [Bind Selection Properties](#bind-selection-properties)
- [Gotchas](#gotchas)

## Selection Unit

`SelectionUnit` (`DataGridSelectionUnit`) decides what a tap selects:

- `Row` - Selects a specific row or group of rows. Tapping a cell selects the entire row. Default.
- `Cell` - Selects a specific cell or group of cells. Tapping a cell selects only that cell.
- `Any` - Selects rows and cells. Tapping the row header selects the entire row. Tapping a cell selects only that cell.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       NavigationMode="Cell"
                       SelectionUnit="Cell"
                       SelectionMode="Multiple" />
```

```csharp
SfDataGrid dataGrid = new SfDataGrid();
dataGrid.ItemsSource = viewModel.Orders;
dataGrid.SelectionUnit = DataGridSelectionUnit.Cell;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
dataGrid.SelectionMode = DataGridSelectionMode.Multiple;
this.Content = dataGrid;
```

> **Note:** You cannot use `NavigationMode.Row` when `SelectionUnit` is `Cell` or `Any`. Use `NavigationMode.Cell`.

## Selection Modes

```xaml
<syncfusion:SfDataGrid SelectionMode="None" />  <!-- Default -->
<syncfusion:SfDataGrid SelectionMode="Single" />
<syncfusion:SfDataGrid SelectionMode="Multiple" />
<syncfusion:SfDataGrid SelectionMode="SingleDeselect" />
<syncfusion:SfDataGrid SelectionMode="Extended" />
```

- `None` - Disables selection entirely. Default.
- `Single` - Selects a single row. The previous selection is cleared when a different row or cell is selected.
- `Multiple` - Selects more than one row. Selection is not cleared when selecting more rows or cells. Tap a selected row or cell again to deselect it.
- `SingleDeselect` - Selects a single row or cell. Tap it again to deselect. The previous selection is cleared when another is selected.
- `Extended` - Selects multiple rows or cells by dragging the mouse or using the `Ctrl` and `Shift` modifiers. See [Extended Selection](#extended-selection).

## Navigation Mode

`NavigationMode` (`DataGridNavigationMode`) controls keyboard navigation through cells and rows.

```xaml
<syncfusion:SfDataGrid NavigationMode="Cell" />
<syncfusion:SfDataGrid NavigationMode="Row" />
```

- `Cell` - Navigate between cells in a row and between rows. Required for editing.
- `Row` - Navigate only between rows.

## Disable Selection for Rows, Cells or Columns

Handle the `CurrentCellActivating` event to block selection in a particular row, cell or column.

## Get Selected Rows

Available when `SelectionMode` is `Single`, `Multiple` or `SingleDeselect`.

- `SelectedRow` - Data object of the selected row. With multiple selection, the first selected row.
- `SelectedIndex` - Row index of `SelectedRow`. With multiple selection, the index of the first selected row.
- `CurrentRow` - Data object of the most recently selected row. With `Single`, it equals `SelectedRow`. With `Multiple` or `SingleDeselect`, read it in `SelectionChanged`.
- `SelectedRows` - All selected records when multiple selection is enabled.

```csharp
var selectedOrder = dataGrid.SelectedRow as OrderInfo;
var selectedOrders = dataGrid.SelectedRows.Cast<OrderInfo>().ToList();
int selectedIndex = dataGrid.SelectedIndex;
```

## Get Selected Cells

Use these when `SelectionUnit` is `Cell` or `Any`.

```csharp
// Details of all selected cells
var selectedCells = this.dataGrid.GetSelectedCells();

// Details of the cell at the given row and column index
var selectedCellInfo = this.dataGrid.GetSelectedCellInfo(new RowColumnIndex(1, 2));
```

## Programmatic Selection

### Using properties

With `SelectionMode` other than `None`, set `SelectedIndex` or `SelectedRow`. With `Multiple`, add data objects to `SelectedRows`.

```csharp
// Select by index
this.dataGrid.SelectedIndex = 3;

// Select by item
this.dataGrid.SelectedRow = new ViewModel().Orders[3];

// Multiple selection
var viewModel = new ViewModel();
dataGrid.SelectedRows.Add(viewModel.Orders[4]);
dataGrid.SelectedRows.Add(viewModel.Orders[6]);
```

### Using cell methods

```csharp
// Select the cell at the given row data and column
this.dataGrid.SelectCell(this.dataGrid.GetRecordAtRowIndex(3), this.dataGrid.Columns[1]);

// Select a range of cells (useful when SelectionMode is Multiple)
this.dataGrid.SelectCells(this.dataGrid.GetRecordAtRowIndex(3), this.dataGrid.Columns[1],
                          this.dataGrid.GetRecordAtRowIndex(7), this.dataGrid.Columns[3]);
```

### Select all rows

```csharp
DataGrid.DataGridLoaded += (s, e) => DataGrid.SelectAll();
```

## Programmatic Navigation

Navigate relative to the current cell without keys:

- `MoveToNextCell()` - Next cell (`NavigationMode` = `Cell`).
- `MoveToPreviousCell()` - Previous cell (`NavigationMode` = `Cell`).
- `MoveToNextRow()` - Next row. Moves the current cell for `Cell`, the current row for `Row`.
- `MoveToPreviousRow()` - Previous row. Moves the current cell for `Cell`, the current row for `Row`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       SelectionUnit="Cell"
                       NavigationMode="Cell" />
```

```csharp
this.dataGrid.MoveToNextCell();
this.dataGrid.MoveToPreviousCell();
this.dataGrid.MoveToNextRow();
this.dataGrid.MoveToPreviousRow();
```

## Move Current Cell

Move `CurrentCell` to a `RowColumnIndex` with `MoveCurrentCellTo(RowColumnIndex, bool)`. Not applicable when `SelectionMode` is `None` or `NavigationMode` is `Row`.

```csharp
dataGrid.MoveCurrentCellTo(new RowColumnIndex(3, 1), false);
```

## Clear Selection

```csharp
// Either set SelectionMode to None
dataGrid.SelectionMode = Syncfusion.Maui.DataGrid.DataGridSelectionMode.None;

// Or clear explicitly
dataGrid.ClearSelection();
dataGrid.SelectedRows.Clear();
```

## Column Selection

`AllowColumnSelection` selects columns by tapping the column header cell. It works only when `SelectionMode` is `Multiple`, `SelectionUnit` is `Cell` and `NavigationMode` is `Cell`.

```xaml
<syncfusion:SfDataGrid SelectionMode="Multiple"
                       NavigationMode="Cell"
                       SelectionUnit="Cell"
                       AllowColumnSelection="True"
                       AutoGenerateColumnsMode="None"
                       ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer" />
        <syncfusion:DataGridTextColumn MappingName="ShipCity" HeaderText="Ship City" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

> **Note:** When `SortingGestureType` is `Tap`, column selection applies only on double-tap of the column header, so sorting and column selection do not conflict.

## Extended Selection

Set `SelectionMode="Extended"` to select multiple rows or cells by dragging the mouse or clicking with `Ctrl`/`Shift`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       SelectionUnit="Cell"
                       NavigationMode="Cell"
                       SelectionMode="Extended"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.SelectionUnit = DataGridSelectionUnit.Cell;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
dataGrid.SelectionMode = DataGridSelectionMode.Extended;
```

With `Extended`, the navigation keys combined with `Shift` select every row or cell between the pressed (anchor) cell and the current cell. The current cell is the anchor before navigation begins. Supported combinations: `Shift` or `Shift+Ctrl` with `DownArrow`, `UpArrow`, `RightArrow`, `LeftArrow`, `Home`, `End`, `PageDown`, `PageUp`.

**Limitations:**
- Mouse drag selection is not supported on Android or iOS.
- Drag selection cannot be combined with PullToRefresh, Swiping or row drag-and-drop. Disable those to use drag selection.

## Selection Behavior (Mouse)

Select on mouse-down instead of mouse-up with `AllowSelectionOnPress`:

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       SelectionUnit="Row"
                       NavigationMode="Cell"
                       AllowSelectionOnPress="True" />
```

Right-click interaction without changing the selection with `AllowSelectionOnSecondaryTap`:

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Multiple"
                       SelectionUnit="Row"
                       AllowSelectionOnSecondaryTap="False" />
```

```csharp
dataGrid.AllowSelectionOnPress = true;
dataGrid.AllowSelectionOnSecondaryTap = false;
```

## Keyboard Behavior

Navigation keys do nothing at a boundary (for example `UpArrow` in the first row).

| Key | Behavior |
|---|---|
| `DownArrow` / `UpArrow` | Moves the current cell to the row below / above. |
| `LeftArrow` / `RightArrow` | Moves the current cell to the previous / next cell. |
| `Home` / `Ctrl+LeftArrow` | First cell of the current row. |
| `End` / `Ctrl+RightArrow` | Last cell of the current row. |
| `PageDown` / `PageUp` | Scrolls to the next / previous set of rows (including the partially displayed row). The current cell moves to the last / first row. |
| `Tab` | Next cell. At the last cell of a row, moves to the first cell of the next row. At the last cell of the last row, focus moves to the next control in the parent's tab order. |
| `Shift+Tab` | Previous cell. At the first cell of a row, moves to the last cell of the previous row. At the first cell of the first row, focus moves to the previous control in the tab order. |
| `Ctrl+DownArrow` / `Ctrl+UpArrow` | Current column of the last / first row. |
| `Ctrl+Home` | First cell of the first row. |
| `Ctrl+End` | Last cell of the last row. |
| `Enter` | If the current cell is in edit mode, commits and moves to the cell below. In the last row, commits only and stays. |
| `Ctrl+A` | Selects all rows or cells. |
| `Delete` | Deletes the selected rows. |

## Disable Focus, Delete Key and Keyboard Navigation

Disable current cell focus for one column with `DataGridColumn.AllowFocus`:

```xaml
<syncfusion:SfDataGrid SelectionMode="Single" NavigationMode="Cell" ColumnWidthMode="Auto"
                       ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" Format="D"
                                       AllowFocus="False" HeaderText="Order ID" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

By default, pressing `Delete` deletes the selected rows. Disable with `AllowDeleting`:

```xaml
<syncfusion:SfDataGrid SelectionMode="Single" NavigationMode="Cell"
                       AllowDeleting="False" ItemsSource="{Binding Orders}" />
```

Keyboard navigation is on by default. Disable with `AllowKeyboardNavigation`:

```xaml
<syncfusion:SfDataGrid SelectionMode="Single" NavigationMode="Cell"
                       AllowKeyboardNavigation="False" ItemsSource="{Binding Orders}" />
```

## Selection Events

- `SelectionChanging` - Raised before a row is selected. Set `Cancel` on `DataGridSelectionChangingEventArgs` to cancel.
- `SelectionChanged` - Raised after a row is selected (`DataGridSelectionChangedEventArgs`).

Both event args expose `AddedRows` (data objects added to the selection) and `RemovedRows` (data objects removed).

```csharp
this.dataGrid.SelectionChanging += DataGrid_SelectionChanging;
this.dataGrid.SelectionChanged += DataGrid_SelectionChanged;

private void DataGrid_SelectionChanging(object sender, DataGridSelectionChangingEventArgs e)
{
    foreach (var item in e.AddedRows)
    {
        if (item is OrderInfo order && order.IsLocked)
        {
            e.Cancel = true;
            return;
        }
    }
}

private void DataGrid_SelectionChanged(object sender, DataGridSelectionChangedEventArgs e)
{
    var selectedItem = e.AddedRows[0];
}
```

## Customize Selection Behavior

Inherit `DataGridRowSelectionController`, override its methods and assign an instance to `SfDataGrid.SelectionController`.

### Enter key moves like Tab

```csharp
dataGrid.SelectionController = new CustomRowSelectionController(this.dataGrid);

public class CustomRowSelectionController : DataGridRowSelectionController
{
    public CustomRowSelectionController(SfDataGrid dataGrid) : base(dataGrid) { }

    protected override void ProcessKeyDown(KeyEventArgs args, bool isCtrlKeyPressed, bool isShiftKeyPressed)
    {
        if (args.Key == KeyboardKey.Enter)
        {
            var tabArgs = new KeyEventArgs(KeyboardKey.Tab) { Handled = false };
            base.ProcessKeyDown(tabArgs, isCtrlKeyPressed, isShiftKeyPressed);
        }
        else
        {
            base.ProcessKeyDown(args, isCtrlKeyPressed, isShiftKeyPressed);
        }
    }
}
```

### Disable the Enter key behavior

```csharp
protected override void ProcessKeyDown(KeyEventArgs args, bool isCtrlKeyPressed, bool isShiftKeyPressed)
{
    if (args.Key == KeyboardKey.Enter)
    {
        args.Handled = false;
        return;
    }
    base.ProcessKeyDown(args, isCtrlKeyPressed, isShiftKeyPressed);
}
```

## Selection Appearance

Set these on `SfDataGrid.DefaultStyle` (`DataGridStyle`):

- `SelectionBackground`, `SelectedRowTextColor` - Selected row background and text color.
- `CurrentCellBorderColor`, `CurrentCellBorderWidth` - Border of the cell with keyboard focus (distinct from selected row styling).
- `CurrentRowHighlightColor` - Highlight of the current row. Applies when `SelectionMode` is `Multiple` and `NavigationMode` is `Row`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" SelectionMode="Multiple">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle SelectedRowTextColor="Black"
                                  SelectionBackground="#E3F2FD"
                                  CurrentCellBorderColor="Black"
                                  CurrentCellBorderWidth="4" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>

<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" SelectionMode="Multiple"
                       SelectionUnit="Row" NavigationMode="Row">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle CurrentRowHighlightColor="Red" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.DefaultStyle.SelectedRowTextColor = Colors.Black;
dataGrid.DefaultStyle.SelectionBackground = Color.FromArgb("#E3F2FD");
dataGrid.DefaultStyle.CurrentCellBorderColor = Colors.Black;
dataGrid.DefaultStyle.CurrentCellBorderWidth = 4;
```

## Bind Selection Properties

Bind `SelectedIndex` and `SelectedRow` to view model properties.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       SelectedIndex="{Binding DataGridSelectedIndex}"
                       SelectedRow="{Binding DataGridSelectedRow}" />
```

```csharp
public class ViewModel : INotifyPropertyChanged
{
    private int dataGridSelectedIndex;
    private object dataGridSelectedRow;

    public int DataGridSelectedIndex
    {
        get => dataGridSelectedIndex;
        set { dataGridSelectedIndex = value; RaisePropertyChanged(nameof(DataGridSelectedIndex)); }
    }

    public object DataGridSelectedRow
    {
        get => dataGridSelectedRow;
        set { dataGridSelectedRow = value; RaisePropertyChanged(nameof(DataGridSelectedRow)); }
    }

    public ViewModel()
    {
        DataGridSelectedIndex = 2;
        DataGridSelectedRow = Orders[5];
    }

    public event PropertyChangedEventHandler PropertyChanged;
    private void RaisePropertyChanged(string name) =>
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}
```

## Gotchas

- `SelectionMode` defaults to `None`: set a mode before selection works.
- `NavigationMode.Row` is invalid with `SelectionUnit` `Cell` or `Any`.
- `MoveCurrentCellTo` does nothing when `SelectionMode` is `None` or `NavigationMode` is `Row`.
- `AllowColumnSelection` needs `Multiple` + `SelectionUnit.Cell` + `NavigationMode.Cell`.
- `SelectionChanging` with `Cancel = true` blocks every selection change.
- Extended drag selection is unsupported on Android/iOS and conflicts with PullToRefresh, Swiping and row drag-and-drop.

## Next Steps

- Read [editing.md](editing.md) for cell editing
- Read [sorting-filtering.md](sorting-filtering.md) for data operations
- Read [clipboard-operations.md](clipboard-operations.md) for copy, cut and paste
