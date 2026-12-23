# Ports in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Creating Ports](#creating-ports)
- [Port Properties](#port-properties)
- [Port Positioning](#port-positioning)
- [Port Visibility](#port-visibility)
- [Connecting via Ports](#connecting-via-ports)
- [Styling Ports](#styling-ports)

---

## Overview

Ports define specific connection points on a node. Instead of allowing connectors to attach anywhere on a node, ports restrict connections to predefined locations, creating structured, predictable diagrams.

Ports are essential for:
- Workflow designers (precise connection control)
- Flowcharts (standard directional flows)
- Process diagrams (organized layouts)
- Node-based editors (professional appearance)

---

## Creating Ports

A port is created using the `PointPort` class and added to `Node.Ports` collection:

```csharp
using Syncfusion.Maui.Diagram;

Node node = new Node
{
    Id = "node1",
    OffsetX = 300,
    OffsetY = 200,
    Width = 120,
    Height = 60
};

node.Ports.Add(new PointPort
{
    Id = "TopPort",
    Offset = new DiagramPoint(0.5, 0),      // Top center
    Visibility = PortVisibility.Visible
});

diagram.Nodes.Add(node);
```

**Key point:** Each port must have a unique `Id` within its host node.

---

## Port Properties

| Property | Type | Description |
|----------|------|-------------|
| `Id` | string | Unique identifier within the host node |
| `Offset` | DiagramPoint | Normalized position (0-1 on each axis) |
| `Visibility` | PortVisibility | When the port is visible |
| `Style` | ShapeStyle | Visual styling (fill, stroke) |

---

## Port Positioning

Ports are positioned using normalized coordinates (0 to 1) relative to the node's edges:

```csharp
// Normalized coordinates:
// X: 0 = left edge, 0.5 = center, 1 = right edge
// Y: 0 = top edge, 0.5 = center, 1 = bottom edge

Node node = new Node
{
    Id = "positionedNode",
    OffsetX = 300,
    OffsetY = 200,
    Width = 120,
    Height = 60
};

// Top center port
node.Ports.Add(new PointPort
{
    Id = "TopPort",
    Offset = new DiagramPoint(0.5, 0)
});

// Left center port
node.Ports.Add(new PointPort
{
    Id = "LeftPort",
    Offset = new DiagramPoint(0, 0.5)
});

// Right center port
node.Ports.Add(new PointPort
{
    Id = "RightPort",
    Offset = new DiagramPoint(1, 0.5)
});

// Bottom center port
node.Ports.Add(new PointPort
{
    Id = "BottomPort",
    Offset = new DiagramPoint(0.5, 1)
});

// Center port (middle of node)
node.Ports.Add(new PointPort
{
    Id = "CenterPort",
    Offset = new DiagramPoint(0.5, 0.5)
});

diagram.Nodes.Add(node);
```

**Common port positions:**

| Position | Offset | Use Case |
|----------|--------|----------|
| Top center | `(0.5, 0)` | Incoming connector above |
| Bottom center | `(0.5, 1)` | Outgoing connector below |
| Left center | `(0, 0.5)` | Left-side connection |
| Right center | `(1, 0.5)` | Right-side connection |
| Center | `(0.5, 0.5)` | Flexible attachment point |
| Top-left | `(0, 0)` | Corner connections |
| Top-right | `(1, 0)` | Corner connections |
| Bottom-left | `(0, 1)` | Corner connections |
| Bottom-right | `(1, 1)` | Corner connections |

---

## Port Visibility

Control when ports are visible using `PortVisibility`:

```csharp
// Port always visible
PointPort visiblePort = new PointPort
{
    Id = "alwaysVisible",
    Visibility = PortVisibility.Visible
};

// Port visible only when node is selected
PointPort selectablePort = new PointPort
{
    Id = "onSelection",
    Visibility = PortVisibility.Collapse
};

// Port never visible (used for programmatic connection)
PointPort hiddenPort = new PointPort
{
    Id = "hidden",
    Visibility = PortVisibility.Hidden
};
```

**Visibility options:**
- `Visible` – Always shown on screen
- `Collapse` – Shown only when node is selected
- `Hidden` – Never shown (can still be used for connections)

---

## Connecting via Ports

Use `SourcePortID` and `TargetPortID` in the connector to connect to specific ports:

```csharp
// Create source node with ports
Node sourceNode = new Node
{
    Id = "source",
    OffsetX = 200,
    OffsetY = 200,
    Width = 100,
    Height = 60
};

sourceNode.Ports.Add(new PointPort
{
    Id = "RightPort",
    Offset = new DiagramPoint(1, 0.5),
    Visibility = PortVisibility.Visible
});

diagram.Nodes.Add(sourceNode);

// Create target node with ports
Node targetNode = new Node
{
    Id = "target",
    OffsetX = 400,
    OffsetY = 200,
    Width = 100,
    Height = 60
};

targetNode.Ports.Add(new PointPort
{
    Id = "LeftPort",
    Offset = new DiagramPoint(0, 0.5),
    Visibility = PortVisibility.Visible
});

diagram.Nodes.Add(targetNode);

// Connect via ports
Connector connector = new Connector
{
    Id = "portConnector",
    SourceID = "source",
    SourcePortID = "RightPort",      // Connect to source right port
    TargetID = "target",
    TargetPortID = "LeftPort",       // Connect to target left port
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Width = 8,
        Height = 8
    }
};

diagram.Connectors.Add(connector);
```

**Benefits:**
- Predictable connector routing
- Prevents visual overlap
- Professional diagram appearance
- Enables complex multi-port layouts

---

## Styling Ports

Customize port appearance using `Style`:

```csharp
PointPort styledPort = new PointPort
{
    Id = "styledPort",
    Offset = new DiagramPoint(0.5, 0),
    Visibility = PortVisibility.Visible,
    Style = new ShapeStyle
    {
        Fill = Colors.Blue,           // Port fill color
        StrokeColor = Colors.DarkBlue, // Port border color
        StrokeWidth = 2                // Border thickness
    }
};
```

---

## Example: Multi-Port Workflow Node

```csharp
// Create a process node with four directional ports (flowchart style)
Node processNode = new Node
{
    Id = "process",
    OffsetX = 300,
    OffsetY = 200,
    Width = 120,
    Height = 60,
    Shape = new FlowShape { Shape = NodeFlowShapes.Process }
};

ShapeStyle nodeStyle = new ShapeStyle
{
    Fill = Colors.LightGray,
    StrokeColor = Colors.Black,
    StrokeWidth = 2
};
processNode.Style = nodeStyle;

ShapeStyle portStyle = new ShapeStyle
{
    Fill = Colors.Red,
    StrokeWidth = 1
};

// Top port (incoming from above)
processNode.Ports.Add(new PointPort
{
    Id = "InPort",
    Offset = new DiagramPoint(0.5, 0),
    Visibility = PortVisibility.Visible,
    Style = portStyle
});

// Bottom port (outgoing to below)
processNode.Ports.Add(new PointPort
{
    Id = "OutPort",
    Offset = new DiagramPoint(0.5, 1),
    Visibility = PortVisibility.Visible,
    Style = portStyle
});

// Left port (alternative input)
processNode.Ports.Add(new PointPort
{
    Id = "LeftPort",
    Offset = new DiagramPoint(0, 0.5),
    Visibility = PortVisibility.Collapse,  // Show only on selection
    Style = portStyle
});

// Right port (alternative output)
processNode.Ports.Add(new PointPort
{
    Id = "RightPort",
    Offset = new DiagramPoint(1, 0.5),
    Visibility = PortVisibility.Collapse,  // Show only on selection
    Style = portStyle
});

diagram.Nodes.Add(processNode);

// Now create connectors using these ports
Connector inConnector = new Connector
{
    Id = "inflow",
    SourceID = "previousNode",
    SourcePortID = "OutPort",
    TargetID = "process",
    TargetPortID = "InPort",
    Type = ConnectorSegmentType.Orthogonal,
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow
    }
};
diagram.Connectors.Add(inConnector);
```

---

## Best Practices

1. **Use standard port positions** – Top/bottom for vertical flows, left/right for horizontal.
2. **Show ports on selection** – Use `Collapse` to reduce visual clutter until needed.
3. **Consistent port count** – Nodes of same type should have same port configuration.
4. **Label ports in documentation** – Comment port purpose for maintainability.
5. **Match port count to need** – Don't add ports that won't be used.
6. **Use colors to distinguish** – Different colors for input/output ports.
7. **Validate port IDs** – Use meaningful IDs matching port position (e.g., "LeftPort", "TopPort").

