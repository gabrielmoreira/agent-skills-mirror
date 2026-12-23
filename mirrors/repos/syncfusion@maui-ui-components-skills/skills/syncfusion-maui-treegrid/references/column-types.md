# Column Types in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Available Column Types](#available-column-types)
- [TreeGridColumn Base Properties](#treegridcolumn-base-properties)
- [DisplayBinding and Value Converters](#displaybinding-and-value-converters)
- [Width](#width)
- [Text Alignment and Padding](#text-alignment-and-padding)
- [Header Customization](#header-customization)
- [Hiding a Column](#hiding-a-column)
- [Formatting Values](#formatting-values)
- [TreeGridHyperlinkColumn](#treegridhyperlinkcolumn)
- [TreeGridTextColumn, Numeric, Date, CheckBox](#treegridtextcolumn-numeric-date-and-checkbox-columns)
- [TreeGridTemplateColumn](#treegridtemplatecolumn)
- [TreeGridImageColumn](#treegridimagecolumn)
- [TreeGridComboBoxColumn](#treegridcomboboxcolumn)
- [TreeGridPickerColumn](#treegridpickercolumn)

## Overview

The .NET MAUI `SfTreeGrid` supports a variety of column types, each designed to handle specific data formats and presentation requirements. By choosing the appropriate column type, you can effectively display hierarchical data based on your application's needs.

## Available Column Types

| Column Type | Renderer | Key | Description |
|-------------|----------|-----|-------------|
| `TreeGridTextColumn` | TreeGridTextCellRenderer | Text | Display text or alphanumeric values across rows in the hierarchical structure. |
| `TreeGridCheckBoxColumn` | TreeGridCheckBoxCellRenderer | CheckBox | Present boolean flags or toggle states with built-in checkbox controls for each node. |
| `TreeGridTemplateColumn` | TreeGridTemplateCellRenderer | Template | Create highly customizable cells with complex layouts, combining multiple controls and visual elements. |
| `TreeGridNumericColumn` | TreeGridNumericCellRenderer | Numeric | Render numerical values with formatting capabilities and numeric editing support. |
| `TreeGridDateColumn` | TreeGridDateCellRenderer | DateTime | Display temporal data including dates, times, and datetime values with format customization. |
| `TreeGridHyperlinkColumn` | TreeGridHyperlinkCellRenderer | Hyperlink | Display cell values as clickable links and handle or cancel navigation when a link is tapped. |
| `TreeGridImageColumn` | TreeGridImageCellRenderer | Image | Display images from an `ImageSource` property in each node. |
| `TreeGridComboBoxColumn` | TreeGridComboBoxCellRenderer | ComboBox | Display a value from a list of items and edit it using a combo box. |
| `TreeGridPickerColumn` | TreeGridPickerCellRenderer | Picker | Display a value from a list of items and edit it using a picker. |

### Choosing a column type

| Data to display | Use |
|-----------------|-----|
| Names, titles, alphanumeric text | `TreeGridTextColumn` |
| Numbers, currency, quantities | `TreeGridNumericColumn` |
| Dates and times | `TreeGridDateColumn` |
| Boolean flags / toggle states | `TreeGridCheckBoxColumn` |
| Custom layouts combining multiple controls | `TreeGridTemplateColumn` |
| Clickable links (URLs or custom navigation) | `TreeGridHyperlinkColumn` |
| Pictures from an `ImageSource` property | `TreeGridImageColumn` |
| Pick one value from a list, with optional typing and suggestions | `TreeGridComboBoxColumn` |
| Pick one value from a list using a popup/dialog picker | `TreeGridPickerColumn` |

## TreeGridColumn Base Properties

`TreeGridColumn` is the base column type inherited by all specialized column types. It provides the core functionality and key properties used across all columns.

| Property | Description |
|----------|-------------|
| `MappingName` | Links a column to a property in the data model. Sorting and filtering rely on this. |
| `HeaderText` | Specifies the text displayed in the column header. Defaults to `MappingName` if not set. |
| `Width` | Sets a manual column width. Falls back to `DefaultColumnWidth` when unset. |
| `Format` | Formats displayed values (e.g., `C2`, `N2`, `dd/MM/yyyy`). |
| `Visible` | Controls column visibility. Default is `True`. |
| `ColumnWidthMode` | Per-column sizing mode (overrides the grid-level setting). |
| `MinimumWidth` / `MaximumWidth` | Constrain auto-calculated widths. |
| `CellStyle` / `HeaderStyle` | Apply styles to cells and headers of this column. |
| `AllowSorting` | Enables/disables sorting for this column. Default `True`. |

## DisplayBinding and Value Converters

The `TreeGridColumn.DisplayBinding` property controls how data renders within cells. When you assign only `MappingName`, `SfTreeGrid` automatically generates an appropriate `DisplayBinding` based on that property name.

To transform or format the displayed data, attach value converters to the `DisplayBinding` property:

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <local:DisplayBindingConverter x:Key="displayBindingConverter" />
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children">

    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn MappingName="EmployeeID"
                                       DisplayBinding="{Binding EmployeeID,
                                       Converter={StaticResource displayBindingConverter}}" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
using System.Globalization;

public class DisplayBindingConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value != null)
            return "Employee : " + value.ToString();
        return null;
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
    {
        throw new NotImplementedException();
    }
}
```

## Width

Customize the width of each column using the `TreeGridColumn.Width` property. By default this property is unset, and the column renders based on the `DefaultColumnWidth` property.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       DefaultColumnWidth="150">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn MappingName="EmployeeID" Width="100" />
        <syncfusion:TreeGridTextColumn MappingName="EmployeeName" Width="200" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
// Auto-generated column
treeGrid.AutoGeneratingColumn += TreeGrid_AutoGeneratingColumn;

private void TreeGrid_AutoGeneratingColumn(object sender, TreeGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "EmployeeID")
    {
        e.Column.Width = 100;
    }
}

// Manually generated column
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridTextColumn() { MappingName = "EmployeeID", Width = 100 });
```

## Text Alignment and Padding

Configure text alignment for header cells and data row cells using `HeaderTextAlignment` and `CellTextAlignment`. The default alignment depends on the column type: numeric and date columns are right-aligned by default, while text columns are left-aligned.

```xaml
<syncfusion:TreeGridTextColumn MappingName="EmployeeID"
                               CellTextAlignment="Start"
                               CellPadding="10,0,0,0"
                               HeaderPadding="10,0,0,0" />
```

```csharp
TreeGridTextColumn employeeID = new TreeGridTextColumn();
employeeID.MappingName = "EmployeeID";
employeeID.CellTextAlignment = TextAlignment.Start;
employeeID.CellPadding = new Thickness(10, 0, 0, 0);
employeeID.HeaderPadding = new Thickness(10, 0, 0, 0);
```

## Header Customization

### HeaderText

Customize the display content of the header cell using the `HeaderText` property. If the header text is not defined, the `MappingName` is assigned to the header text and displayed as the column header.

### Header template

Customize the header cell using the `HeaderTemplate` property:

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn MappingName="EmployeeID" HeaderText="ID">
            <syncfusion:TreeGridTextColumn.HeaderTemplate>
                <DataTemplate>
                    <Label Text="{Binding ., StringFormat='ID'}" TextColor="Blue" FontAttributes="Bold"/>
                </DataTemplate>
            </syncfusion:TreeGridTextColumn.HeaderTemplate>
        </syncfusion:TreeGridTextColumn>
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

## Hiding a Column

Hide a particular column using the `TreeGridColumn.Visible` property. The default value is `True`.

> **Note:** Set the `Visible` property to `False` instead of setting column width to `0` to hide a column.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn MappingName="EmployeeID" />
        <syncfusion:TreeGridTextColumn MappingName="EmployeeName" />
        <syncfusion:TreeGridTextColumn MappingName="Department" Visible="false" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
// Auto-generated column
treeGrid.AutoGeneratingColumn += TreeGrid_AutoGeneratingColumn;

private void TreeGrid_AutoGeneratingColumn(object sender, TreeGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "EmployeeID")
    {
        e.Column.Visible = false;
    }
}

// Manually generated column
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridTextColumn() { MappingName = "EmployeeID", Visible = false });
```

## Formatting Values

Format values displayed in the `TreeGridColumn` using the `Format` property. The format string is applied to the underlying data type.

Common format strings:

| Format | Meaning | Example |
|--------|---------|---------|
| `C` or `C2` | Currency | $1,234.56 |
| `N` or `N2` | Number with decimals | 1,234.56 |
| `P` or `P2` | Percentage | 123.46% |
| `d` | Short date | 7/6/2026 |
| `dd/MM/yyyy` | Custom date | 06/07/2026 |
| `hh\:mm` | Time | 14:30 |

```xaml
<syncfusion:SfTreeGrid.Columns>
    <syncfusion:TreeGridTextColumn MappingName="Salary" Format="C2" />
</syncfusion:SfTreeGrid.Columns>
```

```csharp
treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "Salary",
    Format = "C2"  // Displays as $1,234.56
});

treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "JoiningDate",
    Format = "dd/MM/yyyy"
});

treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "Bonus",
    Format = "P2"  // Displays as 25.50%
});
```

### Format a column using a converter

You can also customize the format of a particular column using a converter when the built-in format strings are insufficient for complex transformations.

```xaml
<ContentPage.Resources>
    <local:SalaryConverter x:Key="salaryConverter"/>
</ContentPage.Resources>

<syncfusion:TreeGridTextColumn MappingName="Salary"
                               DisplayBinding="{Binding Salary,
                               Converter={StaticResource salaryConverter}}" />
```

```csharp
public class SalaryConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value != null && value is double salary)
        {
            return salary.ToString("C2");
        }
        return string.Empty;
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
    {
        throw new NotImplementedException();
    }
}
```

> **Note:** For auto-generated columns, apply formatting by handling the `SfTreeGrid.AutoGeneratingColumn` event.

### Formatting with a different culture

Use `TreeGridColumn.CultureInfo` to apply a different culture to a column. The column formats the value based on the type of the associated property.

```csharp
treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "EmployeeName",
    CultureInfo = new CultureInfo("en-US"),
});

treeGrid.Columns.Add(new TreeGridTextColumn()
{
    MappingName = "EmployeeID",
    Format = "N",
    CultureInfo = new CultureInfo("en-GB"),
});
```

For auto-generated columns, handle `AutoGeneratingColumn`:

```csharp
treeGrid.AutoGeneratingColumn += treeGrid_AutoGeneratingColumn;

private void treeGrid_AutoGeneratingColumn(object sender, TreeGridAutoGeneratingColumnEventArgs e)
{
    if (e.Column.MappingName == "EmployeeID")
    {
        e.Column.CultureInfo = new CultureInfo("en-GB");
        e.Column.Format = "N";
    }
}
```

## TreeGridTextColumn, Numeric, Date and CheckBox columns

`TreeGridTextColumn` is the default column type for text and numeric content. `TreeGridNumericColumn` presents numbers with formatting and numeric editing. `TreeGridDateColumn` handles date/time values with a date picker and format customization. `TreeGridCheckBoxColumn` shows a native checkbox for boolean values.

```xaml
<syncfusion:SfTreeGrid.Columns>
    <syncfusion:TreeGridTextColumn HeaderText="Employee Name" MappingName="Name" />
    <syncfusion:TreeGridNumericColumn HeaderText="Salary" MappingName="Salary" Format="C2" />
    <syncfusion:TreeGridDateColumn HeaderText="Date of Joining" MappingName="DOJ" Format="dd/MM/yyyy" />
    <syncfusion:TreeGridCheckBoxColumn HeaderText="Available" MappingName="IsAvailable" />
</syncfusion:SfTreeGrid.Columns>
```

## TreeGridTemplateColumn

`TreeGridTemplateColumn` lets you define custom cell layouts with `CellTemplate`.

```xaml
<syncfusion:TreeGridTemplateColumn HeaderText="Details" MappingName="EmployeeID">
    <syncfusion:TreeGridTemplateColumn.CellTemplate>
        <DataTemplate>
            <Grid Padding="5" ColumnDefinitions="*,*" ColumnSpacing="10">
                <Label Text="{Binding EmployeeName}" VerticalOptions="Center" FontAttributes="Bold"/>
                <Label Text="{Binding Department}" Grid.Column="1" VerticalOptions="Center" TextColor="Gray"/>
            </Grid>
        </DataTemplate>
    </syncfusion:TreeGridTemplateColumn.CellTemplate>
</syncfusion:TreeGridTemplateColumn>
```

### Load view through template selector

Assign a `DataTemplateSelector` to `CellTemplate` to choose templates based on data.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="lowTemplate">
            <Grid Padding="5" Background="#5BC0EB">
                <Label Text="{Binding Salary}" HorizontalTextAlignment="Center"
                       VerticalTextAlignment="Center" TextColor="White" FontAttributes="Bold"/>
            </Grid>
        </DataTemplate>
        <!-- averageTemplate and highTemplate are defined the same way -->
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:TreeGridTemplateColumn MappingName="Salary" HeaderText="Salary">
    <syncfusion:TreeGridTemplateColumn.CellTemplate>
        <local:SalaryTemplateSelector Low="{StaticResource lowTemplate}"
                                      Average="{StaticResource averageTemplate}"
                                      High="{StaticResource highTemplate}" />
    </syncfusion:TreeGridTemplateColumn.CellTemplate>
</syncfusion:TreeGridTemplateColumn>
```

```csharp
public class SalaryTemplateSelector : DataTemplateSelector
{
    public DataTemplate Low { get; set; }
    public DataTemplate Average { get; set; }
    public DataTemplate High { get; set; }

    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        var employee = item as EmployeeModel;
        if (employee != null)
        {
            double salary = employee.Salary;
            if (salary < 50000)
                return Low;
            else if (salary < 100000)
                return Average;
            else
                return High;
        }
        return Average;
    }
}
```

## TreeGridHyperlinkColumn

`TreeGridHyperlinkColumn` derives from `TreeGridTextColumn` and inherits all its properties. It displays the value as a clickable link and lets users trigger navigation by tapping it. Cell and header text are aligned to the start by default.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridHyperlinkColumn HeaderText="City"
                                            MappingName="City" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.EmployeeCollection;
treeGrid.ChildPropertyName = "Children";
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridHyperlinkColumn()
{
    MappingName = "City",
    HeaderText = "City"
});
```

### Handling navigation

Tapping a hyperlink cell raises `SfTreeGrid.CurrentCellRequestNavigating` with `TreeGridCurrentCellRequestNavigatingEventArgs`. If the event is not canceled and the text is a well-formed absolute URI, the TreeGrid opens it with the default launcher. For any other text nothing is opened unless you handle the event.

| Property | Type | Description |
|---|---|---|
| `NavigateText` | `string` | Text of the tapped cell: the `DisplayBinding` value if defined, otherwise the value bound to `MappingName`. (read-only) |
| `Record` | `object?` | Data object of the row containing the link. (read-only) |
| `RowIndex` | `int` | Row index of the tapped cell. (read-only) |
| `ColumnIndex` | `int` | Column index of the tapped cell. (read-only) |
| `Cancel` | `bool` | Set to `true` to cancel the default navigation. |

```csharp
treeGrid.CurrentCellRequestNavigating += OnCurrentCellRequestNavigating;

private async void OnCurrentCellRequestNavigating(object? sender, TreeGridCurrentCellRequestNavigatingEventArgs e)
{
    // Handle the navigation in the application and skip the default behavior.
    e.Cancel = true;
    await Launcher.OpenAsync(new Uri("https://en.wikipedia.org/wiki/" + e.NavigateText));
}
```

To only block navigation:

```csharp
treeGrid.CurrentCellRequestNavigating += (sender, e) =>
{
    e.Cancel = true;
};
```

### Appearance

Set `TreeGridStyle.HyperlinkTextColor` through `DefaultStyle`. The default is `#6750A4`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle HyperlinkTextColor="Orange" />
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle = new TreeGridStyle
{
    HyperlinkTextColor = Colors.Orange
};
```

> The link text is underlined and recolored while the pointer is over it or the cell is pressed. This hover color is not configurable through a public API.

### Hyperlink public API summary

| API | Description |
|---|---|
| `TreeGridHyperlinkColumn` | Renders cell values as hyperlinks; no own members, inherits `TreeGridTextColumn`. |
| `TreeGridHyperlinkCellRenderer` | Renderer registered for the `Hyperlink` cell type. |
| `SfTreeGrid.CurrentCellRequestNavigating` | Event raised when a hyperlink is tapped. |
| `SfTreeGrid.HandleHyperlinkNavigation(string text, RowColumnIndex rowColumnIndex, object rowData)` | Raises `CurrentCellRequestNavigating` for the text and opens it when it is a well-formed absolute URI and the event is not canceled. Does nothing for empty text. |
| `TreeGridStyle.HyperlinkTextColor` | Hyperlink text color. |

## TreeGridImageColumn

`TreeGridImageColumn` derives from `TreeGridColumn` and displays an image as the cell content. The property bound through `MappingName` must be of type `ImageSource`.

Images can be loaded in four ways:

- **FromFile**: specify the file path.
- **FromResource**: use an embedded resource.
- **FromStream**: load from a `byte[]` array.
- **FromUri**: load from a web service or website.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridImageColumn HeaderText="EmployeeImage"
                                        MappingName="Image" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.EmployeeCollection;
treeGrid.ChildPropertyName = "Children";
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridImageColumn()
{
    MappingName = "Photo",
    HeaderText = "Photo"
});

public class EmployeeModel
{
    public ImageSource Photo { get; set; } = ImageSource.FromFile("employee.png");
}
```

### Aspect

`TreeGridImageColumn.Aspect` controls image sizing in the cell. It accepts MAUI `Aspect` values; default `AspectFit`.

- **AspectFit** (default): fits the cell, keeps aspect ratio.
- **AspectFill**: fills the cell, keeps aspect ratio; content may be clipped.
- **Fill**: stretches to fill, ignoring aspect ratio.

```xaml
<syncfusion:TreeGridImageColumn MappingName="Photo"
                                HeaderText="Photo"
                                Aspect="AspectFill" />
```

```csharp
treeGrid.Columns.Add(new TreeGridImageColumn()
{
    MappingName = "Photo",
    HeaderText = "Photo",
    Aspect = Aspect.AspectFill
});
```

> The image margin comes from the column's `CellPadding`. Change `CellPadding` to adjust the space around the image.

### Image public API summary

| API | Description |
|---|---|
| `TreeGridImageColumn` | Displays `ImageSource` values. |
| `TreeGridImageColumn.Aspect` / `AspectProperty` | Image sizing in the cell. Default `Aspect.AspectFit`. |
| `TreeGridImageCellRenderer` | Renderer registered for the `Image` cell type. |
| `SfTreeGridImage` | The `Image` control used in each cell. |

## TreeGridComboBoxColumn

`TreeGridComboBoxColumn` inherits all properties of `TreeGridColumn`. It displays a value from a list of items in the cell and hosts an `SfComboBox` in edit mode. Set the `ItemsSource` property to supply the combo box data.

To edit the column, set `SfTreeGrid.AllowEditing` to `true`. To enable or disable editing for a single column, set that column's `AllowEditing` to `true` or `false`. By default, editing begins on a double tap; change this with `SfTreeGrid.EditTapAction`.

The column can be populated with a collection of primitive types or a collection of user-defined types.

### ComboBox: collection of primitive types

Set `ItemsSource` to a simple collection such as a collection of strings.

```xaml
<ContentPage.BindingContext>
    <local:EmployeeInfoViewModel x:Name="viewModel" />
</ContentPage.BindingContext>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridComboBoxColumn HeaderText="Department"
                                           MappingName="Department"
                                           ItemsSource="{Binding Departments}" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowEditing = true;
treeGrid.Columns.Add(new TreeGridComboBoxColumn()
{
    HeaderText = "Department",
    MappingName = "Department",
    ItemsSource = viewModel.Departments
});
this.Content = treeGrid;
```

> **Note:** `Departments` is an `ObservableCollection<string>` in the view model. The column resolves its `ItemsSource` binding against the `BindingContext` of the `SfTreeGrid`.

### ComboBox: collection of user-defined types

Set `ItemsSource` to a collection of custom objects and use:

- `DisplayMemberPath`: the item property shown in the cell and in the drop-down. If not set, the column displays the `MappingName` value.
- `ValueMemberPath`: the item property compared with the row's `MappingName` value, and written back to the `MappingName` property when an item is selected.

**Display member path:** the column compares the row's `MappingName` value with the `ValueMemberPath` value of each item. If an item matches, the cell displays that item's `DisplayMemberPath` value; otherwise the cell is blank. In edit mode, the drop-down lists the `DisplayMemberPath` values of all items.

**Value member path:** when editing completes, the row's `MappingName` property is set to the `ValueMemberPath` value of the selected item.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True">
    <syncfusion:TreeGridComboBoxColumn HeaderText="Department"
                                       MappingName="DepartmentID"
                                       ItemsSource="{Binding DepartmentCollection}"
                                       DisplayMemberPath="DepartmentName"
                                       ValueMemberPath="DepartmentID" />
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.Columns.Add(new TreeGridComboBoxColumn()
{
    HeaderText = "Department",
    MappingName = "DepartmentID",
    ItemsSource = viewModel.DepartmentCollection,
    DisplayMemberPath = "DepartmentName",
    ValueMemberPath = "DepartmentID"
});
```

### ComboBox: different items for each row

Use the `ItemsSourceSelector` property and assign an object that implements `IItemsSourceSelector`. Its `GetItemsSource` method receives:

- `record`: the data object of the row.
- `dataContext`: the binding context of the TreeGrid.

The following example returns the `City` items based on the row's `Country` value.

```xaml
<ContentPage.Resources>
    <local:ItemSourceSelector x:Key="converter" />
</ContentPage.Resources>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowEditing="True">
    <syncfusion:TreeGridComboBoxColumn HeaderText="Country"
                                       MappingName="Country"
                                       ItemsSource="{Binding ShipCountry}" />
    <syncfusion:TreeGridComboBoxColumn HeaderText="City"
                                       MappingName="City"
                                       ItemsSourceSelector="{StaticResource converter}" />
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.Columns.Add(new TreeGridComboBoxColumn()
{
    HeaderText = "City",
    MappingName = "City",
    ItemsSourceSelector = new ItemSourceSelector()
});

public class ItemSourceSelector : IItemsSourceSelector
{
    public IEnumerable GetItemsSource(object record, object dataContext)
    {
        if (record == null)
        {
            return null;
        }

        var employeeInfo = record as EmployeeInfo;
        var countryName = employeeInfo.Country;
        var viewModel = dataContext as EmployeeViewModel;

        // Returns ShipCity collection based on ShipCountry.
        if (viewModel.ShipCity.ContainsKey(countryName))
        {
            string[] shipcities = null;
            viewModel.ShipCity.TryGetValue(countryName, out shipcities);
            return shipcities.ToList();
        }

        return null;
    }
}
```

> **Note:** The source's C# snippet assigned the selector to `ItemsSource` and had unbalanced parentheses; the correct property is `ItemsSourceSelector`, as shown above.

### ComboBox: editable mode, suggestions, clear button, drop-down width

```xaml
<syncfusion:TreeGridComboBoxColumn HeaderText="Department"
                                   MappingName="Department"
                                   ItemsSource="{Binding Departments}"
                                   IsEditableMode="True"
                                   SuggestionMode="Contains"
                                   CanFilterSuggestions="True"
                                   ShowClearButton="False"
                                   DropDownWidth="200" />
```

```csharp
treeGrid.Columns.Add(new TreeGridComboBoxColumn()
{
    HeaderText = "Department",
    MappingName = "Department",
    ItemsSource = viewModel.Departments,
    IsEditableMode = true,
    SuggestionMode = ComboBoxTextSearchMode.Contains,
    CanFilterSuggestions = true,
    ShowClearButton = false,
    DropDownWidth = 200
});
```

| Property | Default | Description |
|---|---|---|
| `IsEditableMode` | `false` | Allows the user to type text in the combo box. Otherwise the user only picks from the suggestion list. |
| `SuggestionMode` | `StartsWith` | How suggestions are matched, using the `ComboBoxTextSearchMode` enum (for example `Contains`). |
| `CanFilterSuggestions` | `false` | Filters the drop-down list as the user types. |
| `ShowClearButton` | `true` | Shows the clear button that removes the entered input. Has no effect when `IsEditableMode` is `false`. |
| `DropDownWidth` | `-1` | Width of the combo box drop-down. |

## TreeGridPickerColumn

`TreeGridPickerColumn` inherits all properties of `TreeGridColumn`. It displays a value from a list of items in the cell and hosts an `SfPicker` in edit mode. Header and cell text are aligned to the start by default. The picker opens as a popup relative to the cell on desktop platforms, and as a dialog with **OK** and **Cancel** buttons on mobile platforms. Set `SfTreeGrid.AllowEditing` to `true` to edit the column.

> **Note:** On mobile platforms, the value is written back only when **OK** is tapped; **Cancel** discards the selection.

### Picker: collection of primitive types

Bind `ItemsSource` to a simple collection such as `ObservableCollection<string>`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridPickerColumn HeaderText="Country"
                                         MappingName="Country"
                                         ItemsSource="{Binding Countries}" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowEditing = true;
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridPickerColumn()
{
    HeaderText = "Country",
    MappingName = "Country",
    ItemsSource = viewModel.Countries
});

public class EmployeeViewModel
{
    public ObservableCollection<Employee> EmployeeCollection { get; set; }
    public ObservableCollection<string> Countries { get; set; }

    public EmployeeViewModel()
    {
        Countries = new ObservableCollection<string> { "Canada", "France", "Germany", "UK", "USA" };
    }
}
```

### Picker: collection of user-defined types

Set `ItemsSource` to a collection of custom objects. If `DisplayMemberPath` is not set, the column displays the `MappingName` values.

- `DisplayMemberPath`: the item property shown in the cell and the picker list. The column compares the row's `MappingName` value with each item's `ValueMemberPath`; on a match the cell shows that item's `DisplayMemberPath` value, otherwise the cell is blank.
- `ValueMemberPath`: the item property written back to the row's `MappingName` property when editing finishes.

### Picker: different items for each row

Set `ItemsSourceSelector` to a class implementing `IItemsSourceSelector`. `GetItemsSource(object record, object dataContext)` receives the row's data object and the `SfTreeGrid` binding context. The following example returns `City` items based on the row's `Country`.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <local:CityItemsSourceSelector x:Key="citySelector" />
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AllowEditing="True"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridPickerColumn HeaderText="Country"
                                         MappingName="Country"
                                         ItemsSource="{Binding Countries}" />
        <syncfusion:TreeGridPickerColumn HeaderText="City"
                                         MappingName="City"
                                         ItemsSourceSelector="{StaticResource citySelector}" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
public class CityItemsSourceSelector : IItemsSourceSelector
{
    public IEnumerable GetItemsSource(object record, object dataContext)
    {
        if (record == null)
        {
            return null;
        }

        var employee = record as Employee;
        var viewModel = dataContext as EmployeeViewModel;

        if (viewModel.CountryCities.TryGetValue(employee.Country, out var cities))
        {
            return cities;
        }

        return null;
    }
}
```

