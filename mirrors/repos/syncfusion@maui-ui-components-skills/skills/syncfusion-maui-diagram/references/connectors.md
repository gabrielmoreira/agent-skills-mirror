# Connectors in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Creating Connectors](#creating-connectors)
- [Connector Properties](#connector-properties)
- [Connecting Nodes](#connecting-nodes)
- [Connector Types](#connector-types)
- [Port-Based Connections](#port-based-connections)
- [Endpoint Points](#endpoint-points)
- [Styling Connectors](#styling-connectors)
- [Connector Decorators](#connector-decorators)

---

## Overview

Connectors establish relationships between nodes by drawing lines that define flow and dependencies. They are essential for flowcharts, workflow diagrams, process flows, state machines, and organizational charts.

Connectors can connect:
- Node to node
- Node to specific ports
- Node to arbitrary points
- Points to points

---

## Creating Connectors

A connector is created using the `Connector` class and added to `SfDiagram.Connectors` collection:

```csharp
using Syncfusion.Maui.Diagram;

Connector connector = new Connector
{
    Id = "connector1",
    SourcePoint = new Point(100, 100),
    TargetPoint = new Point(400, 400)
};

diagram.Connectors.Add(connector);
```

**Key point:** Each connector must have a unique `Id` within the diagram.

---

## Connector Properties

| Property | Type | Description |
|----------|------|-------------|
| `Id` | string | Unique identifier for the connector |
| `SourceID` | string | ID of the source node |
| `TargetID` | string | ID of the target node |
| `SourcePortID` | string | ID of the source port (optional) |
| `TargetPortID` | string | ID of the target port (optional) |
| `SourcePoint` | Point | Starting point (when not attached to node) |
| `TargetPoint` | Point | Ending point (when not attached to node) |
| `Type` | ConnectorSegmentType | Routing type (Straight, Orthogonal) |
| `Style` | ShapeStyle | Visual styling (color, width, opacity) |
| `Annotations` | ICollection<PathAnnotation> | Text labels along connector |
| `SourceDecorator` | DecoratorSettings | Arrow/marker at source end |
| `TargetDecorator` | DecoratorSettings | Arrow/marker at target end |

---

## Connecting Nodes

To connect two nodes, use their IDs:

```csharp
// Assuming "node1" and "node2" exist in the diagram
Connector connector = new Connector
{
    Id = "connector1",
    SourceID = "node1",
    TargetID = "node2"
};

diagram.Connectors.Add(connector);
```

**The connector automatically routes from the source node's attachment point to the target node's attachment point.**

---

## Connector Types

The diagram supports two routing algorithms: **Straight** and **Orthogonal**.

### Straight Connector

A straight connector draws the shortest direct line between two points:

```csharp
Connector connector = new Connector
{
    Id = "straightConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Straight
};

diagram.Connectors.Add(connector);
```

**Use cases:**
- Simple network diagrams
- Entity-relationship diagrams
- Lightweight process flows
- Organic, natural-looking layouts

**Advantages:**
- Minimal visual clutter
- Direct relationship representation
- Clean appearance with few nodes

**Disadvantages:**
- Can overlap other nodes
- Hard to follow in dense diagrams

### Orthogonal Connector

An orthogonal connector uses right-angle segments (horizontal and vertical lines):

```csharp
Connector connector = new Connector
{
    Id = "orthogonalConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Orthogonal  // Default
};

diagram.Connectors.Add(connector);
```

**Use cases:**
- Flowcharts (most common)
- Business process diagrams
- Workflow designers
- Structured hierarchical layouts

**Advantages:**
- Predictable routing
- Professional appearance
- Better space utilization
- Easier to read in complex diagrams

**Disadvantages:**
- More visual complexity than straight
- Requires space for routing

---

## Port-Based Connections

For precise control over where connectors attach, use ports (see `ports.md` for port setup):

```csharp
// First, ensure source and target nodes have ports defined
// (See ports.md for detailed port setup)

// Connect via ports
Connector connector = new Connector
{
    Id = "portConnector",
    SourceID = "node1",
    SourcePortID = "RightPort",      // Port on source node
    TargetID = "node2",
    TargetPortID = "LeftPort",       // Port on target node
    Type = ConnectorSegmentType.Orthogonal
};

diagram.Connectors.Add(connector);
```

**Benefits of port-based connections:**
- Predictable, professional routing
- Prevents connector overlap
- Enables structured layouts
- Essential for workflow designers

**Example: Node with ports for multi-connector attachment**
```csharp
// Create node with four directional ports
Node processNode = new Node
{
    Id = "process",
    OffsetX = 300,
    OffsetY = 200,
    Width = 120,
    Height = 60
};

processNode.Ports.Add(new PointPort
{
    Id = "TopPort",
    Offset = new DiagramPoint(0.5, 0),
    Visibility = PortVisibility.Visible
});

processNode.Ports.Add(new PointPort
{
    Id = "BottomPort",
    Offset = new DiagramPoint(0.5, 1),
    Visibility = PortVisibility.Visible
});

processNode.Ports.Add(new PointPort
{
    Id = "LeftPort",
    Offset = new DiagramPoint(0, 0.5),
    Visibility = PortVisibility.Visible
});

processNode.Ports.Add(new PointPort
{
    Id = "RightPort",
    Offset = new DiagramPoint(1, 0.5),
    Visibility = PortVisibility.Visible
});

diagram.Nodes.Add(processNode);

// Now connect other nodes to specific ports
Connector inConnector = new Connector
{
    Id = "inConnector",
    SourceID = "previousNode",
    SourcePortID = "RightPort",
    TargetID = "process",
    TargetPortID = "LeftPort",
    Type = ConnectorSegmentType.Orthogonal
};
diagram.Connectors.Add(inConnector);
```

---

## Endpoint Points

When a connector is not attached to a node, use `SourcePoint` and `TargetPoint` to specify arbitrary line endpoints:

```csharp
Connector connector = new Connector
{
    Id = "pointConnector",
    SourcePoint = new Point(100, 200),
    TargetPoint = new Point(400, 500),
    Type = ConnectorSegmentType.Orthogonal
};

diagram.Connectors.Add(connector);
```

**Use cases:**
- Connecting free-floating annotations
- Creating temporary diagrams
- Connecting nodes that shouldn't be directly linked

---

## Styling Connectors

Customize connector appearance using the `Style` property:

```csharp
Connector connector = new Connector
{
    Id = "styledConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Orthogonal
};

connector.Style = new ShapeStyle
{
    StrokeColor = Colors.SteelBlue,    // Line color
    StrokeWidth = 2,                   // Line thickness
    Opacity = 0.9,                     // Transparency
    StrokeDashArray = "4,2"            // Dash pattern
};

diagram.Connectors.Add(connector);
```

**Style properties:**

| Property | Description | Example |
|----------|-------------|---------|
| `StrokeColor` | Line color | `Colors.Red` |
| `StrokeWidth` | Line thickness | `2` |
| `Opacity` | Transparency (0-1) | `0.8` |
| `StrokeDashArray` | Dash pattern | `"4,2"` or `"0,0"` (solid) |

**Example: Color-coded connector logic**
```csharp
// Success path - green solid
Connector successConnector = new Connector
{
    Id = "success",
    SourceID = "decision",
    TargetID = "successNode",
    Style = new ShapeStyle
    {
        StrokeColor = Colors.Green,
        StrokeWidth = 2,
        StrokeDashArray = "0,0"  // Solid line
    }
};

// Error path - red dashed
Connector errorConnector = new Connector
{
    Id = "error",
    SourceID = "decision",
    TargetID = "errorNode",
    Style = new ShapeStyle
    {
        StrokeColor = Colors.Red,
        StrokeWidth = 2,
        StrokeDashArray = "4,2"  // Dashed line
    }
};
```

---

## Connector Decorators

Decorators are shapes at connector endpoints (arrows, circles, diamonds) that indicate direction:

```csharp
Connector connector = new Connector
{
    Id = "decoratedConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Orthogonal,
    
    // Arrow at target end
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Width = 10,
        Height = 10,
        Style = new ShapeStyle { Fill = Colors.Black }
    }
};

diagram.Connectors.Add(connector);
```

**Decorator shapes:**

| Shape | Description | Use Case |
|-------|-------------|----------|
| `Arrow` | Directional arrow | Flow direction |
| `OpenArrow` | Open-ended arrow | Generic direction |
| `Circle` | Circle endpoint | One-to-many relationships |
| `Diamond` | Diamond endpoint | Specialized relationships |
| `Ellipse` | Oval endpoint | Weak relationships |

**Example: Bidirectional connectors**
```csharp
// Source and target decorators for bidirectional flow
Connector bidirectionalConnector = new Connector
{
    Id = "biConnector",
    SourceID = "node1",
    TargetID = "node2",
    Type = ConnectorSegmentType.Straight,
    
    SourceDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Width = 8,
        Height = 8
    },
    
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Width = 8,
        Height = 8
    }
};

diagram.Connectors.Add(bidirectionalConnector);
```

---

## Best Practices

1. **Use orthogonal by default** – Cleaner, more professional appearance.
2. **Add decorators for clarity** – Arrows indicate flow direction.
3. **Label important paths** – Use annotations (see `annotations.md`).
4. **Use ports for complex layouts** – Prevents overlap and routing issues.
5. **Consistent styling** – Same type of connection should have same style.
6. **Color-code by logic** – Different colors for success/error/warning paths.
7. **Minimize crossings** – Arrange nodes to reduce visual complexity.

