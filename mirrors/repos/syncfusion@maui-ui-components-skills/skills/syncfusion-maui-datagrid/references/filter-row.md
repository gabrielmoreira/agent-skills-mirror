# Filter Row

## Table of Contents
- [Enable the Filter Row](#enable-the-filter-row)
- [Filter Row Index Helpers](#filter-row-index-helpers)
- [Built-in Editors](#built-in-editors)
- [Filter Options and Conditions](#filter-options-and-conditions)
- [Null Values and Instant Filtering](#null-values-and-instant-filtering)
- [Disable Filtering for a Cell](#disable-filtering-for-a-cell)
- [Styling](#styling)
- [Custom Renderers](#custom-renderers)
- [Gotchas](#gotchas)

## Enable the Filter Row

Set `SfDataGrid.FilterRowPosition` to `DataGridFilterRowPosition.FixedTop`, `FixedBottom`, or `Scrollable`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       FilterRowPosition="FixedTop"
                       SelectionMode="Single"
                       ItemsSource="{Binding Orders}" />
```

```csharp
SfDataGrid dataGrid = new SfDataGrid();
dataGrid.ItemsSource = viewModel.Orders;
dataGrid.FilterRowPosition = DataGridFilterRowPosition.FixedTop;
dataGrid.SelectionMode = DataGridSelectionMode.Single;
this.Content = dataGrid;
```

## Filter Row Index Helpers

```csharp
int filterRowIndex = this.dataGrid.GetFilterRowIndex();
bool isFilterRowIndex = this.dataGrid.IsFilterRowIndex(1);
```

## Built-in Editors

The editor is chosen from the column data type: String = TextBox, numeric (int, double, decimal) = Numeric, Boolean = CheckBox, DateTime = DateTime picker. ComboBox and MultiSelectComboBox must be set explicitly. Override with `DataGridColumn.FilterRowEditorType` (string value in XAML and C#).

```xaml
<syncfusion:DataGridTextColumn HeaderText="Ship Country"
                               MappingName="Country"
                               FilterRowEditorType="MultiSelectComboBox"/>
```

```csharp
var countryColumn = new DataGridTextColumn();
countryColumn.HeaderText = "Ship Country";
countryColumn.MappingName = "Country";
countryColumn.FilterRowEditorType = "MultiSelectComboBox";
dataGrid.Columns.Add(countryColumn);
```

| FilterRowEditorType | Editor control | Renderer | Filters |
|---|---|---|---|
| `TextBox` | `SfDataGridEntry` | `DataGridFilterRowTextBoxRenderer` | string data |
| `Numeric` | `SfNumericEntry` | `DataGridFilterRowNumericBoxRenderer` | numeric data |
| `ComboBox` | `SfComboBox` | `DataGridFilterRowComboBoxRenderer` | single value from dropdown |
| `MultiSelectComboBox` | `SfComboBox` | `DataGridFilterRowMultiSelectRenderer` | multiple values from dropdown |
| `CheckBox` | `SfCheckBox` | `DataGridFilterRowCheckBoxRenderer` | Boolean data |
| `DateTime` | `DatePicker` | `DataGridFilterRowDateRenderer` | DateTime data |

## Filter Options and Conditions

Each `DataGridFilterRowCell` shows a dropdown of conditions per editor type. Hide it with `DataGridColumn.FilterRowOptionsVisibility="False"`.

```xaml
<syncfusion:DataGridTextColumn HeaderText="Customer"
                               MappingName="Customer"
                               FilterRowOptionsVisibility="False" />
```

```csharp
customerColumn.FilterRowOptionsVisibility = false;
```

| Editor | Default condition | Other conditions |
|---|---|---|
| Numeric | Equals | Does Not Equal, Null, Not Null, Less Than, Less Than or Equal, Greater Than, Greater Than or Equal |
| TextBox | Contains | Equals, Does Not Equal, Null, Not Null, Begins With, Does Not Begin With, Ends With, Does Not End With, Does Not Contain, Empty, Not Empty |
| DateTime | Equals | Does Not Equal, Null, Not Null, Before, Before or Equal, After, After or Equal |
| CheckBox | Equals (always) | - |
| ComboBox / MultiSelectComboBox | equals / not equals depending on number of selected items | - |

Change the default condition per column with `DataGridColumn.FilterRowCondition` (`FilterRowCondition` enum, e.g. `LessThan`, `Contains`).

```xaml
<syncfusion:DataGridNumericColumn HeaderText="Order ID"
                                  MappingName="OrderID"
                                  FilterRowCondition="LessThan"/>
```

```csharp
var orderIdColumn = new DataGridNumericColumn();
orderIdColumn.MappingName = "OrderID";
orderIdColumn.FilterRowCondition = FilterRowCondition.LessThan;
dataGrid.Columns.Add(orderIdColumn);
```

## Null Values and Instant Filtering

`DataGridColumn.AllowBlankFilters` (default `true`) shows `Null`/`Not Null` options and a `Blanks` item in ComboBox editors. Set `False` to remove them.

```xaml
<syncfusion:DataGridTextColumn MappingName="Customer" AllowBlankFilters="False"/>
<syncfusion:DataGridTextColumn MappingName="Country"
                               AllowBlankFilters="True"
                               FilterRowEditorType="MultiSelectComboBox"/>
```

Filters apply on cell navigation or Enter. Set `ImmediateUpdateColumnFilter="True"` to filter as the user types.

```xaml
<syncfusion:DataGridTextColumn MappingName="Customer"
                               FilterRowEditorType="MultiSelectComboBox"
                               ImmediateUpdateColumnFilter="True"/>
```

```csharp
customerColumn.AllowBlankFilters = false;
customerColumn.ImmediateUpdateColumnFilter = true;
```

## Disable Filtering for a Cell

Cancel editing of a specific filter row cell in `CurrentCellBeginEdit`:

```csharp
this.dataGrid.CurrentCellBeginEdit += DataGrid_CurrentCellBeginEdit;

private void DataGrid_CurrentCellBeginEdit(object? sender, DataGridCurrentCellBeginEditEventArgs e)
{
    if (e?.Column?.MappingName == "CustomerID" && dataGrid.IsFilterRowIndex(e.RowColumnIndex.RowIndex))
        e.Cancel = true;
}
```

## Styling

`DataGridStyle` properties: `FilterRowFontAttributes`, `FilterIconHoverBackground`, `FilterRowBackground`, `FilterRowFontFamily`, `FilterRowFontSize`, `FilterRowTextColor`.

```xaml
<syncfusion:SfDataGrid.DefaultStyle>
    <syncfusion:DataGridStyle FilterRowFontAttributes="Bold"
                              FilterIconHoverBackground="AliceBlue"
                              FilterRowBackground="Yellow"
                              FilterRowTextColor="CadetBlue"
                              FilterRowFontSize="10" />
</syncfusion:SfDataGrid.DefaultStyle>
```

```csharp
dataGrid.DefaultStyle = new DataGridStyle
{
    FilterRowFontAttributes = FontAttributes.Bold,
    FilterIconHoverBackground = Colors.AliceBlue,
    FilterRowBackground = Colors.Yellow,
    FilterRowTextColor = Colors.CadetBlue,
    FilterRowFontSize = 10
};
```

Style the whole row with `DataGridFilterRowView`, and individual cells with `DataGridColumn.FilterRowCellStyle` targeting `DataGridFilterRowCell`:

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridFilterRowView">
        <Setter Property="Background" Value="BlanchedAlmond"/>
    </Style>
</ContentPage.Resources>

<syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer">
    <syncfusion:DataGridTextColumn.FilterRowCellStyle>
        <Style TargetType="syncfusion:DataGridFilterRowCell">
            <Setter Property="Background" Value="LightGreen" />
        </Style>
    </syncfusion:DataGridTextColumn.FilterRowCellStyle>
</syncfusion:DataGridTextColumn>
```

## Custom Renderers

Override a built-in renderer (virtual methods such as `OnInitializeDisplayView`, `OnInitializeEditView`) and register it in `SfDataGrid.FilterRowCellRenderers` under a key used as `FilterRowEditorType`.

```xaml
<syncfusion:DataGridTextColumn HeaderText="Customer"
                               MappingName="Customer"
                               FilterRowEditorType="CustomTextBox"/>
```

```csharp
public MainPage()
{
    InitializeComponent();
    this.dataGrid.FilterRowCellRenderers.Add("CustomTextBox", new CustomDataGridFilterRowTextBoxRenderer());
}

public class CustomDataGridFilterRowTextBoxRenderer : DataGridFilterRowTextBoxRenderer
{
    public CustomDataGridFilterRowTextBoxRenderer() : base() { }

    protected override void OnInitializeDisplayView(DataColumnBase dataColumn, SfDataGridContentView? view)
    {
        base.OnInitializeDisplayView(dataColumn, view);
        // Custom logic
    }
}
```

### Numeric Interval ComboBox

Override `PopulateComboBoxItems`, `GetFilterPredicates` and `UpdateDisplayText` in `DataGridFilterRowComboBoxRenderer` to filter by ranges ("Between 10000 and 10005", ">10020"). Register with key `"CustomComboBox"` and set `FilterRowEditorType="CustomComboBox"`.

```csharp
public class CustomDataGridFilterRowComboBoxRenderer : DataGridFilterRowComboBoxRenderer
{
    private List<string> numericComboBoxItems = new()
    {
        "Between 10000 and 10005", "Between 10005 and 10010",
        "Between 10010 and 10015", "Between 10015 and 10020", ">10020"
    };
    private string selectedText = string.Empty;

    public override List<FilterPredicate> GetFilterPredicates(object? filterValue)
    {
        var predicates = new List<FilterPredicate>();
        var filterMode = ColumnFilter.Value;
        if (filterValue is not string text) return predicates;

        selectedText = text;
        text = text.Trim();

        if (text.StartsWith("Between", StringComparison.OrdinalIgnoreCase))
        {
            var parts = text.Substring(7).Split(new[] { "and" }, StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length == 2 && double.TryParse(parts[0].Trim(), out var min) && double.TryParse(parts[1].Trim(), out var max))
            {
                predicates.Add(new FilterPredicate { FilterType = FilterType.GreaterThanOrEqual, PredicateType = PredicateType.And, FilterMode = filterMode, FilterValue = min });
                predicates.Add(new FilterPredicate { FilterType = FilterType.LessThanOrEqual, PredicateType = PredicateType.And, FilterMode = filterMode, FilterValue = max });
            }
        }
        else if (text.StartsWith(">") && double.TryParse(text.Substring(1), out var gt))
        {
            predicates.Add(new FilterPredicate { FilterType = FilterType.GreaterThan, PredicateType = PredicateType.And, FilterMode = filterMode, FilterValue = gt });
        }
        return predicates;
    }

    protected override void PopulateComboBoxItems(SfComboBox comboBox, DataGridColumn column)
        => comboBox.ItemsSource = new ObservableCollection<object>(numericComboBoxItems);

    protected override void UpdateDisplayText(SfDataGridFilterRowLabel label, DataGridColumn column)
    {
        base.UpdateDisplayText(label, column);
        label.Text = selectedText;
    }
}
```

The source also handles `<`, `<=`, `>=` and falls back to `FilterType.Equals`; extend the same way.

### Always-Visible MultiSelect ComboBox

By default the ComboBox loads only in edit mode. Replace the renderer so it shows on initialization:

```csharp
dataGrid.FilterRowCellRenderers.Remove("MultiSelectComboBox");
dataGrid.FilterRowCellRenderers.Add("MultiSelectComboBox", new CustomDataGridMultiSelectComboBoxRenderer());

public class CustomDataGridMultiSelectComboBoxRenderer : DataGridFilterRowMultiSelectRenderer
{
    public CustomDataGridMultiSelectComboBoxRenderer()
    {
        SupportsRenderOptimization = false; // always render the ComboBox
        IsEditable = true;                  // editable by default
    }

    protected override void OnInitializeDisplayView(DataColumnBase dataColumn, SfDataGridContentView? view)
    {
        InitializeComboBoxView(dataColumn, view);
    }
}
```

## Gotchas

- Valid `FilterRowPosition` values are `FixedTop`, `FixedBottom`, `Scrollable` (older notes listing `Top`/`Bottom`/`None` are wrong).
- ComboBox and MultiSelectComboBox editors are never auto-assigned; set `FilterRowEditorType` explicitly.
- Source typo fixed: the second AllowBlankFilters C# sample reused the `customerColumn` variable for the country column.

## Next Steps

- Read [sorting-filtering.md](sorting-filtering.md) and [filtering-ui.md](filtering-ui.md) for column-header filtering
