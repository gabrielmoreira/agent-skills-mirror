# Getting Started with the .NET MAUI Ribbon

Use this reference to add the Ribbon to a .NET MAUI project, register the Syncfusion handler, and build a basic ribbon.

## Prerequisites

- .NET 10 SDK or later.
- A .NET MAUI environment: Visual Studio 2022 17.12 or later, Visual Studio Code with the MAUI workloads, or JetBrains Rider 2024.3 or later with the MAUI workloads.

## Step 1: Create a .NET MAUI project

Create a project from the **.NET MAUI App** template. In Visual Studio, use **File > New > Project**. In Visual Studio Code, run **.NET: New Project** from the command palette. In Rider, use **File > New Solution**.

## Step 2: Install the NuGet package

From a terminal in the folder that contains the `.csproj` file:

```bash
dotnet add package Syncfusion.Maui.Ribbon
dotnet restore
```

In Visual Studio or Rider, you can also search for `Syncfusion.Maui.Ribbon` in **Manage NuGet Packages**.

## Step 3: Register the Syncfusion handler

Add the namespace and call `ConfigureSyncfusionCore` in `MauiProgram.cs`:

```csharp
using Syncfusion.Maui.Core.Hosting;

public static MauiApp CreateMauiApp()
{
    var builder = MauiApp.CreateBuilder();
    builder
        .UseMauiApp<App>()
        .ConfigureSyncfusionCore();

    return builder.Build();
}
```

## Step 4: Import the Ribbon namespace

In XAML, add this to the page root:

```xml
xmlns:ribbon="clr-namespace:Syncfusion.Maui.Ribbon;assembly=Syncfusion.Maui.Ribbon"
```

In C#, add this directive:

```csharp
using Syncfusion.Maui.Ribbon;
```

## Step 5: Add the Ribbon control

Place the ribbon in the first row of a `Grid`, so the page content fills the rows below it.

### XAML

```xml
<Grid RowDefinitions="Auto,*">
    <ribbon:SfRibbon>
        <ribbon:SfRibbon.Tabs>
            <ribbon:SfRibbonTab Header="Home">
                <ribbon:SfRibbonGroup Header="Clipboard">
                    <ribbon:SfRibbonButton Text="Paste" Click="OnPasteClick" />
                    <ribbon:SfRibbonButton Text="Copy" Click="OnCopyClick" />
                </ribbon:SfRibbonGroup>
                <ribbon:SfRibbonGroup Header="Font">
                    <ribbon:SfRibbonToggleButton Text="Bold" />
                    <ribbon:SfRibbonToggleButton Text="Italic" />
                </ribbon:SfRibbonGroup>
            </ribbon:SfRibbonTab>
            <ribbon:SfRibbonTab Header="Insert">
                <ribbon:SfRibbonGroup Header="Tables">
                    <ribbon:SfRibbonButton Text="Table" />
                </ribbon:SfRibbonGroup>
            </ribbon:SfRibbonTab>
        </ribbon:SfRibbon.Tabs>
    </ribbon:SfRibbon>
</Grid>
```

### C#

```csharp
using Syncfusion.Maui.Ribbon;

SfRibbon ribbon = new SfRibbon();

SfRibbonTab homeTab = new SfRibbonTab { Header = "Home" };

SfRibbonGroup clipboardGroup = new SfRibbonGroup { Header = "Clipboard" };
SfRibbonButton pasteButton = new SfRibbonButton { Text = "Paste" };
pasteButton.Click += OnPasteClick;
SfRibbonButton copyButton = new SfRibbonButton { Text = "Copy" };
copyButton.Click += OnCopyClick;
clipboardGroup.Items.Add(pasteButton);
clipboardGroup.Items.Add(copyButton);

SfRibbonGroup fontGroup = new SfRibbonGroup { Header = "Font" };
fontGroup.Items.Add(new SfRibbonToggleButton { Text = "Bold" });
fontGroup.Items.Add(new SfRibbonToggleButton { Text = "Italic" });

homeTab.Items.Add(clipboardGroup);
homeTab.Items.Add(fontGroup);

SfRibbonTab insertTab = new SfRibbonTab { Header = "Insert" };
SfRibbonGroup tablesGroup = new SfRibbonGroup { Header = "Tables" };
tablesGroup.Items.Add(new SfRibbonButton { Text = "Table" });
insertTab.Items.Add(tablesGroup);

ribbon.Tabs.Add(homeTab);
ribbon.Tabs.Add(insertTab);

Grid grid = new Grid
{
    RowDefinitions =
    {
        new RowDefinition { Height = GridLength.Auto },
        new RowDefinition { Height = GridLength.Star }
    }
};
grid.Add(ribbon, 0, 0);
Content = grid;
```

## Step 6: Handle the button clicks

The `Click` event runs before the button's `Command`:

```csharp
private void OnPasteClick(object? sender, EventArgs e)
{
    // Handle the Paste action.
}

private void OnCopyClick(object? sender, EventArgs e)
{
    // Handle the Copy action.
}
```

## What to expect at run time

- The ribbon selects the first enabled tab and shows its groups.
- On Android and iOS, the ribbon shows a compact bar with the selected tab's name. Tapping it opens a sheet with that tab's commands.

## Troubleshooting

- **The ribbon throws at startup or does not render:** Confirm that `ConfigureSyncfusionCore()` is called in `MauiProgram.cs`.
- **`SfRibbon` is not found:** Confirm that the package is installed and the namespace is imported.
- **A click does nothing:** The button may be disabled. A disabled button raises neither `Click` nor `Command`.
