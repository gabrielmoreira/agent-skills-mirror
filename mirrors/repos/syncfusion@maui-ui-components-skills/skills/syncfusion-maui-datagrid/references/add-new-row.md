# Add New Row

## Table of Contents
- [Enable AddNewRow](#enable-addnewrow)
- [AddNewRow Position](#addnewrow-position)
- [New Item Position](#new-item-position)
- [AddNewRow Text](#addnewrow-text)
- [Default Values](#default-values)
- [Complex Properties](#complex-properties)
- [Commit and Cancel Programmatically](#commit-and-cancel-programmatically)
- [Localize AddNewRow Text](#localize-addnewrow-text)
- [Customize Appearance](#customize-appearance)
- [Master-Details View](#master-details-view)
- [Gotchas](#gotchas)

## Enable AddNewRow

Set `SfDataGrid.AddNewRowPosition` to show the built-in AddNewRow. When the user starts editing it, the grid creates an instance of the data object and adds it to the collection when editing completes.

Requirements:
1. The data object needs a default (parameterless) constructor, otherwise an error occurs when initiating a new row.
2. `SelectionMode` must not be `None`.
3. `AllowEditing` must be `true`.
4. `NavigationMode` must allow cell-level editing (`DataGridNavigationMode.Cell`).

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AutoGenerateColumnsMode="None"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       AddNewRowPosition="Top">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer" />
        <syncfusion:DataGridTextColumn MappingName="City" HeaderText="Ship City"/>
        <syncfusion:DataGridTextColumn MappingName="Country" HeaderText="Ship Country" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ItemsSource = viewModel.Orders;
dataGrid.SelectionMode = DataGridSelectionMode.Single;
dataGrid.NavigationMode = DataGridNavigationMode.Cell;
dataGrid.AllowEditing = true;
dataGrid.AddNewRowPosition = DataGridAddNewRowPosition.Top;
```

## AddNewRow Position

`SfDataGrid.AddNewRowPosition` values (`DataGridAddNewRowPosition`):
- `Top` - top of the grid (source states this is the default)
- `Bottom` - bottom of the grid
- `FixedTop` - top of the grid, kept fixed
- `None` - disables AddNewRow

```csharp
dataGrid.AddNewRowPosition = DataGridAddNewRowPosition.Bottom;
```

## New Item Position

By default the new item is added at the end of the collection (or positioned by sorting/grouping when applied). Set `SfDataGrid.NewItemPlaceholderPosition` to control where it appears. Values:
- `NewItemPlaceholderPosition.AtBeginning` - beginning of the collection
- `NewItemPlaceholderPosition.AtEnd` - end of the collection (default)
- `NewItemPlaceholderPosition.None` - disables the new row placeholder

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AddNewRowPosition="Top"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       NewItemPlaceholderPosition="AtBeginning" />
```

```csharp
dataGrid.NewItemPlaceholderPosition = Syncfusion.Maui.Data.NewItemPlaceholderPosition.AtBeginning;
```

## AddNewRow Text

Change the default string with `SfDataGrid.AddNewRowText`. It has higher priority than text localized in a resx file.

```xaml
<syncfusion:SfDataGrid AddNewRowText="Click here to add new row in datagrid"
                       AddNewRowPosition="Top"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.AddNewRowText = "Click here to add new row in datagrid";
```

## Default Values

Handle `SfDataGrid.AddNewRowInitiating` and set values on `DataGridAddNewRowInitiatingEventArgs.Object`. The event fires when a new row is about to be added, before the user begins editing.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       AddNewRowPosition="Top"
                       AddNewRowInitiating="DataGrid_AddNewRowInitiating" />
```

```csharp
DataGrid.AddNewRowInitiating += DataGrid_AddNewRowInitiating;

private void DataGrid_AddNewRowInitiating(object? sender, DataGridAddNewRowInitiatingEventArgs e)
{
    var data = e.Object as OrderInfo;
    if (data != null)
    {
        data.OrderID = 101;
    }
}
```

## Complex Properties

The grid does not initialize complex properties of the data object. Initialize them in `AddNewRowInitiating`:

```csharp
private void DataGrid_AddNewRowInitiating(object? sender, DataGridAddNewRowInitiatingEventArgs e)
{
    var data = e.Object as OrderInfo;
    if (data != null)
    {
        data.OrderID = 101;
        data.Customer = new CustomerInfo();
    }
}
```

## Commit and Cancel Programmatically

The user commits with `Enter` and cancels with `Esc`. At runtime use `DataGridAddNewRowController.CommitAddNew` and `DataGridAddNewRowController.CancelAddNew` via `dataGrid.AddNewRowController`.

Cancel:

```csharp
if (this.dataGrid.View.IsAddingNew)
{
    // Ends the edit of the current cell and reverts the entered value.
    if (this.dataGrid.CurrentCellManager.DataColumn.IsEditing)
        this.dataGrid.EndEdit();

    var addNewRowController = this.dataGrid.AddNewRowController;
    addNewRowController.CancelAddNew();
}
```

Commit:

```csharp
if (this.dataGrid.View.IsAddingNew)
{
    if (this.dataGrid.CurrentCellManager.DataColumn.IsEditing)
        this.dataGrid.EndEdit();

    RowColumnIndex rowColumnIndex = this.dataGrid.CurrentCellManager.RowColumnIndex;

    // Process the commit operation in AddNewRow.
    var addNewRowController = this.dataGrid.AddNewRowController;
    addNewRowController.CommitAddNew(dataGrid);

    // Gets the row index of AddNewRow
    rowColumnIndex.RowIndex = addNewRowController.GetAddNewRowIndex(dataGrid);
    this.dataGrid.SelectedRows.Clear();

    // If AddNewRowPosition is Top, move the current cell to the next row
    if (this.dataGrid.AddNewRowPosition == DataGridAddNewRowPosition.Top)
        rowColumnIndex.RowIndex = rowColumnIndex.RowIndex + 1;

    // Keeps the current cell border in the row after committing
    this.dataGrid.MoveCurrentCellTo(rowColumnIndex);
}
```

## Localize AddNewRow Text

Change the `AddNewRowText` value in the resource designer: add the default `Syncfusion.SfDataGrid.WPF.resx` file to the Resources folder and customize the `AddNewRowText` value (as written in the source). See [localization.md](localization.md).

## Customize Appearance

Two approaches:
- **Implicit style** - style with `TargetType` `DataGridAddNewRowView`; applies to all instances on the page.
- **DefaultStyle** - `SfDataGrid.DefaultStyle` for XAML or code-behind.

Implicit style:

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridAddNewRowView">
        <Setter Property="Background" Value="#1976D2" />
        <Setter Property="TextColor" Value="White" />
        <Setter Property="FontAttributes" Value="Bold" />
        <Setter Property="FontSize" Value="16" />
        <Setter Property="FontFamily" Value="Segoe UI" />
    </Style>
</ContentPage.Resources>
```

DefaultStyle:

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AddNewRowPosition="Top"
                       SelectionUnit="Row"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle AddNewRowBackground="#1976D2"
                                  AddNewRowTextColor="White"
                                  AddNewRowFontAttributes="Bold"
                                  AddNewRowFontSize="16"
                                  AddNewRowFontFamily="Segoe UI" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
DataGridStyle style = new DataGridStyle
{
    AddNewRowBackground = Color.FromArgb("#1976D2"),
    AddNewRowTextColor = Colors.White,
    AddNewRowFontAttributes = FontAttributes.Bold,
    AddNewRowFontSize = 16,
    AddNewRowFontFamily = "Segoe UI"
};
dataGrid.DefaultStyle = style;
```

## Master-Details View

Enable AddNewRow in a child grid by setting `AddNewRowPosition` on `ViewDefinition.DataGrid`. The same prerequisites (selection, editing, `NavigationMode` Cell) apply to details grids.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowEditing="True"
                       AddNewRowPosition="Top"
                       SelectionMode="Single"
                       NavigationMode="Cell">
    <syncfusion:SfDataGrid.DetailsViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Orders">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="firstLevelNestedGrid"
                                       AddNewRowText="Click here to add new row in child grid"
                                       AddNewRowPosition="Top">
                    <syncfusion:SfDataGrid.Columns>
                        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" />
                        <syncfusion:DataGridTextColumn MappingName="Quantity" HeaderText="Quantity" />
                        <syncfusion:DataGridTextColumn MappingName="Status" HeaderText="Status" />
                    </syncfusion:SfDataGrid.Columns>
                </syncfusion:SfDataGrid>
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
    </syncfusion:SfDataGrid.DetailsViewDefinition>
</syncfusion:SfDataGrid>
```

```csharp
SfDataGrid detailsGrid = new SfDataGrid();
detailsGrid.AllowEditing = true;
detailsGrid.AddNewRowPosition = DataGridAddNewRowPosition.Top;
detailsGrid.NavigationMode = DataGridNavigationMode.Cell;
detailsGrid.SelectionMode = DataGridSelectionMode.Single;
detailsGrid.AddNewRowText = "Click here to add new row in child grid";

DataGridViewDefinition viewDefinition = new DataGridViewDefinition();
viewDefinition.RelationalColumn = "Orders";
viewDefinition.DataGrid = detailsGrid;
dataGrid.DetailsViewDefinition.Add(viewDefinition);
```

Wire `AddNewRowInitiating` on the child grid:

```csharp
this.firstLevelNestedGrid.AddNewRowInitiating += FirstLevelNestedGrid_AddNewRowInitiating;
```

For auto-generated relations (`AutoGenerateRelations = true`), set the position and wire events in `AutoGeneratingRelations`:

```csharp
this.dataGrid.AutoGeneratingRelations += DataGrid_AutoGeneratingRelations;

private void DataGrid_AutoGeneratingRelations(object? sender, DataGridAutoGeneratingRelationsArgs e)
{
    e.DataGridViewDefinition.DataGrid.AddNewRowPosition = DataGridAddNewRowPosition.Top;
    e.DataGridViewDefinition.DataGrid.AddNewRowInitiating += DataGrid_AddNewRowInitiating;
}
```

## Gotchas

- Missing parameterless constructor on the data object causes an error when starting a new row.
- `SelectionMode = None`, `AllowEditing = false` or non-Cell `NavigationMode` prevents AddNewRow editing.
- `AddNewRowText` overrides localized resx text.
- Complex properties are not auto-initialized; set them in `AddNewRowInitiating`.
