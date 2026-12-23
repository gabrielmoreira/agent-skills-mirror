# Load More in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Load More Command](#load-more-command)
- [Load More Option](#load-more-option)
- [Customization](#customization)
- [Change Load More View Size](#change-load-more-view-size)
- [Custom Load More View](#custom-load-more-view)
- [Gotchas](#gotchas)

## Overview

Set `AllowLoadMore` to `true` and choose a `LoadMoreOption`. The load more view appears when the user scrolls to the end of the records. Depending on the option, the user taps the button or the TreeGrid executes the command automatically to load more items from your data source.

## Load More Command

`LoadMoreCommand` (`ICommand`) runs when a load more action is triggered. Use `LoadMoreCommandParameter` to pass a parameter. When none is set, the `SfTreeGrid` instance is passed as the parameter when the load more button is tapped.

Set `IsBusy` to `true` before loading items to show a loading indicator and prevent duplicate requests, then set it to `false` when the load completes. The indicator stays visible until `IsBusy` is `false`.

```csharp
public partial class MainPage : ContentPage
{
    SfTreeGrid treeGrid;
    EmployeeViewModel viewModel;

    public MainPage()
    {
        InitializeComponent();
        treeGrid = new SfTreeGrid();
        viewModel = new EmployeeViewModel();
        treeGrid.ItemsSource = viewModel.Employees;
        treeGrid.ChildPropertyName = "Children";
        treeGrid.AllowLoadMore = true;
        treeGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);
        this.Content = treeGrid;
    }

    private async void ExecuteLoadMoreCommand()
    {
        this.treeGrid.IsBusy = true;
        await Task.Delay(TimeSpan.FromSeconds(2)); // Simulate network delay.
        viewModel.LoadMoreItems();
        this.treeGrid.IsBusy = false;
    }
}
```

```csharp
using System.Collections.ObjectModel;

public class EmployeeViewModel
{
    public void LoadMoreItems()
    {
        int count = Employees.Count;
        for (int i = 1; i <= 10; i++)
        {
            Employees.Add(new EmployeeInfo { Name = $"Employee {count + i}", Title = "Developer" });
        }
    }
}
```

> **Note:** Add new items to the same observable collection bound to `ItemsSource` so the TreeGrid is notified about the new root nodes.

## Load More Option

`LoadMoreOption` decides when the action is triggered. Default is `Manual`. All options use the same command pattern.

| `TreeGridLoadMoreOption` | Behavior |
|---|---|
| `Manual` | Shows a load more button at the end of the records; the user taps it to execute `LoadMoreCommand`. |
| `Auto` | Executes `LoadMoreCommand` automatically when the last record is reached while scrolling. |
| `AutoOnScroll` | Executes `LoadMoreCommand` automatically when the last record is reached, but only after the user has interacted with the scroll view. |

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowLoadMore="True"
                       LoadMoreOption="Auto"
                       LoadMoreCommand="{Binding LoadMoreCommand}">
</syncfusion:SfTreeGrid>
```

Replace `Auto` with `Manual` or `AutoOnScroll` as needed.

```csharp
treeGrid.AllowLoadMore = true;
treeGrid.LoadMoreOption = TreeGridLoadMoreOption.Auto;
treeGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);

private async void ExecuteLoadMoreCommand()
{
    treeGrid.IsBusy = true;
    await Task.Delay(TimeSpan.FromSeconds(2));
    viewModel.LoadMoreItems();
    treeGrid.IsBusy = false;
}
```

> **Note:** With `AutoOnScroll`, `LoadMoreCommand` is not executed on the initial load; it runs only after the user scrolls.

## Customization

### Display text

`LoadMoreText` sets the button text. Default is `Load More`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowLoadMore="True"
                       LoadMoreText="LOAD MORE"
                       LoadMoreCommand="{Binding LoadMoreCommand}">
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowLoadMore = true;
treeGrid.LoadMoreText = "LOAD MORE";
treeGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);
```

### Position

`LoadMorePosition` sets where the view is shown. Default is `Bottom`.

| `TreeGridLoadMorePosition` | Description |
|---|---|
| `Bottom` | At the bottom of the TreeGrid (default). |
| `Top` | At the top of the TreeGrid, below the header row. |

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowLoadMore="True"
                       LoadMorePosition="Top"
                       LoadMoreCommand="{Binding LoadMoreCommand}">
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.LoadMorePosition = TreeGridLoadMorePosition.Top;
```

### Appearance

`TreeGridStyle` properties (set through `DefaultStyle`):

| Property | Description |
|---|---|
| `LoadMoreBackground` | Background of the load more view. |
| `LoadMoreButtonBackground` | Background of the load more button. |
| `LoadMoreButtonTextColor` | Text color of the load more button. |
| `LoadMoreIndicatorColor` | Color of the loading indicator. |

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowLoadMore="True"
                       LoadMoreOption="Manual">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle LoadMoreBackground="#FFF1F6"
                                  LoadMoreButtonBackground="#FFAFCC"
                                  LoadMoreButtonTextColor="#c1121f"
                                  LoadMoreIndicatorColor="#CDB4DB" />
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowLoadMore = true;
treeGrid.LoadMoreOption = TreeGridLoadMoreOption.Manual;
treeGrid.DefaultStyle.LoadMoreBackground = new SolidColorBrush(Color.FromArgb("#FFF1F6"));
treeGrid.DefaultStyle.LoadMoreButtonBackground = new SolidColorBrush(Color.FromArgb("#FFAFCC"));
treeGrid.DefaultStyle.LoadMoreButtonTextColor = Color.FromArgb("#C1121F");
treeGrid.DefaultStyle.LoadMoreIndicatorColor = Color.FromArgb("#CDB4DB");
```

## Change Load More View Size

Set `HeightRequest` and `WidthRequest` on `LoadMoreView` and on its button.

```csharp
treeGrid.AllowLoadMore = true;
treeGrid.LoadMoreText = "Load More Items";
treeGrid.LoadMoreView.HeightRequest = 50;
treeGrid.LoadMoreView.Children.OfType<Button>().First().WidthRequest = 150;
treeGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);
```

## Custom Load More View

Use this when the built-in button does not match your UI or you need custom behavior. Derive from `TreeGridLoadMoreView`, override the required methods, and assign the instance to `SfTreeGrid.LoadMoreView`.

```csharp
treeGrid.AllowLoadMore = true;
treeGrid.LoadMoreView = new CustomLoadMoreView();
treeGrid.LoadMoreCommand = new Command(ExecuteLoadMoreCommand);

private void ExecuteLoadMoreCommand()
{
    treeGrid.IsBusy = true;
    viewModel.LoadMoreItems();
    treeGrid.IsBusy = false;
}

public class CustomLoadMoreView : TreeGridLoadMoreView
{
    private Label? loadMoreLabel;

    protected internal override void SetLoadMoreViewStyle(TreeGridStyle? style)
    {
        if (style != null)
        {
            this.Background = style.LoadMoreBackground;
        }
    }

    protected override void InitLoadMoreView()
    {
        this.HeightRequest = 50;
        var tapGestureRecognizer = new TapGestureRecognizer();
        loadMoreLabel = new Label()
        {
            HeightRequest = 25,
            WidthRequest = 150,
            Text = "Load More Items",
            HorizontalTextAlignment = TextAlignment.Center
        };
        loadMoreLabel.GestureRecognizers.Add(tapGestureRecognizer);
        this.Children.Add(loadMoreLabel);
        tapGestureRecognizer.Tapped += LoadMoreLabel_Tapped;
    }

    private void LoadMoreLabel_Tapped(object? sender, EventArgs e)
    {
        this.LoadMoreCommand?.Execute(null);
    }

    protected override Size MeasureContent(double widthConstraint, double heightConstraint)
    {
        (loadMoreLabel as IView)?.Measure(widthConstraint, heightConstraint);
        return new Size(widthConstraint, heightConstraint);
    }

    protected override Size ArrangeContent(Rect bounds)
    {
        (loadMoreLabel as IView)?.Arrange(bounds);
        return bounds.Size;
    }
}
```

## Gotchas

- Add new items to the same observable collection bound to `ItemsSource`; otherwise the TreeGrid is not notified of new root nodes.
- Set `IsBusy = true` before loading and `false` after; the loading indicator stays until `IsBusy` is `false`.
- `AutoOnScroll` does not run the command on the initial load, only after the user scrolls.
- When no `LoadMoreCommandParameter` is set, the command receives the `SfTreeGrid` instance on button tap.
