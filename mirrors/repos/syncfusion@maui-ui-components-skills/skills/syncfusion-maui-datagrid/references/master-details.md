# Master-Details View

Hierarchical parent-child data using nested `DetailsViewDataGrid` instances. Supports unlimited nesting levels, expand/collapse via expander or code, and both `IEnumerable` and `DataTable` relations.

## Table of Contents
- [Data Model (IEnumerable)](#data-model-ienumerable)
- [Auto-Generating Relations](#auto-generating-relations)
- [Manually Defining Relations](#manually-defining-relations)
- [Multi-Level Nesting](#multi-level-nesting)
- [DataTable Relations](#datatable-relations)
- [Columns in the Details Grid](#columns-in-the-details-grid)
- [Selection](#selection)
- [Appearance](#appearance)
- [Expand and Collapse](#expand-and-collapse)
- [Hide Empty Definitions and Indent Cells](#hide-empty-definitions-and-indent-cells)
- [Events](#events)
- [Limitations](#limitations)
- [Gotchas](#gotchas)

## Data Model (IEnumerable)

Expose child collections as `IEnumerable` properties (e.g. `ObservableCollection<T>`) on the parent type.

```csharp
public class Employee
{
    public string EmployeeID { get; set; }
    public string Name { get; set; }
    public string City { get; set; }
    public string Country { get; set; }

    // Hierarchical relations
    public ObservableCollection<SalesInfo> Sales { get; set; }
    public ObservableCollection<OrderInfo> Orders { get; set; }
}
```

Bind the parent collection (`Employees`) to `ItemsSource`.

## Auto-Generating Relations

Best for prototyping and showing every `IEnumerable` property as a nested grid. Set `AutoGenerateRelations` to `true`; one relation is created per collection property (here `Sales` and `Orders`).

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AutoGenerateRelations="True"
                       ItemsSource="{Binding Employees}" />
```

```csharp
dataGrid.AutoGenerateRelations = true;
```

Handle `SfDataGrid.AutoGeneratingRelations` (args: `DataGridAutoGeneratingRelationsArgs`) to modify or cancel each `DataGridViewDefinition` before it is added to `SfDataGrid.DetailsViewDefinition`.

## Manually Defining Relations

Best for fine control: choose relations, per-grid columns, performance, complex customization. Set `AutoGenerateRelations="False"`, create a `DataGridViewDefinition`, set `RelationalColumn` to the `IEnumerable` property name, and add it to `DetailsViewDefinition`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AutoGenerateRelations="False"
                       ItemsSource="{Binding Employees}">
    <syncfusion:SfDataGrid.DetailsViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Sales">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid1" />
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Orders">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid2" />
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
    </syncfusion:SfDataGrid.DetailsViewDefinition>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AutoGenerateRelations = false;

var gridViewDefinition1 = new DataGridViewDefinition { RelationalColumn = "Sales", DataGrid = new SfDataGrid() };
var gridViewDefinition2 = new DataGridViewDefinition { RelationalColumn = "Orders", DataGrid = new SfDataGrid() };

dataGrid.DetailsViewDefinition.Add(gridViewDefinition1);
dataGrid.DetailsViewDefinition.Add(gridViewDefinition2);
```

## Multi-Level Nesting

Add `DetailsViewDefinition` entries to the nested grid itself.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AutoGenerateRelations="False"
                       ItemsSource="{Binding Employees}">
    <syncfusion:SfDataGrid.DetailsViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Orders">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid" AutoGenerateRelations="False">
                    <syncfusion:SfDataGrid.DetailsViewDefinition>
                        <syncfusion:DataGridViewDefinition RelationalColumn="Products">
                            <syncfusion:DataGridViewDefinition.DataGrid>
                                <syncfusion:SfDataGrid x:Name="SecondLevelNestedGrid"/>
                            </syncfusion:DataGridViewDefinition.DataGrid>
                        </syncfusion:DataGridViewDefinition>
                    </syncfusion:SfDataGrid.DetailsViewDefinition>
                </syncfusion:SfDataGrid>
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
    </syncfusion:SfDataGrid.DetailsViewDefinition>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AutoGenerateRelations = false;

var gridViewDefinition1 = new DataGridViewDefinition { RelationalColumn = "Sales" };
var firstLevelNestedGrid = new SfDataGrid { AutoGenerateRelations = false };

var gridViewDefinition = new DataGridViewDefinition { RelationalColumn = "Products", DataGrid = new SfDataGrid() };
firstLevelNestedGrid.DetailsViewDefinition.Add(gridViewDefinition);

gridViewDefinition1.DataGrid = firstLevelNestedGrid;
dataGrid.DetailsViewDefinition.Add(gridViewDefinition1);
```

## DataTable Relations

Create parent/child `DataTable`s in a `DataSet`, link them with a `DataRelation`, bind the parent table, and enable `AutoGenerateRelations` (or define manually as for `IEnumerable`).

```csharp
public class DataViewModel
{
    public DataTable Orders { get; set; }

    public DataViewModel()
    {
        var parentTable = GetParentDataTable();   // columns: ID, Name, Q1, Q2, Q3
        var childTable = GetChildDataTable();     // columns: ID, Name, City, Quantity, UnitPrice

        DataSet dataSet = new DataSet();
        dataSet.Tables.Add(parentTable);
        dataSet.Tables.Add(childTable);

        dataSet.Relations.Add(new DataRelation("Parent_Child",
            dataSet.Tables[0].Columns["ID"],
            dataSet.Tables[1].Columns["ID"]));

        Orders = dataSet.Tables[0];
    }
}
```

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AutoGenerateRelations="True"
                       ItemsSource="{Binding Orders}" />
```

Manual definition uses the relation name as `RelationalColumn`:

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       AutoGenerateRelations="False"
                       ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.DetailsViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Parent_Child">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="firstInnerGrid"/>
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
    </syncfusion:SfDataGrid.DetailsViewDefinition>
</syncfusion:SfDataGrid>
```

> **Note:** The relation name must be unique and must not match any column or collection name in the `DataTable`. In XAML, `RelationalColumn` is case-sensitive.

## Columns in the Details Grid

Columns of `DataGridViewDefinition.DataGrid` are generated like the parent grid's.

Auto-generate (any `AutoGenerateColumnsMode` other than `None`):

```xaml
<syncfusion:DataGridViewDefinition RelationalColumn="ProductDetails">
    <syncfusion:DataGridViewDefinition.DataGrid>
        <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid" AutoGenerateColumnsMode="Reset"/>
    </syncfusion:DataGridViewDefinition.DataGrid>
</syncfusion:DataGridViewDefinition>
```

Manual (`AutoGenerateColumnsMode="None"` plus `Columns`):

```xaml
<syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" />
        <syncfusion:DataGridTextColumn MappingName="ProductName" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

When relations are auto-generated, define the columns in `AutoGeneratingRelations`:

```csharp
this.dataGrid.AutoGeneratingRelations += DataGrid_AutoGeneratingRelations;

void DataGrid_AutoGeneratingRelations(object? sender, DataGridAutoGeneratingRelationsArgs e)
{
    e.DataGridViewDefinition.DataGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
    e.DataGridViewDefinition.DataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "OrderID" });
    e.DataGridViewDefinition.DataGrid.Columns.Add(new DataGridTextColumn() { MappingName = "ProductName" });
}
```

## Selection

`DetailsViewDataGrid` rows/cells are selected per the parent's `SelectionUnit`.

```csharp
// Currently selected details grid; chain for nested levels
var detailsViewDataGrid = this.dataGrid.SelectedDetailsViewDataGrid;
var nested = this.dataGrid.SelectedDetailsViewDataGrid.SelectedDetailsViewDataGrid;

// Details grid by parent row index (here the third row)
var detailsGrid = this.dataGrid.GetDetailsViewGrid(2);
int selectedIndex = detailsGrid.SelectedIndex;
var selectedRow = detailsGrid.SelectedRow;
var selectedRows = detailsGrid.SelectedRows;

// Same through the parent
int idx = this.dataGrid.SelectedDetailsViewDataGrid.SelectedIndex;
```

## Appearance

`DetailsViewDefaultStyle` styles all details grids like `DefaultStyle`:

```xaml
<syncfusion:SfDataGrid.DetailsViewDefaultStyle>
    <syncfusion:DataGridStyle HeaderRowBackground="#2596be"/>
</syncfusion:SfDataGrid.DetailsViewDefaultStyle>
```

Hide the details header row with `HeaderRowHeight="0"`:

```xaml
<syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid" HeaderRowHeight="0" />
```

```csharp
FirstLevelNestedGrid.HeaderRowHeight = 0;
```

Padding and expander width are set on the parent grid:

```xaml
<syncfusion:SfDataGrid AutoGenerateRelations="True"
                       DetailsViewPadding="15"
                       ExpanderColumnWidth="50"
                       ItemsSource="{Binding Employees}" />
```

```csharp
this.dataGrid.DetailsViewPadding = new Thickness(15);
this.dataGrid.ExpanderColumnWidth = 50;
```

## Expand and Collapse

```csharp
this.dataGrid.ExpandAllDetailsView();
this.dataGrid.CollapseAllDetailsView();
this.dataGrid.ExpandAllDetailsView(2);   // expand up to level 2
this.dataGrid.ExpandDetailsViewAt(0);
this.dataGrid.CollapseDetailsViewAt(0);
```

## Hide Empty Definitions and Indent Cells

The expander shows for every parent row by default, even if `RelationalColumn` is empty or null. Set `HideEmptyDataGridViewDefinition="True"` to hide it for those rows. `ShowDetailsViewIndentCell` (default `true`) controls the indent cell.

```xaml
<syncfusion:SfDataGrid AutoGenerateRelations="False"
                       ItemsSource="{Binding Employees}"
                       HideEmptyDataGridViewDefinition="True"
                       ShowDetailsViewIndentCell="False" />
```

```csharp
dataGrid.HideEmptyDataGridViewDefinition = true;
dataGrid.ShowDetailsViewIndentCell = false;
```

## Events

| Event | Args | Raised |
|---|---|---|
| `DetailsViewLoading` | `DataGridDetailsViewLoadingEventArgs` | details grid is loaded into view |
| `DetailsViewUnloading` | `DataGridDetailsViewUnloadingEventArgs` | details grid is removed from view |
| `DetailsViewExpanding` | `DataGridDetailsViewExpandingEventArgs` | before expand via expander (`Cancel`) |
| `DetailsViewExpanded` | `DataGridDetailsViewExpandedEventArgs` | after expand |
| `DetailsViewCollapsing` | `DataGridDetailsViewCollapsingEventArgs` | before collapse via expander (`Cancel`) |
| `DetailsViewCollapsed` | `DataGridDetailsViewCollapsedEventArgs` | after collapse |

```csharp
this.dataGrid.DetailsViewLoading += (object? s, DataGridDetailsViewLoadingEventArgs e) => { };
this.dataGrid.DetailsViewUnloading += (object? s, DataGridDetailsViewUnloadingEventArgs e) => { };

// Cancel expand / collapse for a record
this.dataGrid.DetailsViewExpanding += (object? s, DataGridDetailsViewExpandingEventArgs e) =>
{
    if ((e.Record as OrderInfo).OrderID == 1002)
        e.Cancel = true;
};
this.dataGrid.DetailsViewCollapsing += (object? s, DataGridDetailsViewCollapsingEventArgs e) =>
{
    if ((e.Record as OrderInfo).OrderID == 1002)
        e.Cancel = true;
};
```

## Limitations

- No UI virtualization for `DetailsViewDataGrid` on Android, iOS, macOS (all rows/columns load immediately); limit nested rows or paginate.
- `AutoGenerateColumnsMode.ResetAll` is not supported in details grids; use `Reset` or `None`.
- No data virtualization/virtual scrolling.
- No freeze panes, no auto row height in details grids.
- No swiping, column drag-and-drop, row drag-and-drop, or pull to refresh in details grids.
- `SelectionMode`, `SelectionUnit`, `NavigationMode`, `DetailsViewPadding` are inherited from the parent; parent and nested grids must use the same values.

## Gotchas

- `AutoGenerateRelations = True;` in the source C# is a typo; use lowercase `true`.
- The source's manual-relation event note refers to `GridDetailsViewExpandingEventArgs.Cancel`; the actual type is `DataGridDetailsViewExpandingEventArgs`.
- Give nested grids an `x:Name` when you need to reference their handlers in code-behind.
- For `Record Template View` (row templates), see [advanced-features.md](advanced-features.md).
