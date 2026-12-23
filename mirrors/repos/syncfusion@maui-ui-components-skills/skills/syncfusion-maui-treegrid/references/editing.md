# Editing in TreeGrid

## Table of Contents
- [Enable Editing](#enable-editing)
- [Column Editing](#column-editing)
- [Enter Edit Mode](#enter-edit-mode)
- [Editor Selection Behavior](#editor-selection-behavior)
- [Lost Focus Behavior](#lost-focus-behavior)
- [Keyboard Support](#keyboard-support)
- [IEditableObject Support](#ieditableobject-support)
- [Editing Events](#editing-events)
- [Programmatic Editing](#programmatic-editing)
- [Public API Summary](#public-api-summary)
- [Gotchas](#gotchas)

## Enable Editing

Set `SfTreeGrid.AllowEditing` to `true` to edit cell values. The default is `false`. Editing works at the cell level, so `SfTreeGrid.NavigationMode` must be `Cell` (the default) and `SfTreeGrid.SelectionMode` must be any value other than `None`.

```xaml
<ContentPage.BindingContext>
    <local:EmployeeInfoViewModel x:Name="viewModel" />
</ContentPage.BindingContext>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       SelectionMode="Single"
                       NavigationMode="Cell" />
```

```csharp
EmployeeInfoViewModel viewModel = new EmployeeInfoViewModel();
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowEditing = true;
treeGrid.SelectionMode = TreeGridSelectionMode.Single;
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
this.Content = treeGrid;
```

## Column Editing

Set `TreeGridColumn.AllowEditing` to enable or disable editing for one column. Until it is set explicitly, the column uses the `SfTreeGrid.AllowEditing` value.

Editable column types:

* `TreeGridTextColumn`
* `TreeGridNumericColumn`
* `TreeGridDateColumn`
* `TreeGridComboBoxColumn`
* `TreeGridPickerColumn`
* `TreeGridTemplateColumn`

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AutoGenerateColumnsMode="None"
                       AllowEditing="True"
                       SelectionMode="Single"
                       NavigationMode="Cell">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn MappingName="FirstName"
                                       HeaderText="First Name"
                                       AllowEditing="True" />
        <syncfusion:TreeGridNumericColumn MappingName="EmployeeID"
                                          HeaderText="Employee ID"
                                          AllowEditing="False" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.AllowEditing = true;
treeGrid.SelectionMode = TreeGridSelectionMode.Single;
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;

treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "FirstName",
    HeaderText = "First Name",
    AllowEditing = true
});
treeGrid.Columns.Add(new TreeGridNumericColumn()
{
    MappingName = "EmployeeID",
    HeaderText = "Employee ID",
    AllowEditing = false
});
```

> **Note:** `TreeGridColumn.AllowEditing` takes priority over `SfTreeGrid.AllowEditing`.

> **Note:** For `TreeGridCheckBoxColumn`, setting `AllowEditing` to `false` makes the check box read-only, and user interaction does not update the underlying data source.

## Enter Edit Mode

Edit mode starts when the user taps or double-taps the current cell. `SfTreeGrid.EditTapAction` (type `TreeGridTapAction`) controls the gesture:

* `TreeGridTapAction.OnTap` – Enters edit mode on a single tap.
* `TreeGridTapAction.OnDoubleTap` – Enters edit mode on a double tap. This is the default.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       EditTapAction="OnTap"
                       SelectionMode="Single"
                       NavigationMode="Cell" />
```

```csharp
treeGrid.AllowEditing = true;
treeGrid.EditTapAction = TreeGridTapAction.OnTap; // For double tap, use TreeGridTapAction.OnDoubleTap
treeGrid.SelectionMode = TreeGridSelectionMode.Single;
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
```

## Editor Selection Behavior

`SfTreeGrid.EditorSelectionBehavior` controls how text is selected when a cell enters edit mode. Values of `TreeGridEditorSelectionBehavior`:

* `SelectAll` – Selects the entire text in the editor. This is the default.
* `MoveLast` – Moves the cursor to the end of the text without selecting it.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       EditorSelectionBehavior="MoveLast"
                       SelectionMode="Single"
                       NavigationMode="Cell" />
```

```csharp
treeGrid.AllowEditing = true;
treeGrid.EditorSelectionBehavior = TreeGridEditorSelectionBehavior.MoveLast;
treeGrid.SelectionMode = TreeGridSelectionMode.Single;
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
```

## Lost Focus Behavior

`SfTreeGrid.LostFocusBehavior` determines what happens when the editor loses focus. Values of `TreeGridLostFocusBehavior`:

* `Default` – Edit mode is kept. The edit ends when the user presses `Enter` or `Escape`, or changes the current cell. This is the default.
* `EndEditCurrentCell` – Edit mode ends and the edited value is committed when the editor loses focus.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       LostFocusBehavior="EndEditCurrentCell"
                       SelectionMode="Single"
                       NavigationMode="Cell" />
```

```csharp
treeGrid.AllowEditing = true;
treeGrid.LostFocusBehavior = TreeGridLostFocusBehavior.EndEditCurrentCell;
treeGrid.SelectionMode = TreeGridSelectionMode.Single;
treeGrid.NavigationMode = TreeGridNavigationMode.Cell;
```

> **Note:** `LostFocusBehavior` is applied by `TreeGridTextColumn` and `TreeGridNumericColumn`. Other column types end editing through key actions, a current cell change, or programmatic methods.

## Keyboard Support

| Key | Action |
|---|---|
| `F2` | Enters edit mode on the current cell. |
| `Enter` | Commits the edit and moves to the next row. |
| `Escape` | Cancels the edit and restores the old value. |
| `Tab` / `Shift+Tab` | Moves to the next or previous cell. |

> **Note:** Keyboard actions require `SfTreeGrid.AllowKeyboardNavigation` to be enabled and `SelectionMode` to be a value other than `None`. While a `TreeGridComboBoxColumn` cell is being edited, `Enter` ends the edit and moves to the next column.

## IEditableObject Support

When the data object implements `IEditableObject`, the TreeGrid calls its methods during editing:

* `BeginEdit` – Called when the item enters an edit transaction.
* `EndEdit` – Called when the edit is committed.
* `CancelEdit` – Called when the edit is canceled, so the item can restore its original values.

```csharp
using System.ComponentModel;

public class EmployeeInfo : INotifyPropertyChanged, IEditableObject
{
    private string? name;
    private string? backupName;

    public string? Name
    {
        get => name;
        set { name = value; PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Name))); }
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    public void BeginEdit() => backupName = name;

    public void CancelEdit() => Name = backupName;

    public void EndEdit() => backupName = null;
}
```

`TreeGridView` exposes the transaction state through `IsEditingItem`, `CurrentEditItem`, and `CanCancelEdit`. `CanCancelEdit` is `true` only when the edited item implements `IEditableObject`.

## Editing Events

### CurrentCellBeginEdit

`SfTreeGrid.CurrentCellBeginEdit` occurs when the current cell enters edit mode. `TreeGridCurrentCellBeginEditEventArgs` members:

* `Cancel` – Set to `true` to stop the cell from entering edit mode.
* `RowColumnIndex` – Row and column index of the cell being edited.
* `Column` – The `TreeGridColumn` of the cell being edited.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       CurrentCellBeginEdit="treeGrid_CurrentCellBeginEdit" />
```

```csharp
treeGrid.CurrentCellBeginEdit += treeGrid_CurrentCellBeginEdit;

private void treeGrid_CurrentCellBeginEdit(object? sender, TreeGridCurrentCellBeginEditEventArgs e)
{
    // Prevent editing of the EmployeeID column.
    if (e.Column != null && e.Column.MappingName == "EmployeeID")
        e.Cancel = true;
}
```

### CurrentCellEndEdit

`SfTreeGrid.CurrentCellEndEdit` occurs when the current cell exits edit mode. `TreeGridCurrentCellEndEditEventArgs` members:

* `Cancel` – Set to `true` to skip committing the value; the data is rolled back to the old value.
* `RowColumnIndex` – Row and column index of the cell.
* `OldValue` – Value before editing.
* `NewValue` – The edited value.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       CurrentCellEndEdit="treeGrid_CurrentCellEndEdit" />
```

```csharp
treeGrid.CurrentCellEndEdit += treeGrid_CurrentCellEndEdit;

private void treeGrid_CurrentCellEndEdit(object? sender, TreeGridCurrentCellEndEditEventArgs e)
{
    // Discard empty values.
    if (e.NewValue == null || string.IsNullOrWhiteSpace(e.NewValue.ToString()))
        e.Cancel = true;
}
```

`SfTreeGrid.CellValueChanged` and `SfTreeGrid.CurrentCellDropDownSelectionChanged` also fire during editing; see the API summary.

## Programmatic Editing

### Begin editing

Call `SfTreeGrid.BeginEdit(rowIndex, columnIndex)` to move the current cell and enter edit mode.

```csharp
treeGrid.TreeGridLoaded += (s, e) =>
{
    // Edit the cell at the 2nd row and 2nd column.
    treeGrid.BeginEdit(2, 2);
};
```

### End editing

`SfTreeGrid.EndEdit()` commits the edited value of the current cell and exits edit mode.

```csharp
treeGrid.EndEdit();
```

### Cancel editing

`SfTreeGrid.CancelEdit()` exits edit mode without committing; the data is rolled back to the old value.

```csharp
treeGrid.CancelEdit();
```

## Public API Summary

| API | Type | Description |
|---|---|---|
| `SfTreeGrid.AllowEditing` | Property | Enables editing. Default `false`. |
| `TreeGridColumn.AllowEditing` | Property | Enables or disables editing for a column. Takes priority over the grid value. |
| `SfTreeGrid.EditTapAction` | Property | Gesture that begins editing (`TreeGridTapAction`). Default `OnDoubleTap`. |
| `SfTreeGrid.EditorSelectionBehavior` | Property | Text selection when editing begins (`TreeGridEditorSelectionBehavior`). Default `SelectAll`. |
| `SfTreeGrid.LostFocusBehavior` | Property | Behavior when the editor loses focus (`TreeGridLostFocusBehavior`). Default `Default`. |
| `SfTreeGrid.BeginEdit(int, int)` | Method | Begins editing the cell at the given row and column index. |
| `SfTreeGrid.EndEdit()` | Method | Commits and ends editing. |
| `SfTreeGrid.CancelEdit()` | Method | Cancels editing. |
| `SfTreeGrid.CurrentCellBeginEdit` | Event | Occurs before a cell enters edit mode (`TreeGridCurrentCellBeginEditEventArgs`). |
| `SfTreeGrid.CurrentCellEndEdit` | Event | Occurs when a cell exits edit mode (`TreeGridCurrentCellEndEditEventArgs`). |
| `SfTreeGrid.CellValueChanged` | Event | Occurs when a cell value changes (`TreeGridCurrentCellValueChangedEventArgs`). |
| `SfTreeGrid.CurrentCellDropDownSelectionChanged` | Event | Occurs when a combo box drop-down selection changes (`CurrentCellDropDownSelectionChangedEventArgs`). |
| `TreeGridTapAction` | Enum | `OnTap`, `OnDoubleTap`. |
| `TreeGridEditorSelectionBehavior` | Enum | `SelectAll`, `MoveLast`. |
| `TreeGridLostFocusBehavior` | Enum | `EndEditCurrentCell`, `Default`. |
| `TreeGridView.IsEditingItem`, `CurrentEditItem`, `CanCancelEdit` | Properties | State of the `IEditableObject` edit transaction. |

## Gotchas

- Editing needs `NavigationMode = Cell` and `SelectionMode` other than `None`.
- `TreeGridColumn.AllowEditing` overrides the grid-level value.
- `BeginEdit` has no effect when `AllowEditing` is `false`, when `NavigationMode` is `Row`, when a cell is already being edited, or when the row index is the header row (index 0 or less) or not visible.
- `LostFocusBehavior` applies only to `TreeGridTextColumn` and `TreeGridNumericColumn`.
- Keyboard actions need `AllowKeyboardNavigation` enabled.
- `CanCancelEdit` is `true` only when the item implements `IEditableObject`.
