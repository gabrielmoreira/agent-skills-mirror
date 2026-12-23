# Getting Started with .NET MAUI Diagram

## Table of Contents
- [Prerequisites](#prerequisites)
- [Step 1: Create a .NET MAUI project](#step-1-create-a-net-maui-project)
- [Step 2: Install the NuGet package](#step-2-install-the-nuget-package)
- [Step 3: Register Syncfusion core](#step-3-register-syncfusion-core)
- [Step 4: Register the license key](#step-4-register-the-license-key)
- [Step 5: Add the Diagram control](#step-5-add-the-diagram-control)
- [Step 6: Add your first nodes and connector](#step-6-add-your-first-nodes-and-connector)

---

## Prerequisites

Before starting, ensure you have:

- **Visual Studio** with .NET MAUI workload installed
- **.NET SDK**: .NET 8 or later
- **Syncfusion license key** (required before controls initialize)
- Basic familiarity with XAML and C#

For detailed setup, see the [official .NET MAUI installation guide](https://learn.microsoft.com/en-us/dotnet/maui/get-started/installation).

---

## Step 1: Create a .NET MAUI project

1. Open Visual Studio.
2. Select **Create a new project**.
3. Choose **.NET MAUI App** template.
4. Enter your project name and location.
5. Select **Create**.

---

## Step 2: Install the NuGet package

Install the Syncfusion.Maui.Diagram NuGet package. You can use the NuGet Package Manager UI or run this command in the Package Manager Console:

```powershell
Install-Package Syncfusion.Maui.Diagram
```

Verify the package version matches your .NET MAUI target version. Check the [Syncfusion NuGet package page](https://www.nuget.org/packages/Syncfusion.Maui.Diagram) for version compatibility.

---

## Step 3: Register Syncfusion core

In **MauiProgram.cs**, add the Syncfusion hosting namespace and register the Syncfusion core handler:

```csharp
using Syncfusion.Maui.Core.Hosting;

namespace DiagramDemo;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();

        builder
            .UseMauiApp<App>()
            .ConfigureSyncfusionCore();  // Register Syncfusion core

        return builder.Build();
    }
}
```

**Important:** The `ConfigureSyncfusionCore()` call must happen before the application creates any Syncfusion controls. This initializes handlers and resources.

---

## Step 4: Register the license key

Register your Syncfusion license key before the application creates any Syncfusion controls. A common pattern is to register in **App.xaml.cs**:

```csharp
using Syncfusion.Licensing;

namespace DiagramDemo;

public partial class App : Application
{
    public App()
    {
        // Register license key before creating Syncfusion controls
        Syncfusion.Licensing.SyncfusionLicenseProvider.RegisterLicense("YOUR_LICENSE_KEY");
        
        InitializeComponent();
        MainPage = new AppShell();
    }
}
```

**Note:**
- Do not commit license keys to source control. Use environment variables, secure configuration, or CI/CD secrets.
- Visit the [Syncfusion licensing guide](https://help.syncfusion.com/maui/licensing/how-to-register-in-an-application) for detailed setup options.
- Trial licenses work without registration but display trial messages.

---

## Step 5: Add the Diagram control

In **MainPage.xaml**, add the Diagram namespace and control:

```xml
<?xml version="1.0" encoding="utf-8" ?>
<ContentPage xmlns="http://schemas.microsoft.com/dotnet/2021/maui"
             xmlns:x="http://schemas.microsoft.com/winfx/2009/xaml"
             xmlns:diagram="clr-namespace:Syncfusion.Maui.Diagram;assembly=Syncfusion.Maui.Diagram"
             x:Class="DiagramDemo.MainPage"
             Title="Diagram Demo">
    
    <diagram:SfDiagram x:Name="diagram" />
    
</ContentPage>
```

The `x:Name="diagram"` attribute makes the control accessible from the code-behind.

---

## Step 6: Add your first nodes and connector

In **MainPage.xaml.cs**, create nodes and connect them:

```csharp
using System.Collections.ObjectModel;
using Syncfusion.Maui.Diagram;

namespace DiagramDemo;

public partial class MainPage : ContentPage
{
    public MainPage()
    {
        InitializeComponent();

        // Create first node (Ellipse / Start)
        Node node1 = new Node
        {
            Id = "node1",
            OffsetX = 300,
            OffsetY = 60,
            Width = 120,
            Height = 40,
            Shape = new BasicShape() { Shape = NodeBasicShapes.Ellipse }
        };
        
        ShapeStyle style = new ShapeStyle();
        style.Fill = Colors.CornflowerBlue;
        style.StrokeColor = Colors.Black;
        style.StrokeWidth = 2;
        node1.Style = style;
        
        node1.Annotations.Add(new ShapeAnnotation { Content = "Begin" });
        diagram.Nodes.Add(node1);

        // Create second node (Process)
        Node node2 = new Node
        {
            Id = "node2",
            OffsetX = 300,
            OffsetY = 160,
            Width = 120,
            Height = 60,
            Shape = new FlowShape() { Shape = NodeFlowShapes.PreDefinedProcess }
        };
        
        node2.Style = style;
        node2.Annotations.Add(new ShapeAnnotation { Content = "Process Order" });
        diagram.Nodes.Add(node2);

        // Create connector (Straight line with arrow)
        Connector connector = new Connector
        {
            Id = "connector1",
            SourceID = "node1",
            TargetID = "node2",
            Type = ConnectorSegmentType.Orthogonal,
            TargetDecorator = new DecoratorSettings
            {
                Shape = DecoratorShape.Arrow,
                Width = 8,
                Height = 8
            }
        };
        diagram.Connectors.Add(connector);
    }
}
```

**Result:** You now have a diagram with two nodes (an ellipse and a process box) connected by an orthogonal connector with an arrow decorator.

---

## Next Steps

- **Customize nodes:** See `nodes.md` for shapes, sizing, rotation, and styling.
- **Add more connectors:** See `connectors.md` for connector types and decorators.
- **Define connection points:** See `ports.md` to control where connectors attach.
- **Add labels:** See `annotations.md` to label nodes and connectors.
- **Build a symbol palette:** See `symbol-palette.md` for drag-and-drop symbols.
- **Persist diagrams:** See `save-load.md` to save and restore user work.
- **Share diagrams:** See `export-print.md` to export and print.

---

## Common Issues

**Q: "The type or namespace 'Syncfusion' could not be found"**
- Ensure you installed `Syncfusion.Maui.Diagram` NuGet package.
- Check that `ConfigureSyncfusionCore()` is called in `MauiProgram.cs`.

**Q: "License validation failed"**
- Ensure the license key is registered in `App.xaml.cs` before `InitializeComponent()`.
- Check for typos in the license key string.

**Q: Diagram is empty or nodes not visible**
- Ensure `diagram.Nodes.Add()` is called after `InitializeComponent()`.
- Verify node `OffsetX` and `OffsetY` are within the diagram viewport.
- Check that styles and visibility are applied (default is visible).

