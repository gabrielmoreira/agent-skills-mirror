# Stacked Headers in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Adding Stacked Headers](#adding-stacked-headers)
- [Adding Child Columns Dynamically](#adding-child-columns-dynamically)
- [Removing Child Columns Dynamically](#removing-child-columns-dynamically)
- [Changing Stacked Header Row Height](#changing-stacked-header-row-height)
- [Styling Stacked Headers](#styling-stacked-headers)
- [Conditional Styling](#conditional-styling)
- [Customizing with Templates](#customizing-with-templates)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` can display additional unbound, multiple or multilevel header rows, called `StackedHeaderRows`, that span several columns. Use them to group related columns under a common category.

| API | Description |
|---|---|
| `SfTreeGrid.StackedHeaderRows` | Collection of `TreeGridStackedHeaderRow`. |
| `TreeGridStackedHeaderRow.Columns` | Collection of `TreeGridStackedColumn` in that row. |
| `TreeGridStackedColumn.ColumnMappingNames` | Comma-separated mapping names of the grouped columns. |
| `TreeGridStackedColumn.MappingName` | Unique identifier of the stacked column. |
| `TreeGridStackedColumn.Text` | Text shown in the stacked header cell. |
| `TreeGridStackedColumn.Template` | `DataTemplate` (or `DataTemplateSelector`) for custom content. |

## Adding Stacked Headers

1. Create a `TreeGridStackedHeaderRow` per stacked row.
2. Create `TreeGridStackedColumn` instances and set `ColumnMappingNames`.
3. Set `Text` (and `MappingName`).
4. Add the columns to the row's `Columns`.
5. Add the row to `SfTreeGrid.StackedHeaderRows`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children">
    <syncfusion:SfTreeGrid.StackedHeaderRows>
        <syncfusion:TreeGridStackedHeaderRow>
            <syncfusion:TreeGridStackedHeaderRow.Columns>
                <syncfusion:TreeGridStackedColumn ColumnMappingNames="FirstName,LastName,EmployeeId,Salary"
                                                  Text="Organization Overview"
                                                  MappingName="OrganizationOverview"/>
            </syncfusion:TreeGridStackedHeaderRow.Columns>
        </syncfusion:TreeGridStackedHeaderRow>

        <syncfusion:TreeGridStackedHeaderRow>
            <syncfusion:TreeGridStackedHeaderRow.Columns>
                <syncfusion:TreeGridStackedColumn ColumnMappingNames="FirstName,LastName"
                                                  Text="Personal Details"
                                                  MappingName="PersonalDetails"/>
                <syncfusion:TreeGridStackedColumn ColumnMappingNames="EmployeeId,Salary"
                                                  Text="Work Details"
                                                  MappingName="WorkDetails"/>
            </syncfusion:TreeGridStackedHeaderRow.Columns>
        </syncfusion:TreeGridStackedHeaderRow>
    </syncfusion:SfTreeGrid.StackedHeaderRows>
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = employeeViewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";

// First level stacked header row
var topStackedRow = new TreeGridStackedHeaderRow();
topStackedRow.Columns.Add(new TreeGridStackedColumn()
{
    ColumnMappingNames = "FirstName,LastName,EmployeeId,Salary",
    Text = "Organization Overview",
    MappingName = "OrganizationOverview",
});
treeGrid.StackedHeaderRows.Add(topStackedRow);

// Second level stacked header row
var subStackedRow = new TreeGridStackedHeaderRow();
subStackedRow.Columns.Add(new TreeGridStackedColumn()
{
    ColumnMappingNames = "FirstName,LastName",
    Text = "Personal Details",
    MappingName = "PersonalDetails",
});
subStackedRow.Columns.Add(new TreeGridStackedColumn()
{
    ColumnMappingNames = "EmployeeId,Salary",
    Text = "Work Details",
    MappingName = "WorkDetails",
});
treeGrid.StackedHeaderRows.Add(subStackedRow);

this.Content = treeGrid;
```

## Adding Child Columns Dynamically

Append a mapping name to `ColumnMappingNames` at runtime.

```csharp
var existingMappings = treeGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames;
treeGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames = existingMappings + ",Salary";
```

## Removing Child Columns Dynamically

```csharp
var columnsList = treeGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames.Split(',').ToList();
columnsList.Remove("Salary");
treeGrid.StackedHeaderRows[0].Columns[0].ColumnMappingNames = string.Join(",", columnsList);
```

## Changing Stacked Header Row Height

`SfTreeGrid.HeaderRowHeight` applies to all header rows, including stacked ones.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       HeaderRowHeight="60">
    <!-- StackedHeaderRows as above -->
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.HeaderRowHeight = 60;
```

Customize individual stacked rows with `QueryRowHeight`:

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       QueryRowHeight="treeGrid_QueryRowHeight" ... />
```

```csharp
private void treeGrid_QueryRowHeight(object sender, TreeGridQueryRowHeightEventArgs e)
{
    if (e.RowIndex < treeGrid.StackedHeaderRows.Count) // Customize logic as required.
    {
        e.Height = 70;
        e.Handled = true;
    }
}
```

## Styling Stacked Headers

### DefaultStyle

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle StackedHeaderRowBackground="#5B91A3"
                                  StackedHeaderRowTextColor="White"/>
    </syncfusion:SfTreeGrid.DefaultStyle>
    <!-- StackedHeaderRows -->
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.StackedHeaderRowBackground = Color.FromArgb("#5B91A3");
treeGrid.DefaultStyle.StackedHeaderRowTextColor = Colors.White;
```

### Font customization

```xaml
<syncfusion:SfTreeGrid.DefaultStyle>
    <syncfusion:TreeGridStyle StackedHeaderRowFontSize="20"
                              StackedHeaderRowFontFamily="Helvetica Neue"
                              StackedHeaderRowFontAttributes="Bold"/>
</syncfusion:SfTreeGrid.DefaultStyle>
```

```csharp
treeGrid.DefaultStyle.StackedHeaderRowFontSize = 20;
treeGrid.DefaultStyle.StackedHeaderRowFontFamily = "Helvetica Neue";
treeGrid.DefaultStyle.StackedHeaderRowFontAttributes = FontAttributes.Bold;
```

### Implicit style

Target `TreeGridStackedHeaderCell`:

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:TreeGridStackedHeaderCell">
        <Setter Property="Background" Value="#F2F4F7"/>
        <Setter Property="TextColor" Value="Black"/>
        <Setter Property="FontAttributes" Value="Bold"/>
        <Setter Property="FontSize" Value="14"/>
        <Setter Property="FontFamily" Value="Roboto-Medium"/>
    </Style>
</ContentPage.Resources>
```

## Conditional Styling

Use a converter bound to the cell itself to choose a color from `CellValue`.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <local:CellStyleConverter x:Key="cellStyleConverter"/>
        <Style TargetType="syncfusion:TreeGridStackedHeaderCell">
            <Setter Property="Background"
                    Value="{Binding Source={RelativeSource Mode=Self}, Converter={StaticResource Key=cellStyleConverter}}"/>
            <Setter Property="FontFamily" Value="Roboto-Medium"/>
            <Setter Property="FontAttributes" Value="Bold"/>
        </Style>
    </ResourceDictionary>
</ContentPage.Resources>
```

```csharp
public class CellStyleConverter : IValueConverter
{
    public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        if (value is TreeGridStackedHeaderCell cell && cell.CellValue != null)
        {
            return cell.CellValue.ToString() switch
            {
                "Organization Overview" => Color.FromArgb("#BEBFC5"),
                "Personal Details" => Color.FromArgb("#91A3B0"),
                "Work Details" => Color.FromArgb("#E6E6FA"),
                _ => Color.FromArgb("#FFFFFF")
            };
        }
        return Color.FromArgb("#FFFFFF");
    }

    public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
    {
        throw new NotImplementedException();
    }
}
```

## Customizing with Templates

Set `TreeGridStackedColumn.Template` to a `DataTemplate` (or `DataTemplateSelector`). When `Template` is set, `Text` and the stacked header font/text color from `DefaultStyle` are not applied to the cell content.

```xaml
<syncfusion:TreeGridStackedColumn ColumnMappingNames="EmployeeId,Salary">
    <syncfusion:TreeGridStackedColumn.Template>
        <DataTemplate>
            <Grid BackgroundColor="#7d8597"
                  Padding="10"
                  ColumnDefinitions="40,*"
                  ColumnSpacing="20">
                <Image Grid.Column="0"
                       Source="Image0.png"
                       HeightRequest="20"
                       WidthRequest="20"
                       Margin="10,0,0,0"/>
                <Label Grid.Column="1"
                       Text="Work Details"
                       FontAttributes="Bold"
                       TextColor="White"
                       HorizontalTextAlignment="Start"
                       VerticalTextAlignment="Center"
                       HorizontalOptions="Fill"
                       VerticalOptions="Center"/>
            </Grid>
        </DataTemplate>
    </syncfusion:TreeGridStackedColumn.Template>
</syncfusion:TreeGridStackedColumn>
```

```csharp
var workDetailsTemplate = new DataTemplate(() =>
{
    Grid grid = new Grid
    {
        BackgroundColor = Color.FromArgb("#7d8597"),
        Padding = new Thickness(10),
        ColumnSpacing = 20,
        ColumnDefinitions =
        {
            new ColumnDefinition { Width = 40 },
            new ColumnDefinition { Width = GridLength.Star }
        }
    };
    Image image = new Image { Source = "Image0.png", HeightRequest = 20, WidthRequest = 20, Margin = new Thickness(10, 0, 0, 0) };
    Grid.SetColumn(image, 0);
    Label label = new Label
    {
        Text = "Work Details",
        FontAttributes = FontAttributes.Bold,
        TextColor = Colors.White,
        HorizontalTextAlignment = TextAlignment.Start,
        VerticalTextAlignment = TextAlignment.Center,
        HorizontalOptions = LayoutOptions.Fill,
        VerticalOptions = LayoutOptions.Center
    };
    Grid.SetColumn(label, 1);
    grid.Children.Add(image);
    grid.Children.Add(label);
    return grid;
});

subStackedRow.Columns.Add(new TreeGridStackedColumn()
{
    ColumnMappingNames = "EmployeeId,Salary",
    MappingName = "WorkDetails",
    Template = workDetailsTemplate
});
```

## Gotchas

| Situation | Guidance |
|---|---|
| Multilevel headers | Add one `TreeGridStackedHeaderRow` per level; the first added is the top level. |
| `ColumnMappingNames` format | Comma-separated, no spaces, matching column `MappingName` values. |
| Template ignores `Text`/font | Expected; style the template content itself. |
| Row height of stacked rows | `HeaderRowHeight` for all, `QueryRowHeight` with `e.RowIndex < StackedHeaderRows.Count` for individual rows. |
