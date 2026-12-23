# Filtering UI and Popup Customization

Complements [sorting-filtering.md](sorting-filtering.md) (basic filtering, events) and [filter-row.md](filter-row.md).

## Table of Contents
- [View Filtering Notes](#view-filtering-notes)
- [Condition-Based Filtering](#condition-based-filtering)
- [Filter UI Types](#filter-ui-types)
- [Filter Mode](#filter-mode)
- [FilterBehavior](#filterbehavior)
- [Popup Size and Performance](#popup-size-and-performance)
- [Filter Icon](#filter-icon)
- [Popup Appearance](#popup-appearance)
- [Gotchas](#gotchas)

## View Filtering Notes

> **Note:** `View` is initialized when `ItemsSource` is set. Access `dataGrid.View` only after the grid has loaded and `ItemsSource` is assigned.

> **Note:** To refresh filtering for newly added rows or columns, set `SfDataGrid.View.LiveDataUpdateMode` to `LiveDataUpdateMode.AllowDataShaping`.

- Always call `View.RefreshFilter()` after setting `View.Filter`.
- `View.Filter` is **not supported** when `ItemsSource` is a `DataTable`; use UI filtering or convert to an `IEnumerable` of data objects.
- Filters are applied before sorting and grouping; clearing a filter re-applies sorting/grouping on the full dataset.

## Condition-Based Filtering

Drive `View.Filter` from a column `Picker` (including "All Columns"), a condition `Picker` (Equals, Does Not Equal, Contains), and filter text.

```xaml
<Grid>
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="150"/><ColumnDefinition Width="150"/><ColumnDefinition Width="150"/>
    </Grid.ColumnDefinitions>
    <Picker x:Name="columns" Grid.Column="0">
        <Picker.Items>
            <x:String>All Columns</x:String>
            <x:String>Order ID</x:String>
            <x:String>Customer ID</x:String>
            <x:String>Customer</x:String>
            <x:String>Ship City</x:String>
            <x:String>Ship Country</x:String>
        </Picker.Items>
        <Picker.SelectedItem><x:String>All Columns</x:String></Picker.SelectedItem>
    </Picker>
    <Picker x:Name="conditions" Grid.Column="1">
        <Picker.Items>
            <x:String>Equals</x:String>
            <x:String>Does Not Equal</x:String>
            <x:String>Contains</x:String>
        </Picker.Items>
    </Picker>
    <Button Grid.Column="2" Text="Filter" Clicked="Button_Clicked"/>
</Grid>
```

```csharp
public bool FilterRecords(object record)
{
    if (record is not OrderInfo orderInfo) return false;

    if (columns.SelectedItem.ToString() == "All Columns")
    {
        var text = FilterText.ToLower();
        if (conditions.SelectedItem.ToString() == "Contains")
            return orderInfo.OrderID.ToString().ToLower().Contains(text) ||
                   orderInfo.CustomerID.ToLower().Contains(text) ||
                   orderInfo.Customer.ToLower().Contains(text) ||
                   orderInfo.ShipCountry.ToLower().Contains(text) ||
                   orderInfo.ShipCity.ToLower().Contains(text);
        // Equals / Does Not Equal handled the same way with CheckEquals(...)
    }
    else
    {
        var prop = record.GetType().GetProperty(columns.SelectedItem.ToString().Replace(" ", ""));
        var value = prop?.GetValue(record, null);
        if (value == null) return false;
        if (conditions.SelectedItem.ToString() == "Equals") return FilterText.Equals(value.ToString());
        if (conditions.SelectedItem.ToString() != "Contains") return !FilterText.Equals(value.ToString());
        return value.ToString().ToLower().Contains(FilterText.ToLower());
    }
    return false;
}

private void Button_Clicked(object sender, EventArgs e)
{
    dataGrid.View.Filter = FilterRecords;
    dataGrid.View.RefreshFilter();
}
```

## Filter UI Types

`AllowFiltering="True"` shows a filter icon in column headers (popup menu on desktop, full page on mobile). Per-column: `DataGridColumn.AllowFiltering`.

- **Checkbox filter** - Excel-like list of unique values with a search field; only checked items stay visible.
- **Advanced filter** - condition-based options with value entry; options depend on column data type.

| Text filters (string) | Number filters (numeric) | Date filters (DateTime) |
|---|---|---|
| Equals, Does Not Equal, Begins With, Does Not Begin With, Ends With, Does Not End With, Contains, Does Not Contain, Empty, Not Empty, Null, Not Null | Equals, Does Not Equal, Less Than, Less Than Or Equal, Greater Than, Greater Than Or Equal, Null, Not Null | Equals, Does Not Equal, Before, Before Or Equal, After, After Or Equal, Null, Not Null (DatePicker for value) |

Text filtering is case-insensitive by default (`IsCaseSensitive` = `false`); users toggle case sensitivity with an icon in the advanced text filter (text filters only).

## Filter Mode

`DataGridFilterView.FilterMode` (type `DataGridFilterMode`): `CheckboxFilter`, `AdvancedFilter`, `Both` (default; button switches between them).

Whole grid via `SfDataGrid.FilterPopupStyle`:

```xaml
<ContentPage.Resources>
    <Style x:Key="filterViewStyle" TargetType="syncfusion:DataGridFilterView">
        <Setter Property="FilterMode" Value="AdvancedFilter"/>
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid AllowFiltering="True"
                       ItemsSource="{Binding OrderInfoCollection}"
                       FilterPopupStyle="{StaticResource filterViewStyle}"/>
```

```csharp
Style styles = new Style(typeof(DataGridFilterView));
styles.Setters.Add(new Setter() { Property = DataGridFilterView.FilterModeProperty, Value = DataGridFilterMode.AdvancedFilter });
dataGrid.FilterPopupStyle = styles;
```

Single column via `DataGridColumn.FilterPopupStyle`:

```xaml
<syncfusion:DataGridTextColumn MappingName="OrderID"
                               FilterPopupStyle="{StaticResource filterViewStyle}"/>
```

```csharp
dataGrid.Columns["OrderID"].FilterPopupStyle = styles;
```

## FilterBehavior

`FilterBehavior` decides the advanced-filter option set:

- `StringTyped` - text options regardless of data type (e.g. text filtering on numeric/date columns).
- `StronglyTyped` - options chosen from the column data type (default).

```xaml
<syncfusion:DataGridTextColumn MappingName="OrderID" FilterBehavior="StringTyped"/>
```

```csharp
dataGrid.Columns["OrderID"].FilterBehavior = FilterBehavior.StringTyped;
```

## Popup Size and Performance

Set on a `DataGridFilterView` style:

- `FilterPopupHeight`, `FilterPopupWidth` - popup dimensions.
- `SortOptionsVisibility` - hide sort options (they are only enabled when `SortingMode` is `Single` or `Multiple`; otherwise grayed out).
- `CanGenerateUniqueItems="False"` with `FilterMode="AdvancedFilter"` - replaces the ComboBox with a text entry for faster loading on large data.
- `AscendingSortString` / `DescendingSortString` - sort option text, set in `FilterItemsPopulating` via `e.FilterControl`.

```xaml
<Style x:Key="filterViewStyle" TargetType="syncfusion:DataGridFilterView">
    <Setter Property="FilterMode" Value="AdvancedFilter"/>
    <Setter Property="CanGenerateUniqueItems" Value="False"/>
    <Setter Property="FilterPopupHeight" Value="500"/>
    <Setter Property="FilterPopupWidth" Value="360"/>
    <Setter Property="SortOptionsVisibility" Value="false"/>
</Style>
```

```csharp
Style style = new Style(typeof(DataGridFilterView))
{
    Setters =
    {
        new Setter() { Property = DataGridFilterView.FilterModeProperty, Value = DataGridFilterMode.AdvancedFilter },
        new Setter() { Property = DataGridFilterView.CanGenerateUniqueItemsProperty, Value = false },
        new Setter() { Property = DataGridFilterView.FilterPopupHeightProperty, Value = 500 },
        new Setter() { Property = DataGridFilterView.FilterPopupWidthProperty, Value = 360 },
        new Setter() { Property = DataGridFilterView.SortOptionVisibilityProperty, Value = false }
    }
};
dataGrid.FilterPopupStyle = style;
```

```csharp
dataGrid.FilterItemsPopulating += (s, e) =>
{
    if (e.Column.MappingName == "Customer")
    {
        e.FilterControl.AscendingSortString = "Sort ascending";
        e.FilterControl.DescendingSortString = "Sort descending";
    }
};
```

`AllowBlankFilters` (default `true`) only affects the UI: advanced filter shows "Null"/"Not Null", checkbox filter shows "Blanks". `ImmediateUpdateColumnFilter="True"` applies changes immediately and replaces OK/Cancel with a "Done" button.

## Filter Icon

Color: `DataGridStyle.FilterIconColor`.

```csharp
dataGrid.DefaultStyle.FilterIconColor = Colors.DarkBlue;
```

Replace the icon with `SfDataGrid.FilterIconTemplate`:

```xaml
<syncfusion:SfDataGrid AllowFiltering="True" ItemsSource="{Binding OrderInfoCollection}">
    <syncfusion:SfDataGrid.FilterIconTemplate>
        <DataTemplate>
            <Image Source="filter.png"/>
        </DataTemplate>
    </syncfusion:SfDataGrid.FilterIconTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.FilterIconTemplate = new DataTemplate(() => new Image { Source = "filter.png" });
```

Different icons per column with a `DataTemplateSelector` (`item` is the `DataGridColumn`):

```xaml
<syncfusion:SfDataGrid.FilterIconTemplate>
    <local:FilterIconTemplateSelector IconTemplate1="{StaticResource FilterIcon1}"
                                      IconTemplate2="{StaticResource FilterIcon2}" />
</syncfusion:SfDataGrid.FilterIconTemplate>
```

```csharp
public class FilterIconTemplateSelector : DataTemplateSelector
{
    public DataTemplate? IconTemplate1 { get; set; }
    public DataTemplate? IconTemplate2 { get; set; }

    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        var column = item as DataGridColumn;
        if (column == null) return null;
        return column.MappingName == "OrderID" ? IconTemplate1 : IconTemplate2;
    }
}
```

## Popup Appearance

Assign a `DataGridStyle` to `SfDataGrid.DefaultStyle`:

```xaml
<syncfusion:SfDataGrid.DefaultStyle>
    <syncfusion:DataGridStyle FilterPopupIconColor="Maroon"
                              FilterPopupBackground="LightCyan"
                              FilterPopupOkButtonBackgroundColor="Purple"
                              FilterPopupCheckboxCheckedColor="ForestGreen" />
</syncfusion:SfDataGrid.DefaultStyle>
```

```csharp
dataGrid.DefaultStyle = new DataGridStyle
{
    FilterPopupIconColor = Colors.Maroon,
    FilterPopupBackground = Colors.LightCyan,
    FilterPopupOkButtonBackgroundColor = Colors.Purple,
    FilterPopupCheckboxCheckedColor = Colors.ForestGreen
};
```

| Property | Controls |
|---|---|
| `FilterPopupBackground` | Popup background (Brush) |
| `FilterPopupTextColor` | Popup text |
| `FilterPopupIconColor` | Popup icons |
| `FilterPopupDisabledIconColor` | Disabled clear-filter icon |
| `FilterPopupTopDividerColor` | Top divider line |
| `FilterPopupOkButtonBackgroundColor` / `FilterPopupOkButtonTextColor` / `FilterPopupOkButtonDisabledColor` | OK button |
| `FilterPopupCancelButtonBackgroundColor` / `FilterPopupCancelButtonTextColor` | Cancel button |
| `FilterPopupHeaderOkIconColor` / `FilterPopupHeaderCancelIconColor` | OK / Cancel-Close icons (mobile only) |
| `FilterPopupPlaceholderColor` | Placeholder in search bar, entry, combo boxes |
| `FilterPopupCheckboxCheckedColor` | Checked checkbox fill (checkbox filter) |
| `FilterPopupSearchBarIconColor` / `FilterPopupSearchBarStroke` | Search icon / border (checkbox filter) |
| `FilterPopupNoMatchesTextColor` | "No matches" label (checkbox filter) |
| `FilterPopupRadioButtonCheckedColor` / `FilterPopupRadioButtonUncheckedColor` | And/Or radio buttons (advanced) |
| `FilterPopupCaseSensitiveActiveColor` / `...InactiveColor` / `...HoverColor` | Case-sensitive icon states (advanced text) |
| `FilterPopupCalendarIconColor` | Calendar icon (advanced date) |
| `AdvanceFilterDropdownIconColor` | Dropdown icon in advanced header |
| `AdvanceFilterTypeDropdownIconColor` / `AdvanceFilterTypeDropdownStroke` | Filter type combo icon / border |
| `AdvanceFilterValueDropdownIconColor` / `AdvanceFilterValueDropdownStroke` | Filter value combo icon / border |

## Gotchas

- `FilterPopupHeaderOkIconColor` and `FilterPopupHeaderCancelIconColor` work only on mobile.
- `FilterBehavior` in the source lists only `StringTyped` and `StronglyTyped`; `NumberTyped`/`DateTyped` are not documented.
