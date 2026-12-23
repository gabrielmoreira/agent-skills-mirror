# Getting Started with .NET MAUI Surface Chart

## Table of Contents
- [Prerequisites](#prerequisites)
- [Step 1: Create a Project](#step-1-create-a-project)
- [Step 2: Install the Package](#step-2-install-the-package)
- [Step 3: Register the Handler](#step-3-register-the-handler)
- [Step 4: Create the Model and ViewModel](#step-4-create-the-model-and-viewmodel)
- [Step 5: Import the Namespace](#step-5-import-the-namespace)
- [Step 6: Add the Chart](#step-6-add-the-chart)

## Prerequisites

- .NET 10 SDK or later
- Visual Studio 2022 v17.12 or later, Visual Studio Code with the .NET MAUI workloads, or JetBrains Rider 2024.3 or later

## Step 1: Create a Project

- **Visual Studio**: File > New > Project > **.NET MAUI App**.
- **Visual Studio Code**: Command palette (`Ctrl+Shift+P`) > **.NET: New Project** > **.NET MAUI App**.
- **Rider**: File > New Solution > .NET (C#) > **.NET MAUI App**.

## Step 2: Install the Package

Install `Syncfusion.Maui.SurfaceChart` from NuGet Package Manager, or run this command in the project folder:

```bash
dotnet add package Syncfusion.Maui.SurfaceChart
dotnet restore
```

## Step 3: Register the Handler

Call `ConfigureSyncfusionCore()` in `MauiProgram.CreateMauiApp`. It registers all Syncfusion controls, including `SfSurfaceChart`. No separate Surface Chart registration is required.

```csharp
using Syncfusion.Maui.Core.Hosting;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .ConfigureSyncfusionCore()
            .ConfigureFonts(fonts =>
            {
                fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
            });

#if DEBUG
        builder.Logging.AddDebug();
#endif

        return builder.Build();
    }
}
```

## Step 4: Create the Model and ViewModel

Each data point has an X value, a Y value that sets the height, and a Z value.

```csharp
public class DataModel
{
    public double X { get; set; }
    public double Y { get; set; }
    public double Z { get; set; }
}

public class SurfaceViewModel
{
    public ObservableCollection<DataModel>? DataValues { get; set; }

    public SurfaceViewModel()
    {
        DataValues = GenerateData();
    }

    private ObservableCollection<DataModel> GenerateData()
    {
        return new ObservableCollection<DataModel>
        {
            new() { X = -3.0, Y = 0.0001, Z = -3.0 },
            new() { X = -3.0, Y = 0.0002, Z = -2.75 },
            new() { X = -3.0, Y = 0.0003, Z = -2.5 },
            new() { X = -2.75, Y = 0.0002, Z = -3.0 },
            new() { X = -2.75, Y = 0.0005, Z = -2.75 },
            new() { X = -2.75, Y = 0.0011, Z = -2.5 },
            new() { X = -2.5, Y = 0.0007, Z = -3.0 },
            new() { X = -2.5, Y = 0.0016, Z = -2.75 },
            new() { X = -2.5, Y = 0.0032, Z = -2.5 },
            // Add more data points for a denser surface.
        };
    }
}
```

Set a `SurfaceViewModel` instance as the page's `BindingContext`. If you set it in XAML, add the namespace of the `SurfaceViewModel` class to the page.

## Step 5: Import the Namespace

```xaml
xmlns:chart="clr-namespace:Syncfusion.Maui.SurfaceChart;assembly=Syncfusion.Maui.SurfaceChart"
```

```csharp
using Syncfusion.Maui.SurfaceChart;
```

## Step 6: Add the Chart

Bind `ItemsSource` to the data. Set `XBindingPath`, `YBindingPath`, and `ZBindingPath` to the model property names. Set `Title` to add a chart title. The chart needs at least two distinct X values and two distinct Z values.

```xaml
<chart:SfSurfaceChart x:Name="surfaceChart"
                      Title="Surface Chart - Peaks Data"
                      ItemsSource="{Binding DataValues}"
                      XBindingPath="X"
                      YBindingPath="Y"
                      ZBindingPath="Z">

    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings TickCount="5" />
    </chart:SfSurfaceChart.ColorBarSettings>

    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.Title>
                <chart:SurfaceAxisTitle Text="X Axis" />
            </chart:SurfaceAxis.Title>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.XAxis>
    <chart:SfSurfaceChart.YAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.Title>
                <chart:SurfaceAxisTitle Text="Y Axis" />
            </chart:SurfaceAxis.Title>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.YAxis>
    <chart:SfSurfaceChart.ZAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.Title>
                <chart:SurfaceAxisTitle Text="Z Axis" />
            </chart:SurfaceAxis.Title>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.ZAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.BindingContext = new SurfaceViewModel();
surfaceChart.SetBinding(SfSurfaceChart.ItemsSourceProperty, "DataValues");
surfaceChart.XBindingPath = "X";
surfaceChart.YBindingPath = "Y";
surfaceChart.ZBindingPath = "Z";
surfaceChart.Title = "Surface Chart - Peaks Data";

surfaceChart.XAxis = new SurfaceAxis { Title = new SurfaceAxisTitle { Text = "X Axis" } };
surfaceChart.YAxis = new SurfaceAxis { Title = new SurfaceAxisTitle { Text = "Y Axis" } };
surfaceChart.ZAxis = new SurfaceAxis { Title = new SurfaceAxisTitle { Text = "Z Axis" } };

surfaceChart.ColorBarSettings = new SurfaceColorBarSettings { TickCount = 5 };

this.Content = surfaceChart;
```

A full sample is available at https://github.com/SyncfusionExamples/Getting-Started-with-.NET-MAUI-Surface-Chart.
