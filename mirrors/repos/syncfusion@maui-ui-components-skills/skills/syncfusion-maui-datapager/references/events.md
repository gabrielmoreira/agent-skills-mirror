# Events

## Table of Contents
- [PageChanging](#pagechanging)
- [PageChanged](#pagechanged)
- [Choosing Between the Two Events](#choosing-between-the-two-events)
- [Page Navigation Commands](#page-navigation-commands)

## PageChanging

The `PageChanging` event is triggered when the user navigation from one page to another page **begins** — before the page actually changes. Use this event to perform operations or validation before the navigation completes.

**`PageChangingEventArgs` members:**
- `OldPageIndex` — Gets the current page index from which the page is navigating.
- `NewPageIndex` — Gets the new page index to which the page is navigating.

**XAML:**

```xaml
<ContentPage.BindingContext>
    <local:OrderInfoViewModel x:Name="viewModel"/>
</ContentPage.BindingContext>

<Grid>
    <Grid.RowDefinitions>
        <RowDefinition Height="*" />
        <RowDefinition Height="Auto" />
    </Grid.RowDefinitions>
    <Border Grid.Row="1" Padding="5">
        <pager:SfDataPager x:Name="dataPager"
                           PageSize="15"
                           PageChanging="DataPager_PageChanging"
                           Source="{Binding Orders}">
        </pager:SfDataPager>
    </Border>
</Grid>
```

**C# (wiring):**

```csharp
SfDataPager dataPager = new SfDataPager();
OrderInfoViewModel viewModel = new OrderInfoViewModel();
dataPager.PageSize = 15;
dataPager.PageChanging += DataPager_PageChanging;
dataPager.Source = viewModel.Orders;

Border border = new Border();
border.Padding = new Thickness(5);
border.Content = dataPager;

Grid grid = new Grid();
grid.RowDefinitions.Add(new RowDefinition() { Height = GridLength.Auto });
grid.Children.Add(border);
grid.SetRow(border, 1);
this.Content = grid;
```

**C# (handler):**

```csharp
private void DataPager_PageChanging(object sender, Syncfusion.Maui.DataPager.PageChangingEventArgs e)
{
    int oldPageIndex = e.OldPageIndex;
    int newPageIndex = e.NewPageIndex;
    // Perform any operations before the page changes
}
```

## PageChanged

The `PageChanged` event is triggered when the user **has navigated** from one page to another — after the page change is complete. Use this event to react to the new page (e.g., update a header, log analytics, refresh dependent UI).

**`PageChangedEventArgs` members:**
- `OldPageIndex` — Gets the current page index from which the page is navigated.
- `NewPageIndex` — Gets the new page index to which the page is navigated.

**XAML:**

```xaml
<ContentPage.BindingContext>
    <local:OrderInfoViewModel x:Name="viewModel"/>
</ContentPage.BindingContext>

<Grid>
    <Grid.RowDefinitions>
        <RowDefinition Height="*" />
        <RowDefinition Height="Auto" />
    </Grid.RowDefinitions>
    <Border Grid.Row="1" Padding="5">
        <pager:SfDataPager x:Name="dataPager"
                           PageSize="15"
                           PageChanged="DataPager_PageChanged"
                           Source="{Binding Orders}">
        </pager:SfDataPager>
    </Border>
</Grid>
```

**C# (wiring):**

```csharp
SfDataPager dataPager = new SfDataPager();
OrderInfoViewModel viewModel = new OrderInfoViewModel();
dataPager.PageSize = 15;
dataPager.PageChanged += DataPager_PageChanged;
dataPager.Source = viewModel.Orders;

Border border = new Border();
border.Padding = new Thickness(5);
border.Content = dataPager;

Grid grid = new Grid();
grid.RowDefinitions.Add(new RowDefinition() { Height = GridLength.Star });
grid.RowDefinitions.Add(new RowDefinition() { Height = GridLength.Auto });
grid.Children.Add(border);
grid.SetRow(border, 1);
this.Content = grid;
```

**C# (handler):**

```csharp
private void DataPager_PageChanged(object sender, Syncfusion.Maui.DataPager.PageChangedEventArgs e)
{
    int oldPageIndex = e.OldPageIndex;
    int newPageIndex = e.NewPageIndex;
    // Perform any operations after the page has changed
}
```

## Choosing Between the Two Events

| Event | Fires When | Typical Use |
|---|---|---|
| `PageChanging` | Navigation begins (before the page changes) | Validation, cancel/prevent navigation, pre-load preparation, logging intent |
| `PageChanged` | Navigation completes (after the page changes) | Update dependent UI, analytics, refresh summaries, sync external state |

Both events expose `OldPageIndex` and `NewPageIndex`, so you can compute the direction of navigation (forward/backward) by comparing the two values.

## Page Navigation Commands

`SfDataPager` exposes `ICommand` properties so a ViewModel can respond to successful page navigation without code-behind. Each command runs **after** navigation completes and after `PageChanging` and `PageChanged` are raised.

A command does **not** run when:
- navigation is canceled in `PageChanging`,
- the target page does not exist (for example, Next on the last page), or
- the command's `CanExecute` returns `false`.

Commands run for both user navigation (tapping a pager button) and programmatic navigation (`MoveToFirstPage`, `MoveToPreviousPage`, `MoveToNextPage`, `MoveToLastPage`, `MoveToPage`).

| Property | Runs when | Command parameter |
|---|---|---|
| `NavigateToFirstPageCommand` | Navigation to the first page succeeds | `null` |
| `NavigateToPreviousPageCommand` | Navigation to the previous page succeeds | `null` |
| `NavigateToNextPageCommand` | Navigation to the next page succeeds | `null` |
| `NavigateToLastPageCommand` | Navigation to the last page succeeds | `null` |
| `NavigateToPageCommand` | Navigation to a specific page succeeds (user interaction or `MoveToPage`) | `NavigateToPageCommandParameter` if set; otherwise the zero-based destination page index (`int`) |
| `NavigateToPageCommandParameter` | Not a command. An `object` passed to `NavigateToPageCommand` instead of the page index | - |

**XAML:**

```xaml
<ContentPage.BindingContext>
    <local:OrderInfoViewModel x:Name="viewModel"/>
</ContentPage.BindingContext>

<Grid>
    <Grid.RowDefinitions>
        <RowDefinition Height="*" />
        <RowDefinition Height="Auto" />
    </Grid.RowDefinitions>
    <Border Grid.Row="1" Padding="5">
        <pager:SfDataPager x:Name="dataPager"
                           PageSize="15"
                           Source="{Binding Orders}"
                           NavigateToFirstPageCommand="{Binding FirstPageCommand}"
                           NavigateToPreviousPageCommand="{Binding PreviousPageCommand}"
                           NavigateToNextPageCommand="{Binding NextPageCommand}"
                           NavigateToLastPageCommand="{Binding LastPageCommand}"
                           NavigateToPageCommand="{Binding GoToPageCommand}">
        </pager:SfDataPager>
    </Border>
</Grid>
```

**C#:**

```csharp
SfDataPager dataPager = new SfDataPager();
OrderInfoViewModel viewModel = new OrderInfoViewModel();
dataPager.PageSize = 15;
dataPager.Source = viewModel.Orders;
dataPager.NavigateToFirstPageCommand = viewModel.FirstPageCommand;
dataPager.NavigateToPreviousPageCommand = viewModel.PreviousPageCommand;
dataPager.NavigateToNextPageCommand = viewModel.NextPageCommand;
dataPager.NavigateToLastPageCommand = viewModel.LastPageCommand;
dataPager.NavigateToPageCommand = viewModel.GoToPageCommand;

Border border = new Border();
border.Padding = new Thickness(5);
border.Content = dataPager;

Grid grid = new Grid();
grid.RowDefinitions.Add(new RowDefinition() { Height = GridLength.Star });
grid.RowDefinitions.Add(new RowDefinition() { Height = GridLength.Auto });
grid.Children.Add(border);
grid.SetRow(border, 1);
this.Content = grid;
```

**ViewModel:**

```csharp
using System.Windows.Input;

public class OrderInfoViewModel
{
    public ICommand FirstPageCommand { get; }
    public ICommand PreviousPageCommand { get; }
    public ICommand NextPageCommand { get; }
    public ICommand LastPageCommand { get; }
    public ICommand GoToPageCommand { get; }

    public string Status { get; set; } = string.Empty;

    public OrderInfoViewModel()
    {
        FirstPageCommand = new Command(() => Status = "Moved to the first page");
        PreviousPageCommand = new Command(() => Status = "Moved to the previous page");
        NextPageCommand = new Command(() => Status = "Moved to the next page");
        LastPageCommand = new Command(() => Status = "Moved to the last page");
        GoToPageCommand = new Command<object>(page => Status = $"Moved to page index {page}");
    }
}
```

### Passing a fixed parameter

Set `NavigateToPageCommandParameter` when `NavigateToPageCommand` should receive a fixed value instead of the destination page index.

```xaml
<pager:SfDataPager NavigateToPageCommand="{Binding GoToPageCommand}"
                   NavigateToPageCommandParameter="Orders" />
```

```csharp
dataPager.NavigateToPageCommand = viewModel.GoToPageCommand;
dataPager.NavigateToPageCommandParameter = "Orders";
```

### Gotchas

- Commands are **notifications only**; they do not start navigation. To navigate, call `MoveToPage` or the related `MoveTo*` methods.
- Commands run after `PageChanged`, so `PageIndex` already holds the new page inside the command.
- `NavigateToPageCommand` receives a **zero-based** index (an `int`) unless `NavigateToPageCommandParameter` is set, so declare it as `Command<object>` or `Command<int>` accordingly (a `Command<int>` will not accept a custom non-int parameter).
- Use `PageChanging` (not a command) when you need to cancel navigation.
