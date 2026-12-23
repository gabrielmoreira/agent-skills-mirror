# Getting Started with .NET MAUI Spreadsheet

## Table of Contents
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Handler Registration](#handler-registration)
- [Add the Spreadsheet Control](#add-the-spreadsheet-control)
- [Initialization](#initialization)
- [Load a Workbook](#load-a-workbook)
- [Network and Permissions](#network-and-permissions)
- [Run the Application](#run-the-application)
- [Troubleshooting](#troubleshooting)
- [Next Steps](#next-steps)

## Prerequisites

- A .NET SDK that supports `net10.0` or `net11.0`
- The .NET MAUI workload for the platforms you target
- Network access at run time (the engine script and theme load from the Syncfusion CDN)

| Platform | Target frameworks | Minimum OS |
|---|---|---|
| Android | `net10.0-android`, `net11.0-android` | API 24 |
| iOS | `net10.0-ios`, `net11.0-ios` | iOS 15.0 |
| Mac Catalyst | `net10.0-maccatalyst`, `net11.0-maccatalyst` | 17.0 |
| Windows | `net10.0-windows10.0.19041.0`, `net11.0-windows10.0.19041.0` | 10.0.18362 |

## Installation

### Visual Studio

1. Right-click the project in **Solution Explorer** and choose **Manage NuGet Packages**.
2. Search for `Syncfusion.Maui.Spreadsheet`.
3. Install the latest version and accept the license agreement.

### .NET CLI

```bash
dotnet add package Syncfusion.Maui.Spreadsheet
```

The package brings in `Syncfusion.Maui.Core`, `Syncfusion.Maui.Ribbon`, `Syncfusion.Maui.Popup`, `Syncfusion.Maui.Inputs`, `Syncfusion.Maui.Buttons`, `Syncfusion.Maui.Sliders`, `Syncfusion.Maui.ListView`, `Syncfusion.Maui.DataSource`, and `Syncfusion.Maui.BottomSheet`. The web assets (`wwwroot`) are added to the app as `MauiAsset` items by the package's build props; no manual step is needed.

## Handler Registration

Call `ConfigureSyncfusionCore()` in `MauiProgram.cs`.

```csharp
using Syncfusion.Maui.Core.Hosting;

namespace SpreadsheetGettingStarted;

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

        return builder.Build();
    }
}
```

> **Important:** Register a valid Syncfusion license key for your app. See the `syncfusion-maui-getting-started` and `syncfusion-maui-licensing` skills.

## Add the Spreadsheet Control

### XAML

```xaml
<ContentPage xmlns="http://schemas.microsoft.com/dotnet/2021/maui"
             xmlns:x="http://schemas.microsoft.com/winfx/2009/xaml"
             xmlns:spreadsheet="clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet"
             x:Class="SpreadsheetGettingStarted.MainPage">
    <spreadsheet:SfSpreadsheet x:Name="Spreadsheet"
                               HorizontalOptions="Fill"
                               VerticalOptions="Fill" />
</ContentPage>
```

### C#

```csharp
using Syncfusion.Maui.Spreadsheet;

namespace SpreadsheetGettingStarted;

public class MainPage : ContentPage
{
    public MainPage()
    {
        Content = new SfSpreadsheet
        {
            HorizontalOptions = LayoutOptions.Fill,
            VerticalOptions = LayoutOptions.Fill
        };
    }
}
```

> **Important:** `SfSpreadsheet` builds its own content (ribbon and web view). Do not assign `SfSpreadsheet.Content`.

## Initialization

The control starts initialization by itself when it fires `Loaded`. No page code needs to call anything to start it. `Initialized` is raised when the control is ready, and `IsInitialized` is `true` from then on. Cell, range, formatting, and selection methods return `NotInitialized` until the control is ready, so wait for `Initialized` before calling them. `OpenAsync` works before readiness.

## Load a Workbook

Store the workbook at `Resources/Raw/Data/GettingStarted.xlsx`. The project's `MauiAsset Include="Resources\Raw\**"` item packages it. Read it through `FileSystem.OpenAppPackageFileAsync`, because assets are not regular files on Android. The file is opened before the control is ready, so it is built once.

```csharp
using Syncfusion.Maui.Spreadsheet;

namespace SpreadsheetGettingStarted;

public partial class MainPage : ContentPage
{
    public MainPage()
    {
        InitializeComponent();
        LoadWorkbook();
    }

    private async void LoadWorkbook()
    {
        using Stream fileStream = await FileSystem.OpenAppPackageFileAsync("Data/GettingStarted.xlsx");
        SpreadsheetOperationResult result = await Spreadsheet.OpenAsync(fileStream, "GettingStarted.xlsx", CancellationToken.None);

        if (!result.Succeeded)
        {
            await DisplayAlert("Open failed", $"{result.Code}: {result.Message}", "OK");
        }
    }
}
```

See [file-import-export.md](file-import-export.md) for every open and save overload.

## Network and Permissions

By default the control loads `ej2.min.js` and the Tailwind3 theme CSS from `https://cdn.syncfusion.com/ej2/35.1.40/`. Without network access initialization fails with `CdnScriptFailed`.

Android needs the internet permission in `Platforms/Android/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.INTERNET" />
```

## Run the Application

```bash
dotnet build -t:Run -f net10.0-android
```

Replace the target framework with `net10.0-windows10.0.19041.0`, `net10.0-ios`, or `net10.0-maccatalyst` as needed.

## Troubleshooting

### Issue: Control stays blank or initialization fails

**Solution:**
- Confirm the device can reach `cdn.syncfusion.com`
- Handle `ResourceLoadFailed` and `InitializationFailed` to see the code (see [lifecycle-and-initialization.md](lifecycle-and-initialization.md))
- Confirm `ConfigureSyncfusionCore()` is registered

### Issue: `NotInitialized` result

**Solution:**
- Make cell, range, or format calls after `Initialized` is raised, and check `Succeeded`

### Issue: "Could not find type" in XAML

**Solution:**
- Use `xmlns:spreadsheet="clr-namespace:Syncfusion.Maui.Spreadsheet;assembly=Syncfusion.Maui.Spreadsheet"`

More cases are in [troubleshooting.md](troubleshooting.md).

## Next Steps

- **Usage patterns**: [xaml-and-csharp-usage.md](xaml-and-csharp-usage.md)
- **Cells and ranges**: [cell-and-range-operations.md](cell-and-range-operations.md)
- **Files**: [file-import-export.md](file-import-export.md)
- **Events**: [events.md](events.md)
