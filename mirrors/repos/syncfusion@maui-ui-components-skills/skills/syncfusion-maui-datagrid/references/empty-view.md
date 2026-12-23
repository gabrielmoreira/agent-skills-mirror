# Empty View

`EmptyView` shows when `ItemsSource` is null or the collection is empty/null; hidden when data is present.

- `EmptyView` - string or view (default `null`).
- `EmptyViewTemplate` - `DataTemplate` customizing the `EmptyView` appearance (default `null`).

## String

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}" EmptyView="No records" />
```

```csharp
dataGrid.EmptyView = "No records";
```

## View

`EmptyView` can be a single view or a container with several children.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.EmptyView>
        <StackLayout HorizontalOptions="Center" VerticalOptions="Center">
            <Label Text="&#xE7A4;" FontSize="20" TextColor="Black"
                   FontFamily="MauiMaterialAssets.ttf" HorizontalOptions="Center"/>
            <Label Text="No records" FontSize="14" TextColor="Black"/>
        </StackLayout>
    </syncfusion:SfDataGrid.EmptyView>
</syncfusion:SfDataGrid>
```

```csharp
var stackLayout = new StackLayout { HorizontalOptions = LayoutOptions.Center, VerticalOptions = LayoutOptions.Center };
stackLayout.Children.Add(new Label { Text = "\uE7A4", FontSize = 20, TextColor = Colors.Black, FontFamily = "MauiMaterialAssets.ttf", HorizontalOptions = LayoutOptions.Center });
stackLayout.Children.Add(new Label { Text = "No records", FontSize = 14, TextColor = Colors.Black });
dataGrid.EmptyView = stackLayout;
```

## Template with Custom Binding (filtered/searched data)

Set `EmptyView` to a bindable object and render it with `EmptyViewTemplate`. Here a `SearchBar` text is shown in the message.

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

```xaml
<StackLayout>
    <SearchBar x:Name="filterText" Placeholder="Filter Inventory" WidthRequest="200"/>
    <syncfusion:SfDataGrid x:Name="dataGrid" ItemsSource="{Binding Orders}">
        <syncfusion:SfDataGrid.EmptyView>
            <local:FilterItem Filter="{Binding Source={x:Reference filterText},Path=Text}" x:Name="filter"/>
        </syncfusion:SfDataGrid.EmptyView>
        <syncfusion:SfDataGrid.EmptyViewTemplate>
            <DataTemplate>
                <Label Text="{Binding Source={x:Reference filterText},Path=Text, StringFormat='{0} is not found'}"
                       TextColor="Black" HorizontalTextAlignment="Center"
                       VerticalOptions="Center" FontSize="14"/>
            </DataTemplate>
        </syncfusion:SfDataGrid.EmptyViewTemplate>
    </syncfusion:SfDataGrid>
</StackLayout>
```

```csharp
var filterItem = new FilterItem();
filterItem.SetBinding(FilterItem.FilterProperty, new Binding(nameof(SearchBar.Text), source: filterText));
dataGrid.EmptyView = filterItem;

dataGrid.EmptyViewTemplate = new DataTemplate(() =>
{
    var label = new Label { TextColor = Colors.Black, HorizontalTextAlignment = TextAlignment.Center, VerticalOptions = LayoutOptions.Center, FontSize = 14 };
    label.SetBinding(Label.TextProperty, new Binding(nameof(SearchBar.Text), source: filterText, stringFormat: "{0} is not found"));
    return label;
});
```

## Gotchas

- Place `FilterItem.cs` in the main project or a `Models` folder next to the XAML pages.
- `BindableProperty` lets `Filter` follow the `SearchBar.Text` binding so the template updates automatically.
