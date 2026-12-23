# Undo and Redo

## Table of Contents
- [Enable Undo/Redo](#enable-undoredo)
- [MaxUndoRedoActions](#maxundoredoactions)
- [Undo Programmatically](#undo-programmatically)
- [Redo Programmatically](#redo-programmatically)
- [Clear History](#clear-history)
- [Undo and Redo Count](#undo-and-redo-count)
- [Events: CellUndoing and CellRedoing](#events-cellundoing-and-cellredoing)
- [Gotchas](#gotchas)

## Enable Undo/Redo

Set `SfDataGrid.AllowUndoRedo` to `true` (default: `false`) to undo or redo cell edits. Editing must be enabled.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowEditing="True"
                       SelectionMode="Single"
                       AllowUndoRedo="True" />
```

```csharp
SfDataGrid dataGrid = new SfDataGrid();
dataGrid.ItemsSource = viewModel.Orders;
dataGrid.AllowEditing = true;
dataGrid.SelectionMode = DataGridSelectionMode.Single;
dataGrid.AllowUndoRedo = true;
```

Keyboard shortcuts when enabled:
- **Windows/Mac Catalyst:** `Ctrl + Z` (Undo), `Ctrl + Y` (Redo)
- **iOS/Mac Catalyst:** `Cmd + Z` (Undo), `Cmd + Y` (Redo)

> **Note:** Undo/Redo is supported on desktop platforms (Windows, Mac Catalyst). Mobile platform support may vary.

## MaxUndoRedoActions

Use `SfDataGrid.MaxUndoRedoActions` to limit the number of undo and redo actions.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowEditing="True"
                       SelectionMode="Single"
                       AllowUndoRedo="True"
                       MaxUndoRedoActions="10" />
```

```csharp
dataGrid.AllowUndoRedo = true;
dataGrid.MaxUndoRedoActions = 10;
```

## Undo Programmatically

Call `DataGridUndoRedoController.Undo` through `SfDataGrid.UndoRedoController`.

```xaml
<Grid RowDefinitions="*,50">
    <syncfusion:SfDataGrid x:Name="dataGrid" Grid.Row="0"
                           ItemsSource="{Binding Orders}"
                           AllowEditing="True"
                           SelectionMode="Single"
                           AllowUndoRedo="True" />
    <Button Grid.Row="1" Text="Undo" Clicked="Button_Clicked"
            HorizontalOptions="Center" VerticalOptions="Center"/>
</Grid>
```

```csharp
private void Button_Clicked(object sender, EventArgs e)
{
    dataGrid.UndoRedoController.Undo();
}
```

## Redo Programmatically

Same layout as above with a "Redo" button; call `Redo`.

```csharp
private void Button_Clicked(object sender, EventArgs e)
{
    dataGrid.UndoRedoController.Redo();
}
```

## Clear History

`ClearHistory` clears the undo and redo stacks.

```csharp
private void Button_Clicked(object sender, EventArgs e)
{
    dataGrid.UndoRedoController.ClearHistory();
}
```

## Undo and Redo Count

Read `UndoRedoController.UndoCount` and `UndoRedoController.RedoCount`. Both can be bound.

```xaml
<Grid RowDefinitions="50,*" ColumnDefinitions="*,*">
    <HorizontalStackLayout Grid.Row="0" Grid.Column="0" HorizontalOptions="End" VerticalOptions="Center">
        <Label Text="Undo Count" FontSize="16" FontAttributes="Bold" Margin="10,0"/>
        <Label Text="{Binding Source={x:Reference dataGrid}, Path=UndoRedoController.UndoCount, StringFormat='{0}'}"
               FontSize="16" FontAttributes="Bold" Margin="10,0"/>
    </HorizontalStackLayout>
    <HorizontalStackLayout Grid.Row="0" Grid.Column="1" HorizontalOptions="Start" VerticalOptions="Center">
        <Label Text="Redo Count" FontSize="16" FontAttributes="Bold" Margin="10,0"/>
        <Label Text="{Binding Source={x:Reference dataGrid}, Path=UndoRedoController.RedoCount, StringFormat='{0}'}"
               FontSize="16" FontAttributes="Bold" Margin="10,0"/>
    </HorizontalStackLayout>
    <syncfusion:SfDataGrid x:Name="dataGrid" Grid.Row="1" Grid.ColumnSpan="2"
                           ItemsSource="{Binding Orders}"
                           AllowEditing="True"
                           SelectionMode="Single"
                           AllowUndoRedo="True" />
</Grid>
```

```csharp
var undoCountLabel = new Label();
undoCountLabel.SetBinding(Label.TextProperty,
    new Binding(path: "UndoRedoController.UndoCount", source: dataGrid, stringFormat: "{0}"));

var redoCountLabel = new Label();
redoCountLabel.SetBinding(Label.TextProperty,
    new Binding(path: "UndoRedoController.RedoCount", source: dataGrid, stringFormat: "{0}"));
```

## Events: CellUndoing and CellRedoing

`SfDataGrid.CellUndoing` fires while an undo is in progress for a cell. `SfDataGrid.CellRedoing` fires while a redo is in progress. Both use `DataGridUndoRedoEventArgs`:

- `Cancel` - set `true` to cancel the undo/redo for the cell.
- `RowIndex` - row index of the cell.
- `ColumnIndex` - column index of the cell.
- `Column` - the grid column.
- `OldValue` - old value of the cell.
- `NewValue` - new value of the cell.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowEditing="True"
                       SelectionMode="Single"
                       AllowUndoRedo="True"
                       CellUndoing="DataGrid_CellUndoing"
                       CellRedoing="DataGrid_CellRedoing" />
```

```csharp
dataGrid.CellUndoing += DataGrid_CellUndoing;
dataGrid.CellRedoing += DataGrid_CellRedoing;

private void DataGrid_CellUndoing(object sender, DataGridUndoRedoEventArgs e)
{
    if (e.ColumnIndex == 0)
        e.Cancel = true;
}

private void DataGrid_CellRedoing(object sender, DataGridUndoRedoEventArgs e)
{
    if (e.ColumnIndex == 0)
        e.Cancel = true;
}
```

## Gotchas

- `AllowUndoRedo` defaults to `false`.
- Desktop only (Windows, Mac Catalyst); mobile support may vary.
- Access undo/redo APIs through `dataGrid.UndoRedoController` (`DataGridUndoRedoController`), not on the grid itself.
