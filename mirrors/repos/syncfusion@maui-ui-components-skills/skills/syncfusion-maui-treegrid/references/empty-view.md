# Empty View in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Display a String](#display-a-string)
- [Display a View](#display-a-view)
- [Using EmptyViewTemplate](#using-emptyviewtemplate)
- [Using DataTemplateSelector](#using-datatemplateselector)
- [EmptyViewTemplate with Custom Binding](#emptyviewtemplate-with-custom-binding)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` can display an empty view below the header row when `ItemsSource` is `null`, or when no rows are available (empty collection, or a filter excludes all records). It hides automatically once at least one row is available.

| Property | Description |
|---|---|
| `EmptyView` | An object (string or view) shown when there are no items. Default `null`. The empty view is displayed only when this is not `null`. |
| `EmptyViewTemplate` | A `DataTemplate` (or `DataTemplateSelector`) that defines the appearance of the empty view. Default `null`. |

The TreeGrid exposes no events or methods related to the empty view.

## Display a String

A string is shown in a `Label` centered in the available area.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       EmptyView="No records found">
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = employeeViewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.EmptyView = "No records found";
this.Content = treeGrid;
```

## Display a View

`EmptyView` accepts a single view (such as `Image` or `Label`) or a layout with several children.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children">
    <syncfusion:SfTreeGrid.EmptyView>
        <StackLayout HorizontalOptions="Center"
                     VerticalOptions="Center"
                     Spacing="10">
            <Label Text="&#xE7A4;"
                   FontSize="28"
                   TextColor="Gray"
                   FontFamily="MauiMaterialAssets.ttf"
                   HorizontalOptions="Center"/>
            <Label Text="No records to display"
                   FontSize="16"
                   TextColor="Gray"
                   HorizontalOptions="Center"/>
        </StackLayout>
    </syncfusion:SfTreeGrid.EmptyView>
</syncfusion:SfTreeGrid>
```

```csharp
StackLayout stackLayout = new StackLayout()
{
    HorizontalOptions = LayoutOptions.Center,
    VerticalOptions = LayoutOptions.Center,
    Spacing = 10
};

stackLayout.Children.Add(new Label()
{
    Text = "\uE7A4",
    FontSize = 28,
    TextColor = Colors.Gray,
    FontFamily = "MauiMaterialAssets.ttf",
    HorizontalOptions = LayoutOptions.Center,
});
stackLayout.Children.Add(new Label()
{
    Text = "No records to display",
    FontSize = 16,
    TextColor = Colors.Gray,
    HorizontalOptions = LayoutOptions.Center,
});

treeGrid.EmptyView = stackLayout;
```

## Using EmptyViewTemplate

When `EmptyViewTemplate` is set, its content is displayed instead of the `EmptyView` value. `EmptyView` must still be non-null.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       EmptyView="No records found">
    <syncfusion:SfTreeGrid.EmptyViewTemplate>
        <DataTemplate>
            <Label Text="Records not found"
                   TextColor="Gray"
                   FontSize="18"
                   HorizontalOptions="Center"
                   VerticalOptions="Center"/>
        </DataTemplate>
    </syncfusion:SfTreeGrid.EmptyViewTemplate>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.EmptyView = "No records found";
treeGrid.EmptyViewTemplate = new DataTemplate(() =>
{
    return new Label
    {
        Text = "Records not found",
        TextColor = Colors.Gray,
        FontSize = 18,
        HorizontalOptions = LayoutOptions.Center,
        VerticalOptions = LayoutOptions.Center
    };
});
```

## Using DataTemplateSelector

`EmptyViewTemplate` also accepts a `DataTemplateSelector`. The TreeGrid passes its `ItemsSource` as the `item` and the TreeGrid instance as the `container` to `OnSelectTemplate`.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="BasicTemplate">
            <Label Text="Records not found"
                   HorizontalTextAlignment="Center"
                   VerticalTextAlignment="Center"/>
        </DataTemplate>
        <DataTemplate x:Key="AdvancedTemplate">
            <Label Text="No data source is assigned"
                   HorizontalTextAlignment="Center"
                   VerticalTextAlignment="Center"/>
        </DataTemplate>
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       EmptyView="No records found">
    <syncfusion:SfTreeGrid.EmptyViewTemplate>
        <local:EmptyViewTemplateSelector BasicTemplate="{StaticResource BasicTemplate}"
                                         AdvancedTemplate="{StaticResource AdvancedTemplate}"/>
    </syncfusion:SfTreeGrid.EmptyViewTemplate>
</syncfusion:SfTreeGrid>
```

```csharp
public class EmptyViewTemplateSelector : DataTemplateSelector
{
    public DataTemplate? BasicTemplate { get; set; }

    public DataTemplate? AdvancedTemplate { get; set; }

    protected override DataTemplate? OnSelectTemplate(object item, BindableObject container)
    {
        // item is the ItemsSource of the TreeGrid.
        return item == null ? AdvancedTemplate : BasicTemplate;
    }
}
```

The selector is evaluated when `EmptyViewTemplate` is assigned, not each time the empty view is displayed.

## EmptyViewTemplate with Custom Binding

For filtering or search scenarios, set `EmptyView` to a custom bindable object and bind it to dynamic data such as search text. The template then shows a message based on that data.

```xaml
<StackLayout>
    <SearchBar x:Name="filterText"
               FontSize="16"
               Placeholder="Filter Employees"
               WidthRequest="250"
               Margin="0,0,0,10"/>

    <syncfusion:SfTreeGrid x:Name="treeGrid"
                           ItemsSource="{Binding PersonDetails}"
                           ChildPropertyName="Children">
        <syncfusion:SfTreeGrid.EmptyView>
            <local:FilterItem Filter="{Binding Source={x:Reference filterText}, Path=Text}"
                              x:Name="filter"/>
        </syncfusion:SfTreeGrid.EmptyView>
        <syncfusion:SfTreeGrid.EmptyViewTemplate>
            <DataTemplate>
                <Label Text="{Binding Source={x:Reference filterText}, Path=Text, StringFormat='{0} is not found'}"
                       TextColor="Black"
                       HorizontalTextAlignment="Center"
                       VerticalOptions="Center"
                       FontSize="15"/>
            </DataTemplate>
        </syncfusion:SfTreeGrid.EmptyViewTemplate>
    </syncfusion:SfTreeGrid>
</StackLayout>
```

```csharp
public class FilterItem : BindableObject
{
    public static readonly BindableProperty FilterProperty =
        BindableProperty.Create(nameof(Filter), typeof(string), typeof(FilterItem), null);

    public string Filter
    {
        get { return (string)GetValue(FilterProperty); }
        set { SetValue(FilterProperty, value); }
    }
}
```

Code-behind equivalent:

```csharp
var filterItem = new FilterItem();
filterItem.SetBinding(FilterItem.FilterProperty, new Binding(path: nameof(SearchBar.Text), source: filterText));
treeGrid.EmptyView = filterItem;

treeGrid.EmptyViewTemplate = new DataTemplate(() =>
{
    var label = new Label
    {
        TextColor = Colors.Black,
        HorizontalTextAlignment = TextAlignment.Center,
        VerticalOptions = LayoutOptions.Center,
        FontSize = 15
    };
    label.SetBinding(Label.TextProperty,
        new Binding(path: nameof(SearchBar.Text), source: filterText, stringFormat: "\"{0}\" is not found"));
    return label;
});
```

`FilterItem` can live in the app project or a `Models` folder. The bindable `Filter` property keeps the empty view in sync with the search text.

## Gotchas

| Situation | Guidance |
|---|---|
| Template never appears | `EmptyView` is `null`. Set it to any non-null value, even when using `EmptyViewTemplate`. |
| Both `EmptyView` and `EmptyViewTemplate` set | The template content is displayed instead of the `EmptyView` value. |
| Selector not re-evaluated | It runs only when `EmptyViewTemplate` is assigned. |
| Need empty-view events | None are exposed by the TreeGrid. |
| Filter removes all nodes | The empty view is shown automatically, and hides when rows return. |
