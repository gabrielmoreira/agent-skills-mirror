# Editing

## Table of Contents
- [Enable Editing](#enable-editing)
- [Column-Level Editing](#column-level-editing)
- [Edit Modes](#edit-modes)
  - [Edit Tap Action](#edit-tap-action)
  - [Lost Focus Behavior](#lost-focus-behavior)
  - [Editor Selection Behavior](#editor-selection-behavior)
- [Full Row Editing](#full-row-editing)
- [IEditableObject Support](#ieditableobject-support)
- [Editing Events](#editing-events)
- [Programmatic Editing](#programmatic-editing)
- [Common Editing Patterns](#Common-Editing-Patterns)
- [Undo and Redo](#undo-and-redo)
- [Troubleshooting](#troubleshooting)

## Enable Editing

To enable cell editing in the DataGrid, three properties must be configured:

```xaml
<syncfusion:SfDataGrid AllowEditing="True"
                       NavigationMode="Cell"
                       SelectionMode="Single"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.NavigationMode = NavigationMode.Cell;
dataGrid.SelectionMode = SelectionMode.Single; // Or Multiple
```

**Required Settings:**
1. `AllowEditing="True"` - Enables editing functionality
2. `NavigationMode="Cell"` - Must be Cell (not Row)
3. `SelectionMode` - Must NOT be None (use Single, Multiple, or SingleDeselect)

## Column-Level Editing

Control editing for specific columns. Editable column types: `DataGridTextColumn`, `DataGridNumericColumn`, `DataGridDateColumn`, `DataGridPickerColumn`, `DataGridComboBoxColumn`.

```xaml
<syncfusion:SfDataGrid AllowEditing="True">
    <syncfusion:SfDataGrid.Columns>
        <!-- Read-only column -->
        <syncfusion:DataGridNumericColumn MappingName="OrderID"
                                          AllowEditing="False" />
        
        <!-- Editable column -->
        <syncfusion:DataGridTextColumn MappingName="CustomerID"
                                       AllowEditing="True" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

**Note:** `DataGridColumn.AllowEditing` takes priority over `SfDataGrid.AllowEditing`.

## Full Row Editing

By default the grid edits one cell at a time. Set `SfDataGrid.AllowFullRowEditing` to `true` to edit all cells in a row (editing support must be enabled).

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AllowEditing="True"
                       AllowFullRowEditing="True"
                       SelectionMode="Multiple"
                       NavigationMode="Cell"
                       ItemsSource="{Binding Orders}"/>
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.AllowFullRowEditing = true;
dataGrid.SelectionMode = DataGridSelectionMode.Multiple;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
```

## IEditableObject Support

Implement `IEditableObject` on the data object to commit or roll back changes at row level. Row changes are committed only when the user taps the next row.

- `BeginEdit` - called when cells in a row enter edit mode.
- `CancelEdit` - called on cancel; discard changes since the last `BeginEdit`.
- `EndEdit` - called when moving to the next row; commit changes since the last `BeginEdit`.

```csharp
public class OrderInfo : INotifyPropertyChanged, IEditableObject
{
    private Dictionary<string, object> storedValues;

    public void BeginEdit() => this.storedValues = this.BackUp();

    public void CancelEdit()
    {
        if (this.storedValues == null)
            return;

        foreach (var item in this.storedValues)
        {
            var itemProperties = this.GetType().GetTypeInfo().DeclaredProperties;
            var pDesc = itemProperties.FirstOrDefault(p => p.Name == item.Key);
            if (pDesc != null)
                pDesc.SetValue(this, item.Value);
        }
    }

    public void EndEdit()
    {
        if (this.storedValues != null)
        {
            this.storedValues.Clear();
            this.storedValues = null;
        }
    }

    protected Dictionary<string, object> BackUp()
    {
        var dictionary = new Dictionary<string, object>();
        var itemProperties = this.GetType().GetTypeInfo().DeclaredProperties;
        foreach (var pDescriptor in itemProperties)
        {
            if (pDescriptor.CanWrite && pDescriptor.CanRead)
                dictionary.Add(pDescriptor.Name, pDescriptor.GetValue(this));
        }
        return dictionary;
    }

    // Properties raise PropertyChanged as usual (INotifyPropertyChanged)
}
```

> **Note:** This implementation works with simple properties. For nullable types or complex nested objects, make `BackUp()` and `CancelEdit()` handle null values and deep copying.

## Edit Modes

### Edit Tap Action

Control how users enter edit mode:

```xaml
<syncfusion:SfDataGrid EditTapAction="OnTap" />  <!-- Single tap -->
<syncfusion:SfDataGrid EditTapAction="OnDoubleTap" />  <!-- Default: Double tap -->
```

```csharp
// Enter edit mode on single tap
dataGrid.EditTapAction = DataGridTapAction.OnTap;

// Enter edit mode on double tap (default)
dataGrid.EditTapAction = DataGridTapAction.OnDoubleTap;
```

> **Note:** On iOS and Android, the keyboard collapses when the editing cell loses focus.

### Lost Focus Behavior

Control what happens when grid loses focus:

```xaml
<syncfusion:SfDataGrid LostFocusBehavior="EndEditCurrentCell" />
```

```csharp
// Default: value is not committed when focus moves away
dataGrid.LostFocusBehavior = DataGridLostFocusBehavior.None;

// Commit changes when grid loses focus
dataGrid.LostFocusBehavior = DataGridLostFocusBehavior.EndEditCurrentCell;
```

**Options:**
- `None` (default) - Value is not committed when focus moves away
- `EndEditCurrentCell` - Commit changes when focus moves away

> **Note:** Applies only to `DataGridNumericColumn` and `DataGridTextColumn`. Other column types require explicit end-edit calls.

### Editor Selection Behavior

The `EditorSelectionBehavior` property controls how the cursor is positioned and how text is selected when a cell enters edit mode, letting you customize the editing experience.

**Supported values:**
- `SelectAll` (default) — Selects the entire text within the editor, allowing quick replacement of existing values.
- `MoveLast` — Places the cursor at the end of the existing text without selecting it, so users can append or edit text from the end.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AllowEditing="True"
                       NavigationMode="Cell"
                       SelectionMode="Multiple"
                       EditorSelectionBehavior="MoveLast"
                       ItemsSource="{Binding Orders}"/>
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.SelectionMode = DataGridSelectionMode.Multiple;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
dataGrid.EditorSelectionBehavior = DataGridEditorSelectionBehavior.MoveLast;
```

**When to use each:**
- `SelectAll` — when users typically replace the entire value (e.g., quantity fields, status codes).
- `MoveLast` — when users typically append to or fine-tune existing text (e.g., names, descriptions).

## Editing Events

### CurrentCellBeginEdit

Triggered when cell is about to enter edit mode:

```csharp
dataGrid.CurrentCellBeginEdit += DataGrid_CurrentCellBeginEdit;

private void DataGrid_CurrentCellBeginEdit(object sender, DataGridCurrentCellBeginEditEventArgs e)
{
    // e.Column - Column being edited
    // e.RowColumnIndex - Cell position
    // e.Cancel - Set true to prevent editing
    // Cancel editing for specific conditions
   // Editing prevented for the cell at RowColumnIndex(2,2).
    if (e.RowColumnIndex == new Syncfusion.Maui.GridCommon.ScrollAxis.RowColumnIndex(2, 2)) 
        e.Cancel = true;
}
```

### CellValueChanged

Triggered when cell value changes during editing:

```csharp
dataGrid.CellValueChanged += DataGrid_CellValueChanged;

private void DataGrid_CellValueChanged(object sender, DataGridCellValueChangedEventArgs e)
{
    // e.Column - Column being edited
    // e.RowColumnIndex - Cell position  
    // e.NewValue - New value entered
    // e.RowData - Data object
    
    // Perform calculations or validation
    if (e.Column.MappingName == "Quantity")
    {
        var order = e.RowData as OrderInfo;
        if (order != null)
        {
            order.Total = order.UnitPrice * (int)e.NewValue;
        }
    }
}
```

### CurrentCellEndEdit

Triggered when cell editing ends:

```csharp
dataGrid.CurrentCellEndEdit += DataGrid_CurrentCellEndEdit;

private void DataGrid_CurrentCellEndEdit(object sender, DataGridCurrentCellEndEditEventArgs e)
{
    // e.Cancel - Set true to cancel commit
    // e.NewValue - New value entered
    // e.OldValue - Old value before editing
    // e.RowColumnIndex - Cell position
    
    // Perform final validation using RowColumnIndex to get row data
    var rowIndex = e.RowColumnIndex.RowIndex;
    if (rowIndex >= 0 && rowIndex < dataGrid.ItemsSource.Cast<object>().Count())
    {
        var order = dataGrid.ItemsSource.Cast<OrderInfo>().ElementAt(rowIndex);
        if (order != null && e.NewValue is int newQuantity && newQuantity <= 0)
        {
            DisplayAlert("Error", "Quantity must be greater than 0", "OK");
            e.Cancel = true;
        }
    }
}
```

## Programmatic Editing

### Begin Edit

Enter edit mode programmatically:

```csharp
// Edit specific cell
dataGrid.BeginEdit(rowIndex: 2, columnIndex: 1);
```

### End Edit

Commit current cell changes:

```csharp
dataGrid.EndEdit();
```

### Cancel Edit

Cancel current cell editing:

```csharp
dataGrid.CancelEdit();
```

## Common Editing Patterns

### Pattern 1: Conditional Editing

```csharp
dataGrid.CurrentCellBeginEdit += (s, e) =>
{
    // Get row data from ItemsSource using RowColumnIndex
    var rowIndex = e.RowColumnIndex.RowIndex;
    if (rowIndex >= 0)
    {
        var order = dataGrid.ItemsSource.Cast<OrderInfo>().ElementAt(rowIndex);
        
        // Don't allow editing shipped orders
        if (order?.Status == "Shipped")
        {
            e.Cancel = true;
            DisplayAlert("Info", "Cannot edit shipped orders", "OK");
        }
    }
    
    // Don't allow editing OrderID
    if (e.Column.MappingName == "OrderID")
    {
        e.Cancel = true;
    }
};
```

### Pattern 2: Cascading Updates

```csharp
dataGrid.CellValueChanged += (s, e) =>
{
    var order = e.RowData as OrderInfo;
    
    if (e.Column.MappingName == "Quantity" || e.Column.MappingName == "UnitPrice")
    {
        // Auto-calculate total
        order.Total = order.Quantity * order.UnitPrice;
    }
    
    if (e.Column.MappingName == "Discount")
    {
        // Apply discount
        order.FinalPrice = order.Total * (1 - order.Discount / 100);
    }
};
```

### Pattern 3: Validation Before Commit

```csharp
dataGrid.CurrentCellEndEdit += (s, e) =>
{
    // Validate the new value before commit
    if (e.NewValue is int newQuantity && newQuantity <= 0)
    {
        DisplayAlert("Error", "Quantity must be positive", "OK");
        e.Cancel = true;
        return;
    }
    
    // Access row data through ItemsSource using RowColumnIndex
    var rowIndex = e.RowColumnIndex.RowIndex;
    if (rowIndex >= 0)
    {
        var order = dataGrid.ItemsSource.Cast<OrderInfo>().ElementAt(rowIndex);
        if (order != null && newQuantity > order.StockLevel)
        {
            DisplayAlert("Warning", "Quantity exceeds stock level", "OK");
            e.Cancel = true;
        }
    }
};
```

### Pattern 4: Auto-Complete During Edit

```csharp
dataGrid.CellValueChanged += (s, e) =>
{
    if (e.Column.MappingName == "CustomerID")
    {
        var customerId = e.NewValue?.ToString();
        if (!string.IsNullOrEmpty(customerId))
        {
            // Auto-fill customer details
            var customer = GetCustomerById(customerId);
            if (customer != null)
            {
                var order = e.RowData as OrderInfo;
                order.CustomerName = customer.Name;
                order.ShipAddress = customer.Address;
            }
        }
    }
};
```

## Undo and Redo

Set `AllowUndoRedo="True"` (default `false`) to undo/redo edits (`Ctrl+Z`/`Ctrl+Y`, `Cmd+Z`/`Cmd+Y`). See [undo-redo.md](undo-redo.md) for `MaxUndoRedoActions`, `DataGridUndoRedoController` (`Undo`, `Redo`, `ClearHistory`, `UndoCount`, `RedoCount`) and the `CellUndoing`/`CellRedoing` events.

## Troubleshooting

### Editing Not Working

**Problem:** Cannot edit cells despite AllowEditing="True".

**Solutions:**
1. Check `NavigationMode="Cell"` (not Row)
2. Verify `SelectionMode` is not None
3. Check column's `AllowEditing` property (shouldn't be False)
4. For CheckBox columns, set `AllowEditing="True"` explicitly

### Keyboard Not Appearing

**Problem:** Keyboard doesn't show when editing.

**Solutions:**
1. Ensure you're on a physical device or emulator with soft keyboard
2. Check `EditTapAction` settings
3. Try single-tapping vs double-tapping based on `EditTapAction`

### Changes Not Saving

**Problem:** Edits don't persist in data source.

**Solutions:**
1. Ensure data model implements `INotifyPropertyChanged`
2. Check property setters are raising `PropertyChanged` event
3. For collections, use `ObservableCollection<T>`
4. Verify `EndEdit()` is called (not canceled)

### Can't Edit Specific Column

**Problem:** One column won't accept edits.

** Solutions:**
1. Check `DataGridColumn.AllowEditing` for that column
2. Verify column MappingName matches a writable property
3. Check `CurrentCellBeginEdit` event isn't canceling
4. For template columns, built-in editing isn't supported

### Edits Lost When Scrolling

**Problem:** Changes disappear after scrolling.

**Solutions:**
1. Implement `INotifyPropertyChanged` properly
2. Use `ObservableCollection<T>` for ItemsSource
3. Call `EndEdit()` before scrolling programmatically
4. Check `LostFocusBehavior` setting

### Invalid Values Accepted

**Problem:** Grid accepts wrong data types or invalid values.

**Solutions:**
1. Implement validation in `CurrentCellEndEdit`
2. Use `e.Cancel = true` to reject invalid input
3. Implement `IDataError Info` or `INotifyDataErrorInfo`
4. Add validation in property setters

## Next Steps

- Read [data-validation.md](data-validation.md) for validation techniques
- Read [selection.md](selection.md) for selection behaviors
- Read [sorting-filtering.md](sorting-filtering.md) for data operations
