# Load More

Show a load more view at the end (or top) of the grid so users can fetch additional items from the data source.

## Table of Contents
- [Enable Load More](#enable-load-more)
- [Load More Option](#load-more-option)
- [Customization](#customization)
- [Custom Load More View](#custom-load-more-view)
- [Gotchas](#gotchas)

## Enable Load More

Set `SfDataGrid.AllowLoadMore` to `true` and specify `SfDataGrid.LoadMoreOption`. An interactive load more button appears when the user scrolls to the end of the list (or the grid loads automatically, depending on the option).

`SfDataGrid.LoadMoreCommand` (`ICommand`) runs when the load more action is triggered. Use `SfDataGrid.LoadMoreCommandParameter` to pass the DataGrid instance or other context to the command.

**Loading state:** set `SfDataGrid.IsBusy = true` before loading items. This shows a loading indicator and prevents duplicate load requests. Set it to `false` after the load completes (success or failure); the indicator stays visible until then.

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
        dataGrid.AllowLoadMore = true;
        dataGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);
        this.Content = dataGrid;
    }

    private async void ExecuteLoadMoreCommand()
    {
        this.dataGrid.IsBusy = true;
        await Task.Delay(new TimeSpan(0, 0, 5)); // Simulate network delay
        viewModel.LoadMoreItems();
        this.dataGrid.IsBusy = false;
    }
}
```

## Load More Option

`SfDataGrid.LoadMoreOption` (`DataGridLoadMoreOption`) decides when the action triggers. Default is `Manual`.

| Option | Behavior |
|---|---|
| `Manual` | Shows a "Load More" button at the end. The user taps it to trigger `LoadMoreCommand`. |
| `Auto` | Runs `LoadMoreCommand` automatically when the list reaches the end (even before user interaction). |
| `AutoOnScroll` | Runs `LoadMoreCommand` only when the user scrolls to the end (not on initial load). |

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowLoadMore="True"
                       LoadMoreOption="Auto"
                       LoadMoreCommand="{Binding LoadMoreCommand}">
</syncfusion:SfDataGrid>
```

```csharp
DataGrid.AllowLoadMore = true;
DataGrid.LoadMoreOption = DataGridLoadMoreOption.Auto;   // or Manual, AutoOnScroll
DataGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);

private async void ExecuteLoadMoreCommand()
{
    DataGrid.IsBusy = true;
    ViewModel.LoadMoreItems();
    DataGrid.IsBusy = false;
}
```

## Customization

### Display text

```csharp
dataGrid.AllowLoadMore = true;
dataGrid.LoadMoreText = "LOAD MORE";
dataGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);
```

### Position

`SfDataGrid.LoadMorePosition` (`DataGridLoadMorePosition`) defaults to bottom.

```csharp
dataGrid.LoadMorePosition = DataGridLoadMorePosition.Top;
```

### Appearance

Set these `DataGridStyle` properties through `DefaultStyle`:

| Property | Description |
|---|---|
| `LoadMoreBackground` | Background of the load more view. |
| `LoadMoreButtonBackground` | Background of the load more button. |
| `LoadMoreButtonTextColor` | Text color of the load more button. |
| `LoadMoreIndicatorColor` | Background of the load more indicator. |

```xaml
<syncfusion:SfDataGrid x:Name="DataGrid"
                       ItemsSource="{Binding Orders}"
                       AllowLoadMore="True"
                       LoadMoreOption="Manual">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle LoadMoreBackground="#FFF1F6"
                                  LoadMoreButtonBackground="#FFAFCC"
                                  LoadMoreButtonTextColor="#c1121f"
                                  LoadMoreIndicatorColor="#CDB4DB" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid = new SfDataGrid
{
    ItemsSource = viewModel.Orders,
    AllowLoadMore = true,
    LoadMoreOption = DataGridLoadMoreOption.Manual,
    DefaultStyle = new DataGridStyle
    {
        LoadMoreBackground = Color.FromArgb("#FFF1F6"),
        LoadMoreButtonBackground = Color.FromArgb("#FFAFCC"),
        LoadMoreButtonTextColor = Color.FromArgb("#C1121F"),
        LoadMoreIndicatorColor = Color.FromArgb("#CDB4DB")
    }
};
```

### Size

Set `HeightRequest` and `WidthRequest` on `LoadMoreView` and its button.

```csharp
dataGrid.AllowLoadMore = true;
dataGrid.LoadMoreText = "Load More Items";
dataGrid.LoadMoreView.HeightRequest = 50;
dataGrid.LoadMoreView.Children.OfType<Button>().First().WidthRequest = 150;
```

## Custom Load More View

Replace the built-in view by inheriting `DataGridLoadMoreView` and assigning an instance to `SfDataGrid.LoadMoreView`. Use it when the default button does not fit the UI or you need custom behavior (for example a progress ring instead of a button).

```csharp
dataGrid.AllowLoadMore = true;
dataGrid.LoadMoreView = new CustomLoadMoreView();
dataGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);

public class CustomLoadMoreView : DataGridLoadMoreView
{
    private Label? loadMoreView;

    protected override void SetLoadMoreViewStyle(DataGridStyle style)
    {
        this.Background = style.LoadMoreBackground;
    }

    protected override void InitLoadMoreView()
    {
        this.HeightRequest = 50;
        var gestureRecognizer = new TapGestureRecognizer();
        loadMoreView = new Label() { HeightRequest = 25, WidthRequest = 150, HorizontalTextAlignment = TextAlignment.Center };
        loadMoreView.Text = "Load More Items";
        loadMoreView.GestureRecognizers.Add(gestureRecognizer);
        this.Children.Add(loadMoreView);
        gestureRecognizer.Tapped += loadMoreView_Tapped;
    }

    void loadMoreView_Tapped(object? sender, EventArgs e)
    {
        if (this.LoadMoreCommand != null)
        {
            this.LoadMoreCommand.Execute(null);
        }
    }

    protected override Size MeasureContent(double widthConstraint, double heightConstraint)
    {
        (loadMoreView as IView)!.Measure(widthConstraint, heightConstraint);
        return new Size(widthConstraint, heightConstraint);
    }

    protected override Size ArrangeContent(Rect bounds)
    {
        (loadMoreView as IView)!.Arrange(bounds);
        return bounds.Size;
    }
}
```

## Gotchas

- Always reset `IsBusy` to `false` after loading, or the indicator never disappears.
- With `AutoOnScroll`, `LoadMoreCommand` does not run on initial page load, only after the user scrolls.
- `LoadMoreOption` defaults to `Manual`; `LoadMorePosition` defaults to bottom.
