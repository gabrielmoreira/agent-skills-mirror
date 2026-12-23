# ToolTip

A tooltip shows a pop-up with information when the user interacts with cells.

- **Windows/Mac:** hover the mouse over a cell.
- **Android/iOS:** long press a cell.

## Table of Contents
- [Enable Tooltips](#enable-tooltips)
- [Style the Tooltip](#style-the-tooltip)
- [Custom Tooltip Views](#custom-tooltip-views)
- [Tooltip Delay](#tooltip-delay)
- [CellToolTipOpening Event](#celltooltipopening-event)
- [Gotchas](#gotchas)

## Enable Tooltips

Set `SfDataGrid.ShowToolTip` to `true` (default `false`) to show a tooltip with the cell content on header and record cells.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True" />
```

```csharp
SfDataGrid dataGrid = new SfDataGrid();
dataGrid.ItemsSource = new OrderInfoViewModel().Orders;
dataGrid.ShowToolTip = true;
this.Content = dataGrid;
```

### Per column

Set `DataGridColumn.ShowToolTip` per column. A column that sets `ShowToolTip="False"` shows no tooltip even if the grid-level value is `true`.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID" HeaderText="Order ID" ShowToolTip="True" />
        <syncfusion:DataGridTextColumn MappingName="Customer" HeaderText="Customer" ShowToolTip="True" />
        <syncfusion:DataGridTextColumn MappingName="City" HeaderText="Ship City" ShowToolTip="False" />
        <syncfusion:DataGridTextColumn MappingName="Country" HeaderText="Ship Country" ShowToolTip="False" />
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.Columns.Add(new DataGridTextColumn
{
    MappingName = "OrderID",
    HeaderText = "Order ID",
    ShowToolTip = true
});
dataGrid.Columns.Add(new DataGridTextColumn
{
    MappingName = "City",
    HeaderText = "Ship City",
    ShowToolTip = false
});
```

> **Note:** `DataGridColumn.ShowToolTip` takes priority over `SfDataGrid.ShowToolTip`.

## Style the Tooltip

### Implicit style

Target `DataGridToolTipView` in the page resources. Supported setters include `Background`, `TextColor`, `FontAttributes`, `FontFamily`, `FontSize`, plus `Stroke` (border color) and `StrokeThickness` (border thickness).

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridToolTipView">
        <Setter Property="Background" Value="AliceBlue" />
        <Setter Property="Stroke" Value="Red" />
        <Setter Property="StrokeThickness" Value="2" />
        <Setter Property="TextColor" Value="Brown" />
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True" />
```

### Default style

`DefaultStyle` supports only background and text color.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle ToolTipBackground="Red"
                                  ToolTipTextColor="White" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

## Custom Tooltip Views

### DataTemplate

Set `SfDataGrid.ToolTipTemplate`.

```xaml
<ContentPage.Resources>
    <local:ImageConverter x:Key="ImageConverter" />
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="dataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True">
    <syncfusion:SfDataGrid.ToolTipTemplate>
        <DataTemplate>
            <Image HeightRequest="100" WidthRequest="100"
                   Source="{Binding Customer, Converter={StaticResource ImageConverter}}" />
        </DataTemplate>
    </syncfusion:SfDataGrid.ToolTipTemplate>
</syncfusion:SfDataGrid>
```

```csharp
// Converts customer name to an image source
public class ImageConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is string customerName)
        {
            return customerName switch
            {
                "Anderson" => "anderson.png",
                "Chopra" => "chopra.png",
                _ => "placeholder.png"
            };
        }
        return null;
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture)
    {
        return null;
    }
}
```

### DataTemplateSelector

Assign a `DataTemplateSelector` to `ToolTipTemplate` to pick templates by cell data.

```xaml
<ContentPage.Resources>
    <ResourceDictionary>
        <DataTemplate x:Key="Default">
            <Border Stroke="Black" StrokeThickness="2">
                <Label Text="{Binding OrderID}" Background="Red" TextColor="White" Padding="2" />
            </Border>
        </DataTemplate>
        <DataTemplate x:Key="Alternative">
            <Border Stroke="Black" StrokeThickness="2">
                <Label Text="{Binding OrderID}" Background="ForestGreen" TextColor="Black" Padding="2" />
            </Border>
        </DataTemplate>
    </ResourceDictionary>
</ContentPage.Resources>

<syncfusion:SfDataGrid x:Name="DataGrid" ItemsSource="{Binding Orders}" ShowToolTip="True">
    <syncfusion:SfDataGrid.ToolTipTemplate>
        <local:ToolTipTemplateSelector AlternateTemplate="{StaticResource Alternative}"
                                       DefaultTemplate="{StaticResource Default}" />
    </syncfusion:SfDataGrid.ToolTipTemplate>
</syncfusion:SfDataGrid>
```

```csharp
public class ToolTipTemplateSelector : DataTemplateSelector
{
    public DataTemplate DefaultTemplate { get; set; }
    public DataTemplate AlternateTemplate { get; set; }

    protected override DataTemplate OnSelectTemplate(object item, BindableObject container)
    {
        if (item is OrderInfo order)
        {
            return order.OrderID % 2 == 0 ? AlternateTemplate : DefaultTemplate;
        }
        return DefaultTemplate;
    }
}
```

## Tooltip Delay

`SfDataGrid.TooltipDelay` (milliseconds) sets how long the grid waits before showing a tooltip. It applies to hover delay on Windows and macOS only. On Android/iOS tooltips use long-press and `TooltipDelay` does not apply. Use it to avoid interfering with context menus or sorting.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True"
                       TooltipDelay="800" />
```

```csharp
dataGrid.ShowToolTip = true;
dataGrid.TooltipDelay = 800; // milliseconds (Windows/macOS)
```

## CellToolTipOpening Event

Raised when a tooltip is about to display for a cell. `DataGridCellToolTipOpeningEventArgs` properties:

- `Column`: the `GridColumn` of the cell.
- `RowData`: the data object of the row.
- `RowColumnIndex`: the row and column index of the cell.
- `ToolTipText`: the text shown in the tooltip.
- `Cancel`: set `true` to prevent the tooltip from showing.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       ShowToolTip="True"
                       CellToolTipOpening="DataGrid_CellToolTipOpening" />
```

```csharp
private void DataGrid_CellToolTipOpening(object sender, DataGridCellToolTipOpeningEventArgs e)
{
    if (e.RowData is OrderInfo order)
    {
        if (order.OrderID < 10000)
        {
            e.Cancel = true; // Hide tooltip for orders below 10000
        }
    }
}
```

## Gotchas

- `ShowToolTip` is `false` by default.
- Column-level `ShowToolTip` overrides the grid-level value.
- `DefaultStyle` only changes background and text color; use the implicit `DataGridToolTipView` style for border, font, etc.
- `TooltipDelay` has no effect on Android/iOS.
