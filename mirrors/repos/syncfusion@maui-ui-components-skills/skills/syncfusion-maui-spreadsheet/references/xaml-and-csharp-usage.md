# XAML and C# Usage Patterns

## Table of Contents
- [Namespaces](#namespaces)
- [Bindable Properties](#bindable-properties)
- [Code-Behind Pattern](#code-behind-pattern)
- [MVVM Binding](#mvvm-binding)
- [Complete Page Example](#complete-page-example)
- [Rules for Generated Code](#rules-for-generated-code)

## Namespaces

```xaml
xmlns:spreadsheet="clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet"
```

```csharp
using Syncfusion.Maui.Spreadsheet;
```

All public types (`SfSpreadsheet`, `SpreadsheetOperationResult`, `SpreadsheetValue`, `SpreadsheetCellStyle`, the enums, and the event args) live in this one namespace. Do not add `using Syncfusion.Maui.Spreadsheet.Models;`: it declares `Workbook`, `Sheet`, `Range`, `Cell`, and `CellStyle`, which collide with other types and are not connected to the control.

## Bindable Properties

These properties are `BindableProperty` values with `TwoWay` binding mode and can be set in XAML.

| Property | Type | Default |
|---|---|---|
| `SelectedRange` | `string?` | `null` |
| `ActiveSheet` | `SpreadsheetWorksheetInfo?` | `null` |
| `ShowFormulaBar` | `bool` | `true` |
| `ShowHeaders` | `bool` | `true` |
| `ShowGridlines` | `bool` | `true` |
| `FrozenRows` | `int` | `0` |
| `FrozenColumns` | `int` | `0` |
| `CalculationOptions` | `CalculationOptions` | `Automatic` |

Read-only bindable properties: `CanUndo`, `CanRedo`, `ActiveCell`. Read-only CLR properties: `IsInitialized`, `IsBusy`, `Capabilities`, `ResourceSettings`, `Workbook`, `WorkbookSnapshot`.

```xaml
<spreadsheet:SfSpreadsheet x:Name="Spreadsheet"
                           ShowFormulaBar="True"
                           ShowGridlines="False"
                           FrozenRows="1"
                           FrozenColumns="1"
                           CalculationOptions="Automatic" />
```

Values set before initialization are applied once the engine is ready. Only the latest value for each property is applied.

## Code-Behind Pattern

1. Declare the control in XAML with `x:Name`.
2. Subscribe to events in the page constructor.
3. Wait for `Initialized` before cell calls. The control initializes itself on `Loaded`.
4. Check every result.

```csharp
public partial class SheetPage : ContentPage
{
    public SheetPage()
    {
        InitializeComponent();
        Spreadsheet.Initialized += OnInitialized;
        Spreadsheet.CellValueChanged += OnCellValueChanged;
    }

    private async void OnInitialized(object? sender, EventArgs e)
    {
        SpreadsheetOperationResult write = await Spreadsheet.SetCellValueAsync("A1", "Sample text");
        StatusLabel.Text = write.Succeeded ? "Ready" : $"{write.Code}: {write.Message}";
    }

    private void OnCellValueChanged(object? sender, CellValueChangedEventArgs e)
    {
        StatusLabel.Text = $"{e.Origin}: {e.CellAddress} -> {e.NewValue ?? "(empty)"}";
    }
}
```

## MVVM Binding

Bind the two-way properties to a view model and the read-only ones one-way.

```xaml
<Grid RowDefinitions="Auto,*">
    <HorizontalStackLayout Spacing="8">
        <Button Text="Undo" Clicked="Undo_Clicked"
                IsEnabled="{Binding Source={x:Reference Spreadsheet}, Path=CanUndo}" />
        <Button Text="Redo" Clicked="Redo_Clicked"
                IsEnabled="{Binding Source={x:Reference Spreadsheet}, Path=CanRedo}" />
        <Label Text="{Binding Source={x:Reference Spreadsheet}, Path=ActiveCell}" VerticalOptions="Center" />
    </HorizontalStackLayout>
    <spreadsheet:SfSpreadsheet x:Name="Spreadsheet" Grid.Row="1"
                               FrozenRows="{Binding FrozenRows}"
                               ShowGridlines="{Binding ShowGridlines}" />
</Grid>
```

```csharp
public class SheetViewModel : INotifyPropertyChanged
{
    private int _frozenRows = 1;
    private bool _showGridlines = true;

    public int FrozenRows
    {
        get => _frozenRows;
        set { _frozenRows = value; OnPropertyChanged(); }
    }

    public bool ShowGridlines
    {
        get => _showGridlines;
        set { _showGridlines = value; OnPropertyChanged(); }
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    private void OnPropertyChanged([CallerMemberName] string? name = null)
        => PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}
```

Operations such as `SetCellValueAsync` are methods, not commands. Call them from code-behind or wrap them in your own `Command`.

## Complete Page Example

```xaml
<ContentPage xmlns="http://schemas.microsoft.com/dotnet/2021/maui"
             xmlns:x="http://schemas.microsoft.com/winfx/2009/xaml"
             xmlns:spreadsheet="clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet"
             x:Class="SpreadsheetSample.SalesPage">
    <Grid RowDefinitions="Auto,*,Auto" Padding="8" RowSpacing="8">
        <Button Text="Fill sample data" Clicked="Fill_Clicked" />
        <spreadsheet:SfSpreadsheet x:Name="Spreadsheet" Grid.Row="1" />
        <Label x:Name="StatusLabel" Grid.Row="2" Text="Initializing..." />
    </Grid>
</ContentPage>
```

```csharp
using Syncfusion.Maui.Spreadsheet;

namespace SpreadsheetSample;

public partial class SalesPage : ContentPage
{
    public SalesPage()
    {
        InitializeComponent();
    }

    private async void Fill_Clicked(object? sender, EventArgs e)
    {
        IReadOnlyList<IReadOnlyList<object?>> rows = new List<IReadOnlyList<object?>>
        {
            new object?[] { "Region", "Sales" },
            new object?[] { "North", 1200 },
            new object?[] { "South", 950 },
            new object?[] { "Total", "=SUM(B2:B3)" }
        };

        SpreadsheetOperationResult write = await Spreadsheet.SetRangeValuesAsync("A1:B4", rows);
        if (!write.Succeeded)
        {
            StatusLabel.Text = $"{write.Code}: {write.Message}";
            return;
        }

        await Spreadsheet.SetCellStyleAsync("A1:B1", new SpreadsheetCellStyle { Bold = true, BackgroundColor = Colors.LightGray });
        await Spreadsheet.SetNumberFormatAsync("B2:B4", "#,##0");
        StatusLabel.Text = "Filled.";
    }
}
```

## Rules for Generated Code

- Always `await` spreadsheet calls; they run on the web host.
- Inspect `Succeeded` and `Code`; show `Message` to users (it never contains workbook content).
- Validate user-typed addresses with `SpreadsheetCellAddress.IsValidAddress` or catch `ArgumentException`; see [cell-and-range-operations.md](cell-and-range-operations.md).
- Use `Microsoft.Maui.Graphics.Color` values (such as `Colors.LightGray`) for styles.
- Unsubscribe from events when a page is discarded.
