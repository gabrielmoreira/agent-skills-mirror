# Column Types: ComboBox, Picker, MultiColumnComboBox

Selection columns: `DataGridComboBoxColumn` (hosts `SfComboBox`), `DataGridPickerColumn` (hosts `SfPicker`), and `DataGridMultiColumnComboBoxColumn` (hosts `SfMultiColumnComboBox`). Other column types are in [column-types.md](column-types.md).

## Table of Contents
- [DataGridComboBoxColumn](#datagridcomboboxcolumn)
- [DataGridPickerColumn](#datagridpickercolumn)
- [Loading Different ItemsSource per Row (IItemsSourceSelector)](#loading-different-itemssource-per-row-iitemssourceselector)
- [DataGridMultiColumnComboBoxColumn](#datagridmulticolumncomboboxcolumn)
- [Gotchas](#gotchas)

## DataGridComboBoxColumn

Displays a list in an `SfComboBox` when editing. Toggle editing per column with `DataGridColumn.AllowEditing`. Set the data with `ItemsSource`, either a collection of primitives or user-defined types.

### Collection of primitive types

```xaml
<ContentPage.BindingContext>
    <local:ViewModel x:Name="viewModel" />
</ContentPage.BindingContext>

<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       AllowEditing="True" AutoGenerateColumnsMode="None"
                       SelectionUnit="Cell" SelectionMode="Single">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridComboBoxColumn BindingContext="{x:Reference viewModel}"
                                           HeaderText="Customer"
                                           ItemsSource="{Binding CustomerNames}"
                                           MappingName="Customer" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.Columns.Add(new DataGridComboBoxColumn()
{
    BindingContext = viewModel,
    MappingName = "Customer",
    ItemsSource = viewModel.CustomerNames,
    HeaderText = "Customer"
});
```

### Collection of user-defined types

Set `ItemsSource` to a custom collection. When `DisplayMemberPath` is not set, the column displays the `MappingName` property values.

- **DisplayMemberPath** - cell shows the `DisplayMemberPath` value when `ValueMemberPath` values contain the current `MappingName` value; otherwise the cell is blank. In edit mode the drop-down lists `DisplayMemberPath` values.
- **ValueMemberPath** - after editing, the `MappingName` property is set to the `ValueMemberPath` value of the selected item.

### Editable mode

`IsEditableMode` (default `false`) enables typed input.

```xaml
<syncfusion:DataGridComboBoxColumn HeaderText="Customer" IsEditableMode="True"
                                   ItemsSource="{Binding CustomerNames}" MappingName="Customer" />
```

```csharp
new DataGridComboBoxColumn() { MappingName = "Customer", ItemsSource = viewModel.CustomerNames, IsEditableMode = true };
```

### Suggestion mode

Auto-suggestion defaults to `StartsWith`. Set `SuggestionMode="Contains"` to match with `Contains`.

```xaml
<syncfusion:DataGridComboBoxColumn HeaderText="Customer" IsEditableMode="True" SuggestionMode="Contains"
                                   ItemsSource="{Binding CustomerNames}" MappingName="Customer" />
```

```csharp
new DataGridComboBoxColumn() { IsEditableMode = true, SuggestionMode = SuggestionMode.Contains /* ... */ };
```

### Clear button, drop-down width, filter suggestions

```xaml
<syncfusion:DataGridComboBoxColumn HeaderText="Customers" MappingName="Customer"
                                   ItemsSource="{Binding CustomerNames}"
                                   IsEditableMode="True"
                                   ShowClearButton="False"
                                   DropDownWidth="200"
                                   CanFilterSuggestions="True" />
```

- `ShowClearButton` - default `true`; has no effect in non-editable mode.
- `DropDownWidth` - drop-down width.
- `CanFilterSuggestions` - when `true`, filters suggestions as the user types.

## DataGridPickerColumn

Displays a list in an `SfPicker` when editing. `ItemsSource`, `DisplayMemberPath`, `ValueMemberPath`, and `ItemsSourceSelector` behave as in the ComboBox column.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}"
                       AllowEditing="True" SelectionMode="Single" SelectionUnit="Cell">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridPickerColumn HeaderText="Ship Country" MappingName="ShipCountry"
                                         ItemsSource="{Binding Countries}"/>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowEditing = true;
dataGrid.SelectionMode = DataGridSelectionMode.Single;
dataGrid.SelectionUnit = DataGridSelectionUnit.Cell;
dataGrid.Columns.Add(new DataGridPickerColumn()
{
    MappingName = "ShipCountry",
    HeaderText = "Ship Country",
    ItemsSource = viewModel.Countries
});
```

## Loading Different ItemsSource per Row (IItemsSourceSelector)

Use `ItemsSourceSelector` on `DataGridComboBoxColumn` or `DataGridPickerColumn`. For `DataGridMultiColumnComboBoxColumn`, use `ItemsSourceSelector` as shown in its section. Implement `IItemsSourceSelector.GetItemsSource(object record, object dataContext)`:

- `record` - the data object of the row
- `dataContext` - the binding context of the data grid

The example returns `ShipCity` items based on the row's `ShipCountry`:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <local:ItemSourceSelector x:Key="converter" />
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" AllowEditing="True"
                       AutoGenerateColumnsMode="None" SelectionUnit="Cell" SelectionMode="Single">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridComboBoxColumn ItemsSourceSelector="{StaticResource converter}"
                                           MappingName="ShipCity" HeaderText="Ship City" />
        <syncfusion:DataGridComboBoxColumn BindingContext="{x:Reference viewModel}"
                                           ItemsSource="{Binding CountryList}"
                                           MappingName="ShipCountry" HeaderText="Ship Country" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
public class ItemSourceSelector : IItemsSourceSelector
{
    public IEnumerable GetItemsSource(object record, object dataContext)
    {
        if (record == null) return null;

        var orderinfo = record as OrderInfo;
        var countryName = orderinfo.ShipCountry;
        var viewModel = dataContext as OrderInfoRepository;

        // Returns ShipCity collection based on ShipCountry.
        if (viewModel.ShipCities.ContainsKey(countryName))
        {
            string[] shipcities = null;
            viewModel.ShipCities.TryGetValue(countryName, out shipcities);
            return shipcities.ToList();
        }
        return null;
    }
}
```

The Picker column works the same way: replace `DataGridComboBoxColumn` with `DataGridPickerColumn` (the source example also sets `NavigationMode="Cell"` and `EditTapAction="OnDoubleTap"` on the grid).

## DataGridMultiColumnComboBoxColumn

Shows an enumeration as cell content and hosts `SfMultiColumnComboBox` in edit mode, with predefined columns in its drop-down (like `SfDataGrid`). Users select from the drop-down or type in the entry. Set `IsTextReadOnly="True"` to disable text editing.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" AllowEditing="True"
                       SelectionMode="Single" AutoGenerateColumnsMode="None" NavigationMode="Row">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridMultiColumnComboBoxColumn AutoGenerateColumnsMode="None"
                                                      MappingName="Product"
                                                      ItemsSource="{Binding OrderDetails}"
                                                      DisplayMember="Product"
                                                      ValueMember="Product"
                                                      HeaderText="Product">
            <syncfusion:DataGridMultiColumnComboBoxColumn.Columns>
                <syncfusion:DataGridTextColumn MappingName="Product" HeaderText="Product"/>
                <syncfusion:DataGridNumericColumn MappingName="ProductID" HeaderText="Product ID"/>
            </syncfusion:DataGridMultiColumnComboBoxColumn.Columns>
        </syncfusion:DataGridMultiColumnComboBoxColumn>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
var column = new DataGridMultiColumnComboBoxColumn()
{
    MappingName = "Product",
    HeaderText = "Product",
    ValueMember = "Product",
    DisplayMember = "Product",
    ItemsSource = viewModel.OrderDetails,
    AutoGenerateColumnsMode = AutoGenerateColumnsMode.None,
    Columns = new ColumnCollection()
    {
        new DataGridTextColumn() { MappingName = "Product" },
        new DataGridNumericColumn() { MappingName = "ProductID" }
    }
};
dataGrid.Columns.Add(column);
```

`SfDataGrid` raises `CurrentCellDropDownSelectionChanged` when `SelectedValue` changes; `CurrentCellDropDownSelectionChangedEventArgs` carries the changed cell info. `SelectedIndex` returns the selected index and `SelectedItem` the selected item.

### Options

- `AllowAutoComplete="True"` - autocompletes typed text against the source, matched on `DisplayMember`.
- `AllowIncrementalFiltering="True"` - filters drop-down items as the user types.
- `AllowCaseSensitiveFiltering="True"` - case-sensitive filtering.
- `AllowNullValue="True"` - allows null (nullable property types only).
- `PopupWidth` / `PopupHeight` - popup size. Defaults come from `PopupMinWidth` (200.0) and `PopupMinHeight` (300.0).
- `IsAutoPopupSize="True"` - popup width follows the actual `SfDataGrid` size.

### ItemsSourceSelector

Set `ItemsSourceSelector` (an `IItemsSourceSelector`, see above) to load different items per row:

```xaml
<ContentPage.Resources>
    <local:ItemsSourceSelector x:Key="itemSourceSelector"/>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}" AllowEditing="True"
                       SelectionMode="Single" AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridMultiColumnComboBoxColumn AutoGenerateColumnsMode="None"
                                                      DisplayMember="ShipCity"
                                                      HeaderText="Ship City"
                                                      ItemsSourceSelector="{StaticResource itemSourceSelector}"
                                                      MappingName="ShipCity"
                                                      ValueMember="ShipCity">
            <syncfusion:DataGridMultiColumnComboBoxColumn.Columns>
                <syncfusion:DataGridTextColumn HeaderText="Ship City" MappingName="ShipCity" />
                <syncfusion:DataGridCheckBoxColumn HeaderText="Is Online" MappingName="IsOnline" />
            </syncfusion:DataGridMultiColumnComboBoxColumn.Columns>
        </syncfusion:DataGridMultiColumnComboBoxColumn>
        <syncfusion:DataGridTextColumn MappingName="ShipCountry" HeaderText="Ship Country"/>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
internal class ItemsSourceSelector : IItemsSourceSelector
{
    public IEnumerable GetItemsSource(object record, object dataContext)
    {
        if (record == null) return null;

        var orderinfo = record as OrderInfoCollection;
        var countryName = orderinfo.ShipCountry;
        var viewModel = dataContext as OrdersViewModel;

        // Returns ShipCity collection based on ShipCountry.
        if (viewModel.ShipCityItemsSources.ContainsKey(countryName))
        {
            ObservableCollection<ShipCityEntry> shipCities = null;
            viewModel.ShipCityItemsSources.TryGetValue(countryName, out shipCities);
            return shipCities.ToList();
        }
        return null;
    }
}
```

## Gotchas

- Without `DisplayMemberPath`, ComboBox/Picker columns show `MappingName` values; with it, the cell is blank when no `ValueMemberPath` entry matches the current value.
- `ShowClearButton` on `DataGridComboBoxColumn` needs `IsEditableMode="True"`.
- `AllowNullValue` on the MultiColumnComboBox column requires a nullable property.
- If `PopupWidth`/`PopupHeight` are unset, the popup uses `PopupMinWidth` (200.0) and `PopupMinHeight` (300.0).
