# Grid Events in TreeGrid

## Table of Contents
- [CellValueChanged](#cellvaluechanged)
- [CurrentCellDropDownSelectionChanged](#currentcelldropdownselectionchanged)
- [TreeGridLoaded](#treegridloaded)
- [Gotchas](#gotchas)

## CellValueChanged

`SfTreeGrid.CellValueChanged` fires when a cell value is edited and committed in a `TreeGridTextColumn`, `TreeGridNumericColumn`, `TreeGridDateColumn`, `TreeGridComboBoxColumn`, or `TreeGridCheckBoxColumn`. It also fires on direct interaction, such as a check box toggle.

The handler receives `TreeGridCurrentCellValueChangedEventArgs`:

* `TreeGridColumn`: The `TreeGridColumn` that contains the changed cell.
* `RowColumnIndex`: The `RowColumnIndex` of the changed cell.
* `RowData`: The data object of the row that contains the cell.
* `OldValue`: The value before the change.
* `NewValue`: The new value to be committed.

```xaml
<ContentPage.BindingContext>
    <local:EmployeeInfoViewModel x:Name="viewModel" />
</ContentPage.BindingContext>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       CellValueChanged="treeGrid_CellValueChanged"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children" />
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
EmployeeViewModel viewModel = new EmployeeViewModel();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.CellValueChanged += treeGrid_CellValueChanged;
this.Content = treeGrid;

private void treeGrid_CellValueChanged(object sender, TreeGridCurrentCellValueChangedEventArgs e)
{
    var column = e.TreeGridColumn;
    var oldValue = e.OldValue;
    var newValue = e.NewValue;
    var rowColumnIndex = e.RowColumnIndex;
    var rowData = e.RowData;

    System.Diagnostics.Debug.WriteLine($"{column?.MappingName}: {oldValue} -> {newValue}");
}
```

## CurrentCellDropDownSelectionChanged

`SfTreeGrid.CurrentCellDropDownSelectionChanged` fires when the selected item changes in the drop-down of a `TreeGridComboBoxColumn` or `TreeGridPickerColumn`.

The handler receives `CurrentCellDropDownSelectionChangedEventArgs`:

* `SelectedItem`: The item selected in the drop-down.
* `SelectedIndex`: The index of the selected item.
* `RowColumnIndex`: The `RowColumnIndex` of the cell whose selection changed.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       CurrentCellDropDownSelectionChanged="treeGrid_CurrentCellDropDownSelectionChanged"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children" />
```

```csharp
treeGrid.CurrentCellDropDownSelectionChanged += treeGrid_CurrentCellDropDownSelectionChanged;

private void treeGrid_CurrentCellDropDownSelectionChanged(object sender, CurrentCellDropDownSelectionChangedEventArgs e)
{
    var selectedItem = e.SelectedItem;
    var selectedIndex = e.SelectedIndex;
    var rowColumnIndex = e.RowColumnIndex;

    System.Diagnostics.Debug.WriteLine($"RowColumnIndex: {rowColumnIndex}, SelectedIndex: {selectedIndex}, SelectedItem: {selectedItem}");
}
```

## TreeGridLoaded

`TreeGridLoaded` fires once all components in the `SfTreeGrid` are initialized and rendered.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       TreeGridLoaded="treeGrid_TreeGridLoaded"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children" />
```

```csharp
treeGrid.TreeGridLoaded += treeGrid_TreeGridLoaded;

private void treeGrid_TreeGridLoaded(object? sender, EventArgs e)
{
    // Grid is initialized and rendered.
}
```

## Gotchas

- `CellValueChanged` applies to text, numeric, date, combo box, and check box columns; `CurrentCellDropDownSelectionChanged` applies to combo box and picker columns.
- `CellValueChanged` also fires on direct interaction such as a check box toggle, not only after an edit commit.
