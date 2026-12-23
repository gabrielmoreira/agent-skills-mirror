# Data Validation: Error Icon, Error Tip and Master-Details

Applies when `ValidationMode` is `InEdit` or `InView`. See [data-validation.md](data-validation.md) for validation basics.

## Table of Contents
- [Error Icon Customization](#error-icon-customization)
- [Error Tip Customization](#error-tip-customization)
- [Validation in Master-Details View](#validation-in-master-details-view)
- [Gotchas](#gotchas)

## Error Icon Customization

### Change Error Icon Color

Set `DataGridStyle.ErrorIconColor`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ValidationMode="InView">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ErrorIconColor="Orange"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ValidationMode = DataGridValidationMode.InView;
dataGrid.DefaultStyle.ErrorIconColor = Colors.Orange;
```

### Error Icon through Template

Set `SfDataGrid.ErrorIconTemplate`. The image source must reference a file in the project's Resources folder or an embedded resource.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ValidationMode="InView">
    <syncfusion:SfDataGrid.ErrorIconTemplate>
        <DataTemplate>
            <Image Source="error_icon.png"/>
        </DataTemplate>
    </syncfusion:SfDataGrid.ErrorIconTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ErrorIconTemplate = new DataTemplate(() =>
{
    return new Image() { Source = "error_icon.png" };
});
```

### Error Icon through Template Selector

Assign a `DataTemplateSelector` to `ErrorIconTemplate` to supply different templates for different invalid values.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="NorwayTemplate">
            <Image Source="error_icon.png"/>
        </DataTemplate>
        <DataTemplate x:Key="FranceTemplate">
            <Image Source="error_triangle.png"/>
        </DataTemplate>
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ValidationMode="InView">
    <syncfusion:SfDataGrid.ErrorIconTemplate>
        <local:ErrorIconTemplateSelector NorwayTemplate="{StaticResource NorwayTemplate}"
                                         FranceTemplate="{StaticResource FranceTemplate}"/>
    </syncfusion:SfDataGrid.ErrorIconTemplate>
</syncfusion:SfDataGrid>
```

```csharp
public class ErrorIconTemplateSelector : Microsoft.Maui.Controls.DataTemplateSelector
{
    public DataTemplate NorwayTemplate { get; set; }
    public DataTemplate FranceTemplate { get; set; }
    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        if (item is OrderInfo order)
            return order.Country == "Norway" ? NorwayTemplate : FranceTemplate;
        return FranceTemplate;
    }
}
```

## Error Tip Customization

### Change Error Tip Background and Text Color

Set `DataGridStyle.ErrorTipBackground` and `DataGridStyle.ErrorTipTextColor`.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ValidationMode="InView">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ErrorTipBackground="LightBlue"
                                  ErrorTipTextColor="Black"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.DefaultStyle.ErrorTipBackground = Colors.LightBlue;
dataGrid.DefaultStyle.ErrorTipTextColor = Colors.Black;
```

### Error Tip through Template

Set `SfDataGrid.ErrorTipTemplate` to personalize the tip shown for a cell with an error.

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       AllowEditing="True"
                       ValidationMode="InView">
    <syncfusion:SfDataGrid.ErrorTipTemplate>
        <DataTemplate>
            <Label Text="Delivery not available"
                   Background="Orange"
                   TextColor="Black"
                   Padding="2"/>
        </DataTemplate>
    </syncfusion:SfDataGrid.ErrorTipTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.ErrorTipTemplate = new DataTemplate(() =>
{
    return new Label()
    {
        Text = "Delivery Not available",
        Background = Colors.Orange,
        TextColor = Colors.Black,
        Padding = new Thickness(2),
    };
});
```

### Error Tip through Template Selector

Assign a `DataTemplateSelector` to `ErrorTipTemplate` for different tips per invalid value.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="NorwayTemplate">
            <Label Text="Delivery not available for Norway"
                   Background="Orange" TextColor="Black" Padding="2"/>
        </DataTemplate>
        <DataTemplate x:Key="FranceTemplate">
            <Label Text="Delivery not available for France"
                   Background="LightBlue" TextColor="Black" Padding="2"/>
        </DataTemplate>
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfDataGrid.ErrorTipTemplate>
    <local:ErrorTipTemplateSelector NorwayTemplate="{StaticResource NorwayTemplate}"
                                    FranceTemplate="{StaticResource FranceTemplate}"/>
</syncfusion:SfDataGrid.ErrorTipTemplate>
```

```csharp
public class ErrorTipTemplateSelector : Microsoft.Maui.Controls.DataTemplateSelector
{
    public DataTemplate NorwayTemplate { get; set; }
    public DataTemplate FranceTemplate { get; set; }
    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        if (item is OrderInfo order)
            return order.Country == "Norway" ? NorwayTemplate : FranceTemplate;
        return FranceTemplate;
    }
}
```

## Validation in Master-Details View

Built-in validation (`IDataErrorInfo`, `INotifyDataErrorInfo`, data annotations) and event-based validation work in details grids. Set `ValidationMode` on `DataGridViewDefinition.DataGrid`.

> **Note:** The parent model must contain a public collection property (the `RelationalColumn`) holding child records.

```csharp
public class Customer
{
    public int CustomerID { get; set; }
    public string CustomerName { get; set; }
    public List<Order> Orders { get; set; } // RelationalColumn property
}
```

```xaml
<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       SelectionMode="Single"
                       NavigationMode="Cell"
                       GridLinesVisibility="Both"
                       HeaderGridLinesVisibility="Both">
    <syncfusion:SfDataGrid.DetailsViewDefinition>
        <syncfusion:DataGridViewDefinition RelationalColumn="Orders">
            <syncfusion:DataGridViewDefinition.DataGrid>
                <syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid"
                                       ValidationMode="InView"
                                       AllowEditing="True"
                                       GridLinesVisibility="Both"
                                       HeaderGridLinesVisibility="Both"/>
            </syncfusion:DataGridViewDefinition.DataGrid>
        </syncfusion:DataGridViewDefinition>
    </syncfusion:SfDataGrid.DetailsViewDefinition>
</syncfusion:SfDataGrid>
```

```csharp
SfDataGrid detailsGrid = new SfDataGrid();
detailsGrid.ValidationMode = DataGridValidationMode.InView;
detailsGrid.AllowEditing = true;
detailsGrid.GridLinesVisibility = GridLinesVisibility.Both;
detailsGrid.HeaderGridLinesVisibility = GridLinesVisibility.Both;

DataGridViewDefinition viewDefinition = new DataGridViewDefinition();
viewDefinition.RelationalColumn = "Orders";
viewDefinition.DataGrid = detailsGrid;
dataGrid.DetailsViewDefinition.Add(viewDefinition);
```

For auto-generated relations, configure everything in `AutoGeneratingRelations`:

```csharp
dataGrid.AutoGenerateRelations = true;
dataGrid.AutoGeneratingRelations += dataGrid_AutoGeneratingRelations;

private void dataGrid_AutoGeneratingRelations(object sender, DataGridAutoGeneratingRelationsArgs e)
{
    e.DataGridViewDefinition.DataGrid.ValidationMode = DataGridValidationMode.InView;
    e.DataGridViewDefinition.DataGrid.AllowEditing = true;
    e.DataGridViewDefinition.DataGrid.GridLinesVisibility = GridLinesVisibility.Both;
    e.DataGridViewDefinition.DataGrid.HeaderGridLinesVisibility = GridLinesVisibility.Both;
    e.DataGridViewDefinition.DataGrid.CellValidating += FirstLevelNestedGrid_CellValidating;
    e.DataGridViewDefinition.DataGrid.CellValidated += FirstLevelNestedGrid_CellValidated;
    e.DataGridViewDefinition.DataGrid.RowValidating += FirstLevelNestedGrid_RowValidating;
    e.DataGridViewDefinition.DataGrid.RowValidated += FirstLevelNestedGrid_RowValidated;
}
```

### Cell Validation in Details Grid

Wire `CellValidating` / `CellValidated` on the child `ViewDefinition.DataGrid` (XAML attribute or `detailsGrid.CellValidating += ...`).

```xaml
<syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid"
                       ValidationMode="InView"
                       AllowEditing="True"
                       CellValidating="FirstLevelNestedGrid_CellValidating"
                       CellValidated="FirstLevelNestedGrid_CellValidated"/>
```

```csharp
private void FirstLevelNestedGrid_CellValidating(object sender, DataGridCellValidatingEventArgs e)
{
    if (e.NewValue.ToString().Equals("Packed"))
    {
        e.IsValid = false;
        e.ErrorMessage = "Packed cannot be passed";
    }
}

private void FirstLevelNestedGrid_CellValidated(object sender, DataGridCellValidatedEventArgs e)
{
    // Perform the required logic here
}
```

### Row Validation in Details Grid

Wire `RowValidating` / `RowValidated` the same way.

```xaml
<syncfusion:SfDataGrid x:Name="FirstLevelNestedGrid"
                       ValidationMode="InView"
                       AllowEditing="True"
                       RowValidating="FirstLevelNestedGrid_RowValidating"
                       RowValidated="FirstLevelNestedGrid_RowValidated"/>
```

```csharp
private void FirstLevelNestedGrid_RowValidating(object sender, DataGridRowValidatingEventArgs e)
{
    var data = e.RowData.GetType().GetProperty("Status").GetValue(e.RowData);

    if (data != null && data.ToString().Equals("Packed"))
    {
        e.IsValid = false;
        e.ErrorMessages.Add("Status", "Packed cannot be passed");
    }
}

private void FirstLevelNestedGrid_RowValidated(object sender, DataGridRowValidatedEventArgs e)
{
    // Perform the required logic here
}
```

## Gotchas

- Non-editable columns do not support custom validation through `CellValidating`. Built-in validation (`IDataErrorInfo`, `INotifyDataErrorInfo`, data annotations) still shows messages, but the cell cannot be edited, so validation applies only to existing data.
- Error icon image sources must be in the project's Resources folder or an embedded resource.
- In nested grids, `OriginalSource` on the `CellValidating`/`RowValidating` event args returns the DataGrid that fired the event.
