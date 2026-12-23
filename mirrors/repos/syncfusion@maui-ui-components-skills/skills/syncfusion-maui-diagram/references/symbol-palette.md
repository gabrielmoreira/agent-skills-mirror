# Symbol Palette in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [SymbolPalette Control](#symbolpalette-control)
- [Palette Class](#palette-class)
- [Adding Symbols](#adding-symbols)
- [Multiple Palettes](#multiple-palettes)
- [Drag and Drop](#drag-and-drop)
- [Search Functionality](#search-functionality)
- [Expand Mode](#expand-mode)

---

## Overview

The Symbol Palette is a UI component that displays reusable symbols (nodes) organized into categories. Users drag symbols from the palette onto the diagram surface to create new diagram elements quickly.

Symbol palettes are essential for:
- Diagram designer applications (flowchart builders, org chart tools)
- Reducing repetitive node creation
- Organizing symbols by category (Basic Shapes, Flow Shapes, etc.)
- Improving user productivity

---

## SymbolPalette Control

The `SymbolPalette` control exposes palettes to users:

```csharp
using Syncfusion.Maui.Diagram;

// In XAML
<diagram:SymbolPalette x:Name="symbolPalette"
                       SymbolHeight="70"
                       SymbolWidth="70"
                       EnableSearch="True" />
```

**or in C#:**

```csharp
SymbolPalette symbolPalette = new SymbolPalette
{
    SymbolHeight = 70,
    SymbolWidth = 70,
    EnableSearch = true
};
```

**SymbolPalette properties:**

| Property | Type | Description | Status |
|----------|------|-------------|--------|
| `SymbolHeight` | double | Height applied to symbols | Implemented |
| `SymbolWidth` | double | Width applied to symbols | Implemented |
| `EnableSearch` | bool | Show/hide search box | Implemented |
| `Palettes` | ICollection<Palette> | Collection of palette categories | Implemented |
| `ExpandMode` | DiagramPaletteExpandMode | Single or multiple expand | Implemented |

---

## Palette Class

A `Palette` represents a category of symbols:

```csharp
Palette basicShapesPalette = new Palette
{
    Id = "basicShapes",
    Title = "Basic Shapes",
    IsExpanded = true
};
```

**Palette properties:**

| Property | Type | Description | Status |
|----------|------|-------------|--------|
| `Id` | string | Unique identifier | Implemented |
| `Title` | string | Display name | Implemented |
| `Symbols` | ICollection<Node> | Nodes shown as symbols | Implemented |
| `IsExpanded` | bool | Initially expanded | Implemented |
| `IconCss` | string | Icon (if applicable) | Implemented |

---

## Adding Symbols

Symbols are nodes added to a palette. Each symbol represents a template that users can drag onto the diagram:

```csharp
// Create basic shapes palette
Palette basicPalette = new Palette
{
    Id = "basicShapes",
    Title = "Basic Shapes",
    IsExpanded = true
};

ShapeStyle style = new ShapeStyle();
style.Fill = Colors.CornflowerBlue;
style.StrokeColor = Colors.Black;
style.StrokeWidth = 2;

// Add rectangle symbol
basicPalette.Symbols.Add(new Node
{
    Id = "Rectangle",
    Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
    Height = 70,
    Width = 70,
    Style = style
});

// Add ellipse symbol
basicPalette.Symbols.Add(new Node
{
    Id = "Ellipse",
    Shape = new BasicShape { Shape = NodeBasicShapes.Ellipse },
    Height = 70,
    Width = 70,
    Style = style
});

// Add diamond symbol
basicPalette.Symbols.Add(new Node
{
    Id = "Diamond",
    Shape = new BasicShape { Shape = NodeBasicShapes.Diamond },
    Height = 70,
    Width = 70,
    Style = style
});

// Add palette to symbol palette control
symbolPalette.Palettes.Add(basicPalette);
```

**Key point:** Symbol `Id` and `Shape` are critical. Users will drag these symbols onto the diagram to create new nodes.

---

## Multiple Palettes

Most diagram editors organize symbols into multiple palettes by category:

```csharp
// Create basic shapes palette
Palette basicPalette = new Palette
{
    Id = "basicShapes",
    Title = "Basic Shapes",
    IsExpanded = true
};

ShapeStyle basicStyle = new ShapeStyle
{
    Fill = Colors.CornflowerBlue,
    StrokeColor = Colors.Black,
    StrokeWidth = 2
};

// Add basic shapes
basicPalette.Symbols.Add(new Node
{
    Id = "rect",
    Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
    Height = 70,
    Width = 70,
    Style = basicStyle
});

basicPalette.Symbols.Add(new Node
{
    Id = "ellipse",
    Shape = new BasicShape { Shape = NodeBasicShapes.Ellipse },
    Height = 70,
    Width = 70,
    Style = basicStyle
});

basicPalette.Symbols.Add(new Node
{
    Id = "diamond",
    Shape = new BasicShape { Shape = NodeBasicShapes.Diamond },
    Height = 70,
    Width = 70,
    Style = basicStyle
});

// Create flowchart shapes palette
Palette flowPalette = new Palette
{
    Id = "flowShapes",
    Title = "Flow Shapes",
    IsExpanded = false  // Collapsed by default
};

ShapeStyle flowStyle = new ShapeStyle
{
    Fill = Colors.LightGreen,
    StrokeColor = Colors.Black,
    StrokeWidth = 2
};

// Add flowchart shapes
flowPalette.Symbols.Add(new Node
{
    Id = "process",
    Shape = new FlowShape { Shape = NodeFlowShapes.Process },
    Height = 70,
    Width = 70,
    Style = flowStyle
});

flowPalette.Symbols.Add(new Node
{
    Id = "decision",
    Shape = new FlowShape { Shape = NodeFlowShapes.Decision },
    Height = 70,
    Width = 70,
    Style = flowStyle
});

flowPalette.Symbols.Add(new Node
{
    Id = "terminator",
    Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
    Height = 70,
    Width = 70,
    Style = flowStyle
});

flowPalette.Symbols.Add(new Node
{
    Id = "document",
    Shape = new FlowShape { Shape = NodeFlowShapes.Document },
    Height = 70,
    Width = 70,
    Style = flowStyle
});

// Add both palettes to symbol palette
symbolPalette.Palettes.Add(basicPalette);
symbolPalette.Palettes.Add(flowPalette);
```

---

## Drag and Drop

Users drag symbols from the palette onto the diagram to create new nodes:

1. **Visual feedback** – Palette shows symbols as draggable items
2. **Drag action** – User clicks and drags symbol from palette
3. **Drop on diagram** – Symbol appears on diagram at drop position
4. **Automatic creation** – New node is added to `diagram.Nodes` with palette symbol properties

**Example: User workflow**
```
1. User sees "Rectangle" symbol in "Basic Shapes" palette
2. User clicks and drags rectangle symbol onto diagram
3. New rectangular node is created at drop position
4. Rectangle is added to diagram.Nodes collection
```

No additional code is needed for drag-and-drop; it's built into the `SymbolPalette` control.

---

## Search Functionality

Enable the search box to let users quickly find symbols:

```csharp
SymbolPalette symbolPalette = new SymbolPalette
{
    EnableSearch = true,
    SymbolHeight = 70,
    SymbolWidth = 70
};
```

**How search works:**
- Text box appears above palettes
- User types symbol name (e.g., "rect", "decision")
- Palette filters symbols matching the search term
- Only matching symbols display

**Tip:** Use meaningful symbol IDs to make search effective. For example:
- `"rectangle"` instead of `"s1"`
- `"decision-diamond"` instead of `"dd"`
- `"document"` instead of `"doc1"`

---

## Expand Mode

Control how palettes expand using `ExpandMode`:

```csharp
// Only one palette can be expanded at a time (default)
symbolPalette.ExpandMode = DiagramPaletteExpandMode.Single;

// Multiple palettes can be expanded simultaneously
symbolPalette.ExpandMode = DiagramPaletteExpandMode.Multiple;
```

**ExpandMode options:**

| Mode | Behavior |
|------|----------|
| `Single` | Only one palette open at a time; opening another closes the current one |
| `Multiple` | All palettes can be open simultaneously |

**Recommendation:** Use `Single` for many palettes (improves screen space), use `Multiple` for few palettes.

---

## Complete Example: Flowchart Designer

```csharp
// In MainPage.xaml
<?xml version="1.0" encoding="utf-8" ?>
<ContentPage xmlns:diagram="clr-namespace:Syncfusion.Maui.Diagram;assembly=Syncfusion.Maui.Diagram"
             x:Class="FlowchartDesigner.MainPage">
    
    <Grid ColumnDefinitions="150,*" ColumnSpacing="10">
        <!-- Symbol Palette (left panel) -->
        <diagram:SymbolPalette x:Name="symbolPalette"
                               SymbolHeight="60"
                               SymbolWidth="60"
                               EnableSearch="True"
                               ExpandMode="Single" />
        
        <!-- Diagram (main area) -->
        <diagram:SfDiagram x:Name="diagram"
                          Grid.Column="1" />
    </Grid>
</ContentPage>

// In MainPage.xaml.cs
using Syncfusion.Maui.Diagram;

public partial class MainPage : ContentPage
{
    public MainPage()
    {
        InitializeComponent();
        SetupSymbolPalette();
    }

    private void SetupSymbolPalette()
    {
        // Basic shapes palette
        Palette basicPalette = new Palette
        {
            Id = "basicShapes",
            Title = "Basic Shapes",
            IsExpanded = true
        };

        ShapeStyle basicStyle = new ShapeStyle
        {
            Fill = Colors.SkyBlue,
            StrokeColor = Colors.Black,
            StrokeWidth = 1
        };

        basicPalette.Symbols.Add(new Node
        {
            Id = "Rectangle",
            Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
            Height = 60,
            Width = 100,
            Style = basicStyle
        });

        basicPalette.Symbols.Add(new Node
        {
            Id = "Diamond",
            Shape = new BasicShape { Shape = NodeBasicShapes.Diamond },
            Height = 60,
            Width = 60,
            Style = basicStyle
        });

        basicPalette.Symbols.Add(new Node
        {
            Id = "Ellipse",
            Shape = new BasicShape { Shape = NodeBasicShapes.Ellipse },
            Height = 60,
            Width = 60,
            Style = basicStyle
        });

        // Flowchart shapes palette
        Palette flowPalette = new Palette
        {
            Id = "flowShapes",
            Title = "Flow Shapes",
            IsExpanded = false
        };

        ShapeStyle flowStyle = new ShapeStyle
        {
            Fill = Colors.LightGreen,
            StrokeColor = Colors.Black,
            StrokeWidth = 1
        };

        flowPalette.Symbols.Add(new Node
        {
            Id = "Process",
            Shape = new FlowShape { Shape = NodeFlowShapes.Process },
            Height = 60,
            Width = 100,
            Style = flowStyle
        });

        flowPalette.Symbols.Add(new Node
        {
            Id = "Decision",
            Shape = new FlowShape { Shape = NodeFlowShapes.Decision },
            Height = 60,
            Width = 60,
            Style = flowStyle
        });

        flowPalette.Symbols.Add(new Node
        {
            Id = "Start",
            Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
            Height = 50,
            Width = 80,
            Style = new ShapeStyle { Fill = Colors.LightGreen }
        });

        flowPalette.Symbols.Add(new Node
        {
            Id = "End",
            Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
            Height = 50,
            Width = 80,
            Style = new ShapeStyle { Fill = Colors.LightCoral }
        });

        // Add palettes to symbol palette
        symbolPalette.Palettes.Add(basicPalette);
        symbolPalette.Palettes.Add(flowPalette);
    }
}
```

---

## Best Practices

1. **Organize by category** – Group related symbols into palettes.
2. **Use clear names** – Symbol IDs should indicate their purpose.
3. **Consistent sizing** – Symbols in same palette should have same dimensions.
4. **Color-code palettes** – Different palette categories can have different colors.
5. **Enable search** – For palettes with many symbols.
6. **Meaningful annotations** – Add labels to symbols if helpful.
7. **Pre-configure common workflows** – Add frequently-used symbol combinations.

