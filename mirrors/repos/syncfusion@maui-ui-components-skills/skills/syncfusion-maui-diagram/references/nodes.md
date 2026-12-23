# Nodes in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Creating Nodes](#creating-nodes)
- [Node Properties](#node-properties)
- [Positioning Nodes](#positioning-nodes)
- [Sizing Nodes](#sizing-nodes)
- [Rotating Nodes](#rotating-nodes)
- [Node Shapes](#node-shapes)
- [Styling Nodes](#styling-nodes)
- [Node Selection](#node-selection)

---

## Overview

Nodes are the primary visual elements in a diagram. They represent processes, decisions, documents, events, and other entities in flowcharts, workflows, and organizational charts.

A node is customizable through properties for position, size, rotation, shape, styling, ports, and annotations.

---

## Creating Nodes

A node is created using the `Node` class and added to the `SfDiagram.Nodes` collection:

```csharp
using Syncfusion.Maui.Diagram;

Node node = new Node
{
    Id = "node1",
    OffsetX = 200,
    OffsetY = 150,
    Width = 120,
    Height = 60
};

diagram.Nodes.Add(node);
```

**Key point:** Each node must have a unique `Id` within the diagram. This ID is used by connectors to reference the node.

---

## Node Properties

| Property | Type | Description |
|----------|------|-------------|
| `Id` | string | Unique identifier for the node |
| `OffsetX` | double | Horizontal center position |
| `OffsetY` | double | Vertical center position |
| `Width` | double | Node width in device-independent units |
| `Height` | double | Node height in device-independent units |
| `RotationAngle` | double | Rotation angle in degrees (0-360) |
| `Shape` | NodeShape | Built-in or custom shape (BasicShape, FlowShape) |
| `Style` | ShapeStyle | Visual appearance (fill, stroke, opacity) |
| `Ports` | ICollection<Port> | Connection points on the node |
| `Annotations` | ICollection<ShapeAnnotation> | Text labels on the node |
| `IsSelected` | bool | Whether the node is selected at runtime |

---

## Positioning Nodes

Position a node using `OffsetX` and `OffsetY`. These properties represent the center of the node relative to the diagram's origin:

```csharp
Node node = new Node
{
    Id = "node1",
    OffsetX = 300,  // Horizontal center
    OffsetY = 200   // Vertical center
};
diagram.Nodes.Add(node);
```

**Coordinate system:**
- **OffsetX increases** → Node moves right
- **OffsetX decreases** → Node moves left
- **OffsetY increases** → Node moves down
- **OffsetY decreases** → Node moves up

**Example: Arrange nodes in a column**
```csharp
for (int i = 0; i < 5; i++)
{
    Node node = new Node
    {
        Id = $"node{i}",
        OffsetX = 300,
        OffsetY = 100 + (i * 100),  // Stack vertically
        Width = 100,
        Height = 50
    };
    diagram.Nodes.Add(node);
}
```

---

## Sizing Nodes

Set node dimensions using `Width` and `Height`:

```csharp
Node node = new Node
{
    Id = "largeNode",
    Width = 200,    // Wider node
    Height = 100    // Taller node
};
diagram.Nodes.Add(node);
```

**Tips:**
- Use consistent sizing within a diagram type (all process boxes same size).
- Larger nodes accommodate more text or complex content.
- Smaller nodes create compact diagrams but may feel crowded.

**Dynamic sizing based on content:**
```csharp
// Adjust size to fit more annotation text
Node complexNode = new Node
{
    Id = "complexNode",
    Width = 180,
    Height = 80
};
complexNode.Annotations.Add(new ShapeAnnotation
{
    Content = "Multi-line\nAnnotation Text"
});
diagram.Nodes.Add(complexNode);
```

---

## Rotating Nodes

Rotate a node around its center using `RotationAngle`:

```csharp
Node node = new Node
{
    Id = "rotatedNode",
    OffsetX = 300,
    OffsetY = 200,
    Width = 100,
    Height = 50,
    RotationAngle = 45  // Rotate 45 degrees
};
diagram.Nodes.Add(node);
```

**Rotation values:**
- `0` → No rotation (normal orientation)
- `45` → 45-degree rotation
- `90` → Perpendicular rotation
- `180` → Upside down
- `360` → Full rotation (same as 0)

**Rotating with connector styling:**
```csharp
// Diamond-shaped decision node at 45 degrees
Node decisionNode = new Node
{
    Id = "decision",
    OffsetX = 300,
    OffsetY = 200,
    Width = 100,
    Height = 100,
    Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
    RotationAngle = 45  // Creates diamond appearance
};
diagram.Nodes.Add(decisionNode);
```

---

## Node Shapes

Nodes can display geometric shapes through `BasicShape` or flowchart symbols through `FlowShape`.

### Basic Shapes

Use `BasicShape` with `NodeBasicShapes` enumeration for geometric shapes:

```csharp
Node basicShapeNode = new Node
{
    Id = "ellipse",
    OffsetX = 200,
    OffsetY = 200,
    Width = 80,
    Height = 80,
    Shape = new BasicShape
    {
        Shape = NodeBasicShapes.Ellipse,
        CornerRadius = 8  // Optional: rounded corners
    }
};
diagram.Nodes.Add(basicShapeNode);
```

**Supported basic shapes:**
- `Rectangle` – Standard rectangular box
- `Ellipse` – Circle or oval
- `Hexagon` – Six-sided polygon
- `Parallelogram` – Slanted rectangular shape
- `Triangle` – Three-sided polygon
- `Plus` – Plus/cross sign
- `Star` – Star shape
- `Pentagon` – Five-sided polygon
- `Heptagon` – Seven-sided polygon
- `Octagon` – Eight-sided polygon
- `Trapezoid` – Trapezoidal shape
- `Decagon` – Ten-sided polygon

### Flowchart Shapes

Use `FlowShape` with `NodeFlowShapes` enumeration for flowchart symbols:

```csharp
Node flowShapeNode = new Node
{
    Id = "process",
    OffsetX = 300,
    OffsetY = 300,
    Width = 120,
    Height = 60,
    Shape = new FlowShape
    {
        Shape = NodeFlowShapes.Process
    }
};
diagram.Nodes.Add(flowShapeNode);
```

**Common flowchart shapes:**
- `Process` – Standard rectangular process box
- `Decision` – Diamond for decisions
- `Terminator` – Rounded rectangle for start/end
- `PreDefinedProcess` – Rectangle with double vertical lines
- `Document` – Shape with wavy bottom
- `Data` – Parallelogram for data input/output
- `DirectData` – Cylinder for databases
- `SequentialData` – Stack of rectangles

**Example: Decision node**
```csharp
Node decisionNode = new Node
{
    Id = "decision",
    OffsetX = 400,
    OffsetY = 200,
    Width = 100,
    Height = 100,
    Shape = new FlowShape { Shape = NodeFlowShapes.Decision }
};
diagram.Nodes.Add(decisionNode);
```

---

## Styling Nodes

Use the `Style` property with `ShapeStyle` class to customize appearance:

```csharp
Node node = new Node
{
    Id = "styledNode",
    OffsetX = 200,
    OffsetY = 150,
    Width = 120,
    Height = 60
};

ShapeStyle style = new ShapeStyle
{
    Fill = Colors.LightBlue,           // Background color
    StrokeColor = Colors.DarkBlue,     // Border color
    StrokeWidth = 2,                   // Border thickness
    Opacity = 0.8,                     // Transparency (0 = transparent, 1 = opaque)
    StrokeDashArray = "2,2"            // Dashed border pattern
};

node.Style = style;
diagram.Nodes.Add(node);
```

**Style properties:**

| Property | Description | Example |
|----------|-------------|---------|
| `Fill` | Background color | `Colors.LightBlue` |
| `StrokeColor` | Border color | `Colors.DarkBlue` |
| `StrokeWidth` | Border thickness | `2` |
| `Opacity` | Transparency (0-1) | `0.8` |
| `StrokeDashArray` | Dash pattern | `"2,2"` or `"0,0"` |

**Example: Color-coded nodes**
```csharp
// Success node - green
Node successNode = new Node
{
    Id = "success",
    Style = new ShapeStyle { Fill = Colors.LightGreen }
};

// Error node - red
Node errorNode = new Node
{
    Id = "error",
    Style = new ShapeStyle { Fill = Colors.LightCoral }
};

// Warning node - yellow
Node warningNode = new Node
{
    Id = "warning",
    Style = new ShapeStyle { Fill = Colors.Yellow }
};
```

---

## Node Selection

Check or set node selection at runtime using `IsSelected`:

```csharp
// Select a node programmatically
Node node = diagram.Nodes[0];
node.IsSelected = true;

// Check if node is selected
if (node.IsSelected)
{
    // Handle selection
}

// Deselect
node.IsSelected = false;
```

---

## Best Practices

1. **Use consistent sizing** – Keep nodes of the same type the same size for visual harmony.
2. **Label all nodes** – Add annotations to clarify purpose (see `annotations.md`).
3. **Color-code by type** – Use distinct colors for different node categories.
4. **Avoid rotation** – Reserve rotation for special cases (diamonds, emphasis).
5. **Use appropriate shapes** – Match shape to content (decision → diamond, process → rectangle).
6. **Space nodes evenly** – Maintain consistent distance for readability.
7. **Keep naming unique** – Use meaningful IDs for debugging and connector references.

