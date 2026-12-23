# Swiping

Set `SfDataGrid.AllowSwiping` to `true` to show swipe views when a data row is swiped left-to-right (swipe right) or right-to-left (swipe left). Templates exist for both sides, and the swipe distance can be limited with `SfDataGrid.MaxSwipeOffset`.

## Table of Contents
- [Swipe Templates](#swipe-templates)
- [Swipe Events](#swipe-events)
- [Multiple Views in a Template](#multiple-views-in-a-template)
- [Swipe to Delete](#swipe-to-delete)
- [Complex Template Column](#complex-template-column)
- [Cancel the Swipe Programmatically](#cancel-the-swipe-programmatically)
- [SwipeOffsetMode](#swipeoffsetmode)
- [Template Selector by Row Data](#template-selector-by-row-data)
- [Swiping Summary and Unbound Rows](#swiping-summary-and-unbound-rows)
- [Gotchas](#gotchas)

## Swipe Templates

`SfDataGrid.LeftSwipeTemplate` loads content when swiping to the right. `SfDataGrid.RightSwipeTemplate` loads content when swiping to the left. Define templates in XAML or code; content is arranged according to the offset while swiping.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <Grid BackgroundColor="#6750A4" Padding="0" ColumnDefinitions="*,*">
                <Label Grid.Column="0"
                       Text="EDIT"
                       HorizontalTextAlignment="End"
                       TextColor="#FFFFFF"
                       VerticalTextAlignment="Center"
                       LineBreakMode="NoWrap"
                       BackgroundColor="Transparent" />
                <Image Grid.Column="1"
                       Source="edit.png"
                       HeightRequest="18"
                       WidthRequest="18"
                       Margin="12,0,0,0"
                       HorizontalOptions="Start"
                       VerticalOptions="Center"/>
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowSwiping = true;
dataGrid.LeftSwipeTemplate = new DataTemplate(() =>
{
    var grid = new Grid
    {
        BackgroundColor = Color.FromArgb("#6750A4"),
        Padding = new Thickness(0)
    };
    grid.ColumnDefinitions.Add(new ColumnDefinition());
    grid.ColumnDefinitions.Add(new ColumnDefinition());
    var editLabel = new Label
    {
        Text = "EDIT",
        HorizontalTextAlignment = TextAlignment.End,
        TextColor = Colors.White,
        VerticalTextAlignment = TextAlignment.Center,
        LineBreakMode = LineBreakMode.NoWrap,
        BackgroundColor = Colors.Transparent
    };
    Grid.SetColumn(editLabel, 0);
    var image = new Image
    {
        Source = "edit.png",
        HeightRequest = 18,
        WidthRequest = 18,
        Margin = new Thickness(12, 0, 0, 0),
        HorizontalOptions = LayoutOptions.Start,
        VerticalOptions = LayoutOptions.Center
    };
    Grid.SetColumn(image, 1);
    grid.Children.Add(editLabel);
    grid.Children.Add(image);
    return grid;
});
```

> **Note:** Use `SfDataGrid.RightSwipeTemplate` the same way for swiping to the left.

> **Note:** A `DataTemplateSelector` can be assigned directly to both `RightSwipeTemplate` and `LeftSwipeTemplate`. Template views converted this way take time in the framework, which causes performance issues.

## Swipe Events

| Event | Raised | Args |
|---|---|---|
| `SwipeStarting` | When the swipe offset changes from its initial value. Set `Cancel = true` to cancel the swipe. | `DataGridSwipeStartingEventArgs` |
| `Swiping` | While a row is being swiped. | `DataGridSwipingEventArgs` |
| `SwipeEnded` | When the swipe offset reaches `MaxSwipeOffset` (swipe complete). | `DataGridSwipeEndedEventArgs` |

Args properties:

- `RowIndex`: index of the swiped row.
- `RowData`: underlying data of the swiped row.
- `SwipeDirection`: direction of the swipe.
- `SwipeOffset`: current swipe offset of the row.

Use them to perform actions such as deleting or editing the row.

## Multiple Views in a Template

Load several views in one template and attach actions (delete, insert, edit). The sample stores `e.RowIndex` from `SwipeEnded` and uses `RowIndex - 1` as the collection index.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True"
                       SwipeEnded="DataGrid_SwipeEnded">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <Grid ColumnDefinitions="*,*">
                <Grid BackgroundColor="#009EDA" ColumnDefinitions="4*,6*" Grid.Column="0">
                    <Grid.GestureRecognizers>
                        <TapGestureRecognizer NumberOfTapsRequired="1" Tapped="TapGestureRecognizer_InsertButtonTapped" />
                    </Grid.GestureRecognizers>
                    <Image Grid.Column="0" HorizontalOptions="End" Source="insert.png" HeightRequest="18" WidthRequest="18" Margin="0,0,8,0" />
                    <Label Grid.Column="1" Text="INSERT" TextColor="White" LineBreakMode="NoWrap" VerticalTextAlignment="Center" />
                </Grid>
                <Grid Grid.Column="1" BackgroundColor="#DC595F" ColumnDefinitions="4*,6*">
                    <Grid.GestureRecognizers>
                        <TapGestureRecognizer NumberOfTapsRequired="1" Tapped="TapGestureRecognizer_DeleteButtonTapped" />
                    </Grid.GestureRecognizers>
                    <Image Grid.Column="0" HorizontalOptions="Center" Source="delete.png" HeightRequest="18" WidthRequest="18" />
                    <Label Grid.Column="1" Text="DELETE" TextColor="White" LineBreakMode="NoWrap" VerticalTextAlignment="Center" />
                </Grid>
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
private int swipedRowIndex;

private void TapGestureRecognizer_InsertButtonTapped(object sender, TappedEventArgs e)
{
    ViewModel.Orders.Insert(this.swipedRowIndex - 1, InsertItems());
}

private void TapGestureRecognizer_DeleteButtonTapped(object sender, TappedEventArgs e)
{
    ViewModel.Orders.RemoveAt(this.swipedRowIndex - 1);
}

private void DataGrid_SwipeEnded(object sender, Syncfusion.Maui.DataGrid.DataGridSwipeEndedEventArgs e)
{
    this.swipedRowIndex = e.RowIndex;
}

internal OrderInfo InsertItems()
{
    return new OrderInfo() { OrderID = 1101, Customer = "Anderson", City = "Italy", Country = "France" };
}
```

> **Note:** `RightSwipeTemplate` works the same way for swiping to the left.

## Swipe to Delete

Delete a row by swiping it fully. Set `MaxSwipeOffset` to the extent that completes the swipe, then delete in `SwipeEnded`.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True"
                       MaxSwipeOffset="404"
                       SwipeEnded="DataGrid_SwipeEnded">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <ContentView BackgroundColor="#1AAA87">
                <Label FontSize="15" Text="Deleted" TextColor="White"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
            </ContentView>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
    <syncfusion:SfDataGrid.RightSwipeTemplate>
        <DataTemplate>
            <ContentView BackgroundColor="#1AAA87">
                <Label FontSize="15" Text="Deleted" TextColor="White"
                       HorizontalTextAlignment="Center" VerticalTextAlignment="Center" />
            </ContentView>
        </DataTemplate>
    </syncfusion:SfDataGrid.RightSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
private void DataGrid_SwipeEnded(object sender, Syncfusion.Maui.DataGrid.DataGridSwipeEndedEventArgs e)
{
    swipedRowIndex = e.RowIndex;
    ViewModel.Orders.RemoveAt(swipedRowIndex - 1);
}
```

## Complex Template Column

Rows still swipe when a `DataGridTemplateColumn` has a complex cell template. Set `InputTransparent="True"` on the root of the cell template (as in the source sample) and use `RowHeight` and `MaxSwipeOffset`.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True"
                       RowHeight="60"
                       MaxSwipeOffset="150">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <Grid BackgroundColor="#6750A4" Padding="0" ColumnDefinitions="*,*">
                <Label Grid.Column="0" Text="EDIT" HorizontalTextAlignment="End" TextColor="#FFFFFF"
                       VerticalTextAlignment="Center" LineBreakMode="NoWrap" BackgroundColor="Transparent" />
                <Image Grid.Column="1" Source="edit.png" HeightRequest="18" WidthRequest="18"
                       Margin="12,0,0,0" HorizontalOptions="Start" VerticalOptions="Center" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTemplateColumn MappingName="Customer" HeaderText="Customer Details" Width="160">
            <syncfusion:DataGridTemplateColumn.CellTemplate>
                <DataTemplate>
                    <Grid InputTransparent="True" ColumnSpacing="0" RowSpacing="0" HorizontalOptions="Fill"
                          Margin="0" ColumnDefinitions="*,*,*" RowDefinitions="10,*,10">
                        <StackLayout Margin="2" BackgroundColor="White" Orientation="Vertical"
                                     Grid.Column="0" Grid.ColumnSpan="3" Grid.Row="1">
                            <StackLayout Orientation="Horizontal">
                                <Label Text="Customer ID: " FontSize="13" Padding="0,0,4,0" />
                                <Label Text="{Binding Customer}" FontAttributes="Bold" TextColor="Black" FontSize="13" />
                            </StackLayout>
                            <StackLayout Orientation="Horizontal">
                                <Label Text="Country:" FontSize="13" Padding="0,0,4,0" />
                                <Label Text="{Binding Country}" FontAttributes="Bold" TextColor="Black" FontSize="13" />
                            </StackLayout>
                        </StackLayout>
                    </Grid>
                </DataTemplate>
            </syncfusion:DataGridTemplateColumn.CellTemplate>
        </syncfusion:DataGridTemplateColumn>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

## Cancel the Swipe Programmatically

Call `SfDataGrid.ResetSwipeOffset()` in the `SwipeEnded` handler.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True"
                       SwipeEnded="DataGrid_SwipeEnded">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <Grid BackgroundColor="Blue" Padding="9">
                <Label Text="Edit" HorizontalTextAlignment="Center" VerticalTextAlignment="Center"
                       LineBreakMode="NoWrap" BackgroundColor="Transparent" TextColor="White" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
    <syncfusion:SfDataGrid.RightSwipeTemplate>
        <DataTemplate>
            <Grid BackgroundColor="Red" Padding="9">
                <Label FontSize="15" Text="Delete" TextColor="White" HorizontalTextAlignment="Center"
                       VerticalTextAlignment="Center" LineBreakMode="NoWrap" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.RightSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
private void DataGrid_SwipeEnded(object sender, Syncfusion.Maui.DataGrid.DataGridSwipeEndedEventArgs e)
{
    DataGrid.ResetSwipeOffset();
}
```

## SwipeOffsetMode

`SfDataGrid.SwipeOffsetMode` (`DataGridSwipeOffsetMode`) controls the maximum swipe distance. Default is `Custom`.

| Value | Behavior |
|---|---|
| `Auto` | Offset is calculated from the actual width of the swipe template content. Use when content size varies. |
| `Custom` (default) | Offset is controlled by `MaxSwipeOffset`. Use for precise control. |

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowSwiping="True"
                       SwipeOffsetMode="Auto">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <DataTemplate>
            <Grid BackgroundColor="#48cae4" Padding="9">
                <Label Text="Edit" HorizontalTextAlignment="Center" VerticalTextAlignment="Center"
                       LineBreakMode="NoWrap" BackgroundColor="Transparent" TextColor="White" />
            </Grid>
        </DataTemplate>
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowSwiping = true;
dataGrid.SwipeOffsetMode = DataGridSwipeOffsetMode.Auto;
```

> **Note:** `MaxSwipeOffset` is ignored when `SwipeOffsetMode` is `Auto`.

## Template Selector by Row Data

Assign a `DataTemplateSelector` to `LeftSwipeTemplate`/`RightSwipeTemplate` to show different views per row.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid" ItemsSource="{Binding Orders}" AllowSwiping="True">
    <syncfusion:SfDataGrid.LeftSwipeTemplate>
        <local:LeftTemplateSelector />
    </syncfusion:SfDataGrid.LeftSwipeTemplate>
    <syncfusion:SfDataGrid.RightSwipeTemplate>
        <local:RightTemplateSelector />
    </syncfusion:SfDataGrid.RightSwipeTemplate>
</syncfusion:SfDataGrid>
```

```csharp
public class LeftTemplateSelector : DataTemplateSelector
{
    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        var value = (item as OrderInfo).Status;
        if (value == "Delivered")
        {
            return new DataTemplate(() => new Button()
            {
                TextColor = Colors.Green,
                VerticalOptions = LayoutOptions.Center,
                HorizontalOptions = LayoutOptions.Center,
                Text = "Delivered",
                BackgroundColor = Color.FromArgb("#e5e5e5"),
                WidthRequest = 200,
                CornerRadius = 0,
                FontAttributes = FontAttributes.Bold
            });
        }
        else if (value == "New")
        {
            return new DataTemplate(() =>
            {
                Grid grid = new Grid();
                grid.Add(new Button()
                {
                    TextColor = Colors.Red,
                    VerticalOptions = LayoutOptions.Center,
                    HorizontalOptions = LayoutOptions.Center,
                    Text = "New",
                    WidthRequest = 200,
                    BackgroundColor = Color.FromArgb("#e5e5e5"),
                    CornerRadius = 0,
                    FontAttributes = FontAttributes.Bold
                });
                return grid;
            });
        }
        else
        {
            return new DataTemplate(() => new Button()
            {
                TextColor = Color.FromArgb("#4c1e4f"),
                VerticalOptions = LayoutOptions.Center,
                HorizontalOptions = LayoutOptions.Center,
                Text = value,
                BackgroundColor = Color.FromArgb("#e5e5e5"),
                WidthRequest = 200,
                CornerRadius = 0,
                FontAttributes = FontAttributes.Bold
            });
        }
    }
}

public class RightTemplateSelector : DataTemplateSelector
{
    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        var value = (item as OrderInfo).Quantity;
        bool shipping = value <= 3;
        return new DataTemplate(() => new Button()
        {
            TextColor = shipping ? Colors.Green : Colors.Red,
            VerticalOptions = LayoutOptions.Center,
            HorizontalOptions = LayoutOptions.Center,
            Text = shipping ? "Shipping Charge" : "Free Shipping",
            BackgroundColor = Colors.LightGray,
            WidthRequest = 200,
            CornerRadius = 0,
            FontAttributes = FontAttributes.Bold
        });
    }
}
```

## Swiping Summary and Unbound Rows

Swiping is disabled by default for `UnboundRow`, `CaptionSummaryRow`, `GroupSummaryRow` and `TableSummaryRow`. Handle `SwipeStarting` and set `Cancel = false` to enable it.

```csharp
private void dataGrid_SwipeStarting(object sender, Syncfusion.Maui.DataGrid.DataGridSwipeStartingEventArgs e)
{
    if (dataGrid.IsUnboundRow(e.RowIndex) || dataGrid.IsCaptionSummaryRow(e.RowIndex) || dataGrid.IsGroupSummaryRow(e.RowIndex))
    {
        e.Cancel = false;
    }
    else if (e.RowData.GetType() == typeof(SummaryRecordEntry))
    {
        if ((e.RowData as SummaryRecordEntry).Parent?.GetType() == typeof(Group))
        {
            e.Cancel = false;   // group summary row
        }
        else
        {
            e.Cancel = false;   // table summary row
        }
    }
}
```

## Gotchas

- `MaxSwipeOffset` has no effect when `SwipeOffsetMode` is `Auto`.
- `DataTemplateSelector` swipe templates are slower because template views must be converted.
- Summary and unbound rows do not swipe unless `SwipeStarting` sets `Cancel = false`.
- Drag selection cannot be combined with swiping (see [selection.md](selection.md)).
