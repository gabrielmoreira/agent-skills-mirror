# Annotations in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Annotation Types](#annotation-types)
- [Node Annotations](#node-annotations)
- [Connector Annotations](#connector-annotations)
- [Annotation Properties](#annotation-properties)
- [Styling Annotations](#styling-annotations)
- [Positioning Annotations](#positioning-annotations)
- [Multiple Annotations](#multiple-annotations)

---

## Overview

Annotations are text labels that describe diagram elements. They improve readability and help document processes, decisions, and relationships within diagrams.

The Diagram control supports:
- **Node annotations** – Labels inside or around nodes
- **Connector annotations** – Labels along connector paths

---

## Annotation Types

| Type | Class | Use Case |
|------|-------|----------|
| Node annotation | `ShapeAnnotation` | Text labels for nodes |
| Connector annotation | `PathAnnotation` | Text labels for connectors |

---

## Node Annotations

Node annotations add text labels to nodes. They are added to the `Node.Annotations` collection:

```csharp
using Syncfusion.Maui.Diagram;

Node node = new Node
{
    Id = "processNode",
    OffsetX = 200,
    OffsetY = 150,
    Width = 120,
    Height = 60,
    Shape = new FlowShape { Shape = NodeFlowShapes.Process }
};

// Add annotation
node.Annotations.Add(new ShapeAnnotation
{
    Id = "label1",
    Content = "Process Order"
});

diagram.Nodes.Add(node);
```

**Result:** The text "Process Order" appears inside the process node.

---

## Connector Annotations

Connector annotations add text labels along connector paths. They are added to the `Connector.Annotations` collection:

```csharp
Connector connector = new Connector
{
    Id = "connector1",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Orthogonal
};

// Add annotation
connector.Annotations.Add(new PathAnnotation
{
    Id = "conditionLabel",
    Content = "Yes"
});

diagram.Connectors.Add(connector);
```

**Result:** The text "Yes" appears along the connector path.

---

## Annotation Properties

Both `ShapeAnnotation` and `PathAnnotation` share these properties:

| Property | Type | Description |
|----------|------|-------------|
| `Id` | string | Unique identifier for the annotation |
| `Content` | string | Display text |
| `Style` | TextStyle | Font, size, color, bold, italic |
| `Offset` | DiagramPoint | Position relative to parent |
| `HorizontalAlignment` | AnnotationHorizontalAlignment | Left, Center, Right, Stretch, Auto |
| `VerticalAlignment` | AnnotationVerticalAlignment | Top, Center, Bottom, Stretch, Auto |

---

## Styling Annotations

Use the `Style` property with `TextStyle` class to customize text appearance:

```csharp
ShapeAnnotation styledAnnotation = new ShapeAnnotation
{
    Content = "Important Process",
    Style = new TextStyle
    {
        FontFamily = "Arial",          // Font family
        FontSize = 14,                 // Font size
        Color = Colors.DarkRed,        // Text color
        Fill = Colors.Yellow,          // Background color
        Bold = true,                   // Bold text
        Italic = false                 // Italic text
    }
};
```

**Text styling properties:**

| Property | Type | Description | Example |
|----------|------|-------------|---------|
| `FontFamily` | string | Font name | `"Arial"`, `"Courier"` |
| `FontSize` | double | Size in device-independent units | `12`, `14`, `16` |
| `Color` | Color | Text color | `Colors.Red`, `Colors.Blue` |
| `Fill` | Color | Background color | `Colors.Yellow` |
| `Bold` | bool | Bold text | `true`, `false` |
| `Italic` | bool | Italic text | `true`, `false` |

**Example: Color-coded annotations**
```csharp
// Success annotation - green text
ShapeAnnotation successAnnotation = new ShapeAnnotation
{
    Content = "Completed",
    Style = new TextStyle
    {
        Color = Colors.Green,
        Bold = true
    }
};

// Error annotation - red text on light red background
ShapeAnnotation errorAnnotation = new ShapeAnnotation
{
    Content = "Error",
    Style = new TextStyle
    {
        Color = Colors.Red,
        Fill = Colors.LightPink,
        Bold = true
    }
};

// Warning annotation - orange text
ShapeAnnotation warningAnnotation = new ShapeAnnotation
{
    Content = "Warning",
    Style = new TextStyle
    {
        Color = Colors.Orange,
        Italic = true
    }
};
```

---

## Positioning Annotations

### Node Annotation Positioning

Node annotations are positioned relative to the node using `Offset` (normalized coordinates):

```csharp
Node node = new Node
{
    Id = "positionedNode",
    OffsetX = 300,
    OffsetY = 200,
    Width = 120,
    Height = 60
};

// Center annotation (default)
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Process",
    Offset = new DiagramPoint(0.5, 0.5)
});

// Top annotation
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Top Label",
    Offset = new DiagramPoint(0.5, 0)
});

// Bottom annotation
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Bottom Label",
    Offset = new DiagramPoint(0.5, 1)
});

// Left annotation
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Left",
    Offset = new DiagramPoint(0, 0.5)
});

// Right annotation
node.Annotations.Add(new ShapeAnnotation
{
    Content = "Right",
    Offset = new DiagramPoint(1, 0.5)
});

diagram.Nodes.Add(node);
```

**Normalized coordinates for node annotations:**
- `Offset.X` – 0 (left edge) to 1 (right edge)
- `Offset.Y` – 0 (top edge) to 1 (bottom edge)
- `(0.5, 0.5)` – Center (default)

### Connector Annotation Positioning

Connector annotations are positioned along the connector path:

```csharp
Connector connector = new Connector
{
    Id = "connector1",
    SourceID = "node1",
    TargetID = "node2"
};

// Label at start of connector
connector.Annotations.Add(new PathAnnotation
{
    Content = "Start",
    Offset = 0.0
});

// Label at middle of connector
connector.Annotations.Add(new PathAnnotation
{
    Content = "Middle",
    Offset = 0.5
});

// Label at end of connector
connector.Annotations.Add(new PathAnnotation
{
    Content = "End",
    Offset = 1.0
});

diagram.Connectors.Add(connector);
```

**Path coordinates for connector annotations:**
- `0.0` – At source end
- `0.5` – At connector midpoint
- `1.0` – At target end

---

## Alignment

Control horizontal and vertical alignment using alignment enumerations:

```csharp
ShapeAnnotation alignedAnnotation = new ShapeAnnotation
{
    Content = "Aligned Text",
    HorizontalAlignment = AnnotationHorizontalAlignment.Center,
    VerticalAlignment = AnnotationVerticalAlignment.Center
};
```

**Horizontal alignment options:**
- `Left` – Align to left
- `Center` – Align to center
- `Right` – Align to right
- `Stretch` – Stretch to fill width
- `Auto` – Automatic alignment

**Vertical alignment options:**
- `Top` – Align to top
- `Center` – Align to center
- `Bottom` – Align to bottom
- `Stretch` – Stretch to fill height
- `Auto` – Automatic alignment

---

## Multiple Annotations

A single node or connector can have multiple annotations:

```csharp
Node multiAnnotationNode = new Node
{
    Id = "multi",
    OffsetX = 300,
    OffsetY = 200,
    Width = 150,
    Height = 80,
    Shape = new FlowShape { Shape = NodeFlowShapes.Process }
};

// Main title
multiAnnotationNode.Annotations.Add(new ShapeAnnotation
{
    Id = "title",
    Content = "Order Processing",
    Offset = new DiagramPoint(0.5, 0.3),
    Style = new TextStyle
    {
        FontSize = 14,
        Bold = true
    }
};

// Status badge
multiAnnotationNode.Annotations.Add(new ShapeAnnotation
{
    Id = "status",
    Content = "Active",
    Offset = new DiagramPoint(0.5, 0.7),
    Style = new TextStyle
    {
        FontSize = 10,
        Color = Colors.Green
    }
});

diagram.Nodes.Add(multiAnnotationNode);
```

**Use cases for multiple annotations:**
- Title and subtitle
- Main label with status
- Price and discount information
- Name and description

---

## Example: Complete Labeled Flowchart

```csharp
// Start node
Node startNode = new Node
{
    Id = "start",
    OffsetX = 300,
    OffsetY = 50,
    Width = 80,
    Height = 50,
    Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
    Style = new ShapeStyle { Fill = Colors.LightGreen }
};
startNode.Annotations.Add(new ShapeAnnotation
{
    Content = "Start",
    Style = new TextStyle { Bold = true }
});
diagram.Nodes.Add(startNode);

// Process node
Node processNode = new Node
{
    Id = "process",
    OffsetX = 300,
    OffsetY = 150,
    Width = 120,
    Height = 60,
    Shape = new FlowShape { Shape = NodeFlowShapes.Process },
    Style = new ShapeStyle { Fill = Colors.LightBlue }
};
processNode.Annotations.Add(new ShapeAnnotation
{
    Content = "Validate Order"
});
diagram.Nodes.Add(processNode);

// Decision node
Node decisionNode = new Node
{
    Id = "decision",
    OffsetX = 300,
    OffsetY = 280,
    Width = 100,
    Height = 100,
    Shape = new FlowShape { Shape = NodeFlowShapes.Decision },
    Style = new ShapeStyle { Fill = Colors.Yellow }
};
decisionNode.Annotations.Add(new ShapeAnnotation
{
    Content = "Valid?"
});
diagram.Nodes.Add(decisionNode);

// End nodes
Node successNode = new Node
{
    Id = "success",
    OffsetX = 450,
    OffsetY = 280,
    Width = 80,
    Height = 50,
    Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
    Style = new ShapeStyle { Fill = Colors.LightGreen }
};
successNode.Annotations.Add(new ShapeAnnotation { Content = "Success" });
diagram.Nodes.Add(successNode);

Node failureNode = new Node
{
    Id = "failure",
    OffsetX = 150,
    OffsetY = 280,
    Width = 80,
    Height = 50,
    Shape = new FlowShape { Shape = NodeFlowShapes.Terminator },
    Style = new ShapeStyle { Fill = Colors.LightCoral }
};
failureNode.Annotations.Add(new ShapeAnnotation { Content = "Reject" });
diagram.Nodes.Add(failureNode);

// Connectors with labels
Connector conn1 = new Connector
{
    Id = "conn1",
    SourceID = "start",
    TargetID = "process",
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings { Shape = DecoratorShape.Arrow }
};
diagram.Connectors.Add(conn1);

Connector conn2 = new Connector
{
    Id = "conn2",
    SourceID = "process",
    TargetID = "decision",
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings { Shape = DecoratorShape.Arrow }
};
diagram.Connectors.Add(conn2);

Connector successPath = new Connector
{
    Id = "success",
    SourceID = "decision",
    TargetID = "success",
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings { Shape = DecoratorShape.Arrow },
    Style = new ShapeStyle { StrokeColor = Colors.Green, StrokeWidth = 2 }
};
successPath.Annotations.Add(new PathAnnotation
{
    Content = "Yes",
    Offset = 0.5,
    Style = new TextStyle { Color = Colors.Green, Bold = true }
});
diagram.Connectors.Add(successPath);

Connector failurePath = new Connector
{
    Id = "failure",
    SourceID = "decision",
    TargetID = "failure",
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings { Shape = DecoratorShape.Arrow },
    Style = new ShapeStyle { StrokeColor = Colors.Red, StrokeWidth = 2 }
};
failurePath.Annotations.Add(new PathAnnotation
{
    Content = "No",
    Offset = 0.5,
    Style = new TextStyle { Color = Colors.Red, Bold = true }
});
diagram.Connectors.Add(failurePath);
```

---

## Best Practices

1. **Keep text concise** – Short labels improve readability.
2. **Use consistent styling** – Same type of label should have same style.
3. **Color-code important labels** – Different colors for different meanings.
4. **Avoid overlapping labels** – Position annotations to not obscure diagram elements.
5. **Use bold for emphasis** – Important labels should stand out.
6. **Label connectors** – Decision paths especially benefit from labels.
7. **Consider accessibility** – Sufficient contrast between text and background.

