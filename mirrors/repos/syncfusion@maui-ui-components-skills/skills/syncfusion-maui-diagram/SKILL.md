---
name: syncfusion-maui-diagram
description: Implement the Syncfusion .NET MAUI Diagram (SfDiagram) control for creating flowcharts, org charts, workflow diagrams, and node-connector visualizations. Use this when adding nodes, connectors, ports, annotations, symbol palettes, hierarchical, organizational chart or mind map layouts with a data source, or saving, loading, exporting and printing diagrams in .NET MAUI applications. Essential for building diagram designers, process flow editors, and graphical editors.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# .NET MAUI Diagram (SfDiagram)

The Syncfusion .NET MAUI Diagram control enables you to create interactive, visual diagrams with nodes, connectors, ports, and annotations. Use it for flowcharts, workflow management, organizational charts, state machines, and any graphical application requiring node-based editing.

**Key capabilities:**
- Create and manipulate nodes with built-in and flowchart shapes
- Connect nodes using straight or orthogonal connectors
- Define precise connection points with ports
- Add text labels with annotations
- Arrange nodes automatically with Hierarchical Tree, Organizational Chart and Mind Map layouts, from nodes/connectors or a `DataSource`
- Organize symbols with a drag-and-drop palette
- Save and load diagram state
- Export to files and print diagrams

---

## Documentation and Navigation Guide

**For project setup and first diagram:**
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- NuGet package installation
- Handler registration in `MauiProgram.cs`
- License key registration
- Creating your first diagram with nodes and connectors

**For creating and customizing nodes:**
📄 **Read:** [references/nodes.md](references/nodes.md)
- Node creation and properties
- Position, size, and rotation
- Basic shapes (Rectangle, Ellipse, Hexagon, Triangle, etc.)
- Flowchart shapes (Process, Decision, Terminator, etc.)
- Appearance and styling with `ShapeStyle`
- Node selection and interaction

**For connecting nodes with connectors:**
📄 **Read:** [references/connectors.md](references/connectors.md)
- Creating connectors between nodes
- Straight and orthogonal connector types
- Connecting via ports for predictable routing
- Connector endpoints (SourcePoint, TargetPoint)
- Styling connectors (color, width, dash patterns)
- Connector decorators (arrows, circles, diamonds)

**For defining connection points:**
📄 **Read:** [references/ports.md](references/ports.md)
- Creating ports on nodes
- Port positioning with normalized coordinates
- Port visibility control
- Connecting connectors to specific ports
- Common port positions (top, bottom, left, right, center)

**For adding text labels:**
📄 **Read:** [references/annotations.md](references/annotations.md)
- Node annotations (ShapeAnnotation) for labels within nodes
- Connector annotations (PathAnnotation) for labels along connectors
- Text styling (font, size, color, bold, italic)
- Positioning and alignment options
- Multiple annotations per element

**For populating the diagram from a data source:**
📄 **Read:** [references/data-binding.md](references/data-binding.md)
- `DataSourceSettings` (`DataSource`, `Id`, `ParentId`, `Root`)
- `NodeDefaults`, `ConnectorDefaults` and `AnnotationMapping`

**For hierarchical tree layout:**
📄 **Read:** [references/hierarchical-layout.md](references/hierarchical-layout.md)
- `DiagramLayout` with `Type="HierarchicalTree"`
- Layout from nodes/connectors or from a DataSource

**For organizational charts:**
📄 **Read:** [references/org-chart-layout.md](references/org-chart-layout.md)
- `OrganizationalChart` layout with DataSource or nodes/connectors
- `GetLayoutInfo`, `TreeInfo`, sub-tree orientation and alignment
- Assistant nodes

**For mind maps:**
📄 **Read:** [references/mindmap-layout.md](references/mindmap-layout.md)
- `DiagramLayoutType.MindMap`, Horizontal/Vertical orientation
- Branch control with `GetBranch` and `LayoutInfoMapping`
- `DoLayoutAsync` in the `Created` event

**For symbol palettes and drag-and-drop:**
📄 **Read:** [references/symbol-palette.md](references/symbol-palette.md)
- Setting up the SymbolPalette control
- Creating palettes with categorized symbols
- Dragging symbols onto the diagram
- Symbol sizing and search functionality
- Expand modes and palette organization

**For persistence:**
📄 **Read:** [references/save-load.md](references/save-load.md)
- Serializing diagrams to JSON
- Saving diagram state to storage
- Deserializing and restoring diagrams
- Handling async load operations

**For sharing and printing:**
📄 **Read:** [references/export-print.md](references/export-print.md)
- Exporting diagrams to files
- Printing diagrams through system print dialog
- Fit-to-page for complete visibility
- Best practices for sharing and archiving

---

## Quick Start

Create a basic diagram with two connected nodes:

```csharp
// In MauiProgram.cs
using Syncfusion.Maui.Core.Hosting;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder()
            .UseMauiApp<App>()
            .ConfigureSyncfusionCore();
        return builder.Build();
    }
}

// In MainPage.xaml
<?xml version="1.0" encoding="utf-8" ?>
<ContentPage xmlns:diagram="clr-namespace:Syncfusion.Maui.Diagram;assembly=Syncfusion.Maui.Diagram"
             x:Class="DiagramDemo.MainPage">
    <diagram:SfDiagram x:Name="diagram" />
</ContentPage>

// In MainPage.xaml.cs
using Syncfusion.Maui.Diagram;

public partial class MainPage : ContentPage
{
    public MainPage()
    {
        InitializeComponent();

        // Create first node
        Node node1 = new Node
        {
            Id = "node1",
            OffsetX = 300,
            OffsetY = 100,
            Width = 120,
            Height = 60,
            Shape = new BasicShape { Shape = NodeBasicShapes.Ellipse },
            Style = new ShapeStyle { Fill = Colors.CornflowerBlue }
        };
        node1.Annotations.Add(new ShapeAnnotation { Content = "Start" });
        diagram.Nodes.Add(node1);

        // Create second node
        Node node2 = new Node
        {
            Id = "node2",
            OffsetX = 300,
            OffsetY = 250,
            Width = 120,
            Height = 60,
            Shape = new FlowShape { Shape = NodeFlowShapes.Process },
            Style = new ShapeStyle { Fill = Colors.LightGreen }
        };
        node2.Annotations.Add(new ShapeAnnotation { Content = "Process" });
        diagram.Nodes.Add(node2);

        // Connect with orthogonal connector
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

---

## Common Patterns

### Pattern 1: Flowchart with Decision Node

```csharp
// Decision node (diamond shape)
Node decisionNode = new Node
{
    Id = "decision",
    OffsetX = 300,
    OffsetY = 150,
    Width = 100,
    Height = 100,
    Shape = new BasicShape { Shape = NodeBasicShapes.Diamond },
    Style = new ShapeStyle { Fill = Colors.Yellow }
};
decisionNode.Annotations.Add(new ShapeAnnotation { Content = "Decision?" });
diagram.Nodes.Add(decisionNode);
```

### Pattern 2: Connector with Label

```csharp
Connector connector = new Connector
{
    Id = "labeledConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Orthogonal
};
connector.Annotations.Add(new PathAnnotation { Content = "Yes" });
diagram.Connectors.Add(connector);
```

### Pattern 3: Port-Based Connection

```csharp
// Add port to node
Node node = new Node { Id = "portNode", OffsetX = 200, OffsetY = 200 };
node.Ports.Add(new PointPort
{
    Id = "RightPort",
    Offset = new DiagramPoint(1, 0.5),
    Visibility = PortVisibility.Visible
});
diagram.Nodes.Add(node);

// Connect via port
Connector connector = new Connector
{
    Id = "portConnector",
    SourceID = "node1",
    SourcePortID = "RightPort",
    TargetID = "portNode",
    Type = ConnectorSegmentType.Orthogonal
};
diagram.Connectors.Add(connector);
```

### Pattern 4: Styled Annotation

```csharp
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Important Process",
    Style = new TextStyle
    {
        FontSize = 14,
        Bold = true,
        Color = Colors.Red,
        FontFamily = "Arial"
    }
});
```

---

## Key Classes and Enums

| Class | Purpose |
|-------|---------|
| `SfDiagram` | Main diagram control container |
| `Node` | Visual element representing processes, decisions, etc. |
| `Connector` | Line connecting nodes with decorators |
| `PointPort` | Connection point on a node |
| `ShapeAnnotation` | Text label on a node |
| `PathAnnotation` | Text label along a connector |
| `ShapeStyle` | Styling for nodes and decorators (fill, stroke, opacity) |
| `TextStyle` | Text styling for annotations (font, size, color) |
| `BasicShape` | Geometric shapes (Rectangle, Ellipse, Diamond, etc.) |
| `FlowShape` | Flowchart symbols (Process, Decision, Terminator, etc.) |
| `SymbolPalette` | Palette for dragging symbols onto diagram |
| `DecoratorSettings` | Arrow/marker at connector endpoints |

| Enum | Values | Purpose |
|------|--------|---------|
| `NodeBasicShapes` | Rectangle, Ellipse, Hexagon, Diamond, Triangle, etc. | Geometric shapes for nodes |
| `NodeFlowShapes` | Process, Decision, Terminator, PreDefinedProcess, etc. | Flowchart symbols |
| `ConnectorSegmentType` | Straight, Orthogonal | Connector routing style |
| `DecoratorShape` | Arrow, Circle, Diamond, OpenArrow, etc. | Connector endpoint decorators |
| `PortVisibility` | Visible, Collapse, Hidden | When ports are visible |
| `AnnotationHorizontalAlignment` | Left, Center, Right, Stretch, Auto | Horizontal position |
| `AnnotationVerticalAlignment` | Top, Center, Bottom, Stretch, Auto | Vertical position |

---

## Common Use Cases

**1. Business Process Diagram**
Create flowcharts showing process steps, decisions, and outcomes with labeled connectors to document workflows.

**2. Organizational Chart**
Display hierarchical structures with parent-child relationships using nodes positioned vertically and orthogonal connectors.

**3. State Machine Diagram**
Model system states as nodes and transitions as connectors with labels indicating trigger conditions.

**4. Network Topology Diagram**
Visualize network components (servers, devices) as nodes and connections as labeled connectors.

**5. Diagram Designer Application**
Build a full editor with a symbol palette, draggable nodes, connectors, and persistence features.

---

## Installation & Licensing

- **NuGet Package:** `Syncfusion.Maui.Diagram`
- **.NET MAUI Version:** .NET 8 or later
- **License Key:** Required. Register before controls are initialized. See [Getting Started](references/getting-started.md).

