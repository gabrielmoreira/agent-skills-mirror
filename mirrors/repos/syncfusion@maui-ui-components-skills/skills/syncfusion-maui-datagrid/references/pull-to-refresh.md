# Pull to Refresh

Refresh the data source at runtime with a pull-to-refresh gesture.

## Table of Contents
- [Enable Pull to Refresh](#enable-pull-to-refresh)
- [Transition Type](#transition-type)
- [Customize the Progress Indicator](#customize-the-progress-indicator)
- [Host DataGrid as Pullable Content](#host-datagrid-as-pullable-content)
- [Gotchas](#gotchas)

## Enable Pull to Refresh

Set `SfDataGrid.AllowPullToRefresh` to `true`. The grid executes the `ICommand` bound to `SfDataGrid.PullToRefreshCommand` when the gesture is performed and the progress bar reaches 100%.

Set `SfDataGrid.IsBusy = true` before refreshing to show progress, and back to `false` when the refresh completes.

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowPullToRefresh="True"
                       PullToRefreshCommand="{Binding RefreshCommand}">
</syncfusion:SfDataGrid>
```

```csharp
public partial class MainPage : ContentPage
{
    SfDataGrid dataGrid;
    OrderInfoViewModel viewModel;

    public MainPage()
    {
        InitializeComponent();
        dataGrid = new SfDataGrid();
        viewModel = new OrderInfoViewModel();
        dataGrid.ItemsSource = viewModel.Orders;
        dataGrid.AllowPullToRefresh = true;
        dataGrid.PullToRefreshCommand = new Command(ExecutePullToRefreshCommand);
        this.Content = dataGrid;
    }

    private async void ExecutePullToRefreshCommand()
    {
        dataGrid.IsBusy = true;
        await Task.Delay(new TimeSpan(0, 0, 5));
        viewModel.ItemsSourceRefresh();
        dataGrid.IsBusy = false;
    }
}
```

## Transition Type

`SfDataGrid.TransitionType` customizes the progress view animation.

| Value | Behavior |
|---|---|
| `SlideOnTop` (default) | Draws the refresh indicator on top of the data grid. |
| `Push` | Moves only the scrollable content; the header stays fixed. |

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowPullToRefresh="True"
                       TransitionType="Push"
                       PullToRefreshCommand="{Binding RefreshCommand}">
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowPullToRefresh = true;
dataGrid.TransitionType = Syncfusion.Maui.PullToRefresh.PullToRefreshTransitionType.Push;
dataGrid.PullToRefreshCommand = new Command(ExecutePullToRefreshCommand);
```

## Customize the Progress Indicator

Access the internal `SfPullToRefresh` control in the `DataGridLoaded` event. Customizable: `ProgressColor`, `ProgressBackground`, `ProgressThickness`, `PullingThreshold`, `RefreshViewThreshold`.

```csharp
using Syncfusion.Maui.DataGrid;
using Syncfusion.Maui.PullToRefresh;

dataGrid.AllowPullToRefresh = true;
dataGrid.TransitionType = Syncfusion.Maui.PullToRefresh.PullToRefreshTransitionType.Push;
dataGrid.PullToRefreshCommand = new Command(ExecutePullToRefreshCommand);
dataGrid.DataGridLoaded += DataGrid_DataGridLoaded;

private void DataGrid_DataGridLoaded(object? sender, EventArgs e)
{
    SfPullToRefresh refreshView = dataGrid.Children.OfType<SfPullToRefresh>().First();
    if (refreshView != null)
    {
        refreshView.ProgressColor = Color.FromArgb("#e76f51");
        refreshView.ProgressBackground = Color.FromArgb("#219ebc");
        refreshView.ProgressThickness = 4;
        refreshView.RefreshViewThreshold = 10;
        refreshView.PullingThreshold = 120;
    }
}
```

## Host DataGrid as Pullable Content

Alternatively, wrap the DataGrid in `SfPullToRefresh.PullableContent` for more control over refresh behavior and visuals.

1. Reference both the DataGrid and PullToRefresh assemblies.
2. Import the namespaces.
3. Put the DataGrid inside `SfPullToRefresh.PullableContent`.
4. Subscribe to the `Refreshing` event to update data.
5. Configure DataGrid and PullToRefresh properties as needed.

```xaml
<ContentPage xmlns="http://schemas.microsoft.com/dotnet/2021/maui"
             xmlns:x="http://schemas.microsoft.com/winfx/2009/xaml"
             xmlns:local="clr-namespace:DataGridUGDemo"
             xmlns:sfgrid="clr-namespace:Syncfusion.Maui.DataGrid;assembly=Syncfusion.Maui.DataGrid"
             xmlns:pulltoRefresh="clr-namespace:Syncfusion.Maui.PullToRefresh;assembly=Syncfusion.Maui.PullToRefresh"
             x:Class="DataGridUGDemo.MainPage">
    <ContentPage.Behaviors>
        <local:PullToRefreshBehavior />
    </ContentPage.Behaviors>
    <Grid>
        <pulltoRefresh:SfPullToRefresh x:Name="PullToRefresh"
                                       TransitionMode="SlideOnTop">
            <pulltoRefresh:SfPullToRefresh.PullableContent>
                <sfgrid:SfDataGrid x:Name="DataGrid"
                                   ItemsSource="{Binding Orders}">
                </sfgrid:SfDataGrid>
            </pulltoRefresh:SfPullToRefresh.PullableContent>
        </pulltoRefresh:SfPullToRefresh>
    </Grid>
</ContentPage>
```

```csharp
using Syncfusion.Maui.PullToRefresh;

public class PullToRefreshBehavior : Behavior<ContentPage>
{
    private OrderInfoViewModel? viewModel;
    private SfPullToRefresh? pullToRefresh;

    protected override void OnAttachedTo(ContentPage bindable)
    {
        this.viewModel = new OrderInfoViewModel();
        bindable.BindingContext = this.viewModel;
        this.pullToRefresh = bindable.FindByName<SfPullToRefresh>("PullToRefresh");
        if (this.pullToRefresh != null)
        {
            this.pullToRefresh.Refreshing += this.PullToRefresh_Refreshing;
        }
        base.OnAttachedTo(bindable);
    }

    private async void PullToRefresh_Refreshing(object? sender, EventArgs e)
    {
        this.pullToRefresh!.IsRefreshing = true;
        await Task.Delay(new TimeSpan(0, 0, 3));
        this.viewModel!.ItemsSourceRefresh();
        this.pullToRefresh.IsRefreshing = false;
    }

    protected override void OnDetachingFrom(ContentPage bindable)
    {
        if (this.pullToRefresh != null)
        {
            this.pullToRefresh.Refreshing -= this.PullToRefresh_Refreshing;
        }
        base.OnDetachingFrom(bindable);
    }
}
```

### TransitionMode

`SfPullToRefresh.TransitionMode` (`PullToRefreshTransitionType`) has two values:

- `SlideOnTop` (default): draws the refresh view on top of the DataGrid.
- `Push`: moves only the refresh content; the header is fixed.

```xaml
<pulltoRefresh:SfPullToRefresh x:Name="PullToRefresh" TransitionMode="Push">
    <pulltoRefresh:SfPullToRefresh.PullableContent>
        <sfgrid:SfDataGrid x:Name="DataGrid" ItemsSource="{Binding Orders}" />
    </pulltoRefresh:SfPullToRefresh.PullableContent>
</pulltoRefresh:SfPullToRefresh>
```

## Gotchas

- Reset `IsBusy` to `false` after the refresh, or the indicator stays.
- When hosting the grid in `SfPullToRefresh`, use `IsRefreshing` and the `Refreshing` event instead of `AllowPullToRefresh`/`PullToRefreshCommand`.
- Drag selection cannot be combined with pull-to-refresh (see [selection.md](selection.md)).
