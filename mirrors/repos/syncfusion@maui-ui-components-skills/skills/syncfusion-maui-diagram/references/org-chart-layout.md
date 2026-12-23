# Organizational Chart Layout

Displays the structure of an organization. Set the layout `Type` to `OrganizationalChart`.

## Contents
- [With DataSource](#with-datasource)
- [With nodes and connectors](#with-nodes-and-connectors)
- [GetLayoutInfo](#getlayoutinfo)
- [Sub-tree orientation](#sub-tree-orientation)
- [Assistants](#assistants)

## With DataSource

```xml
<diagram:SfDiagram x:Name="Diagram">
    <diagram:SfDiagram.Layout>
        <diagram:DiagramLayout Type="OrganizationalChart" VerticalSpacing="50" />
    </diagram:SfDiagram.Layout>
</diagram:SfDiagram>
```

```csharp
using System.Collections.ObjectModel;
using Syncfusion.Maui.Diagram;

private sealed record Employee(string Id, string? Team, string Role);

Diagram.DataSourceSettings = new DataSourceSettings
{
    DataSource = new[]
    {
        new Employee("parent", null, "Project Management"),
        new Employee("1", "parent", "R&D Team"),
        new Employee("3", "1", "Philosophy"),
        new Employee("4", "1", "Organization"),
        new Employee("156", "parent", "HR Team"),
        new Employee("13", "156", "Recruitment"),
        new Employee("17", "parent", "Production & Sales Team"),
        new Employee("18", "17", "Design")
    },
    Id = "Id",
    ParentId = "Team"
};

Diagram.NodeDefaults = new NodeDefaults
{
    Width = 100, Height = 40,
    Shape = NodeBasicShapes.Rectangle,
    Stroke = Colors.Black, StrokeThickness = 2,
    Fill = Colors.DarkCyan,
    ExpandIcon = new ExpandIcon { Shape = IconShapeModel.None },
    CollapseIcon = new ExpandIcon { Shape = IconShapeModel.None },
    Annotations = new ObservableCollection<AnnotationMapping>
    {
        new() { TextPath = nameof(Employee.Role), TextColor = Colors.White, FontAttributes = FontAttributes.Bold }
    }
};

Diagram.ConnectorDefaults = new ConnectorDefaults
{
    Type = ConnectorSegmentType.Orthogonal,
    Stroke = Colors.SkyBlue,
    StrokeThickness = 2,
    ShowTargetArrow = true
};
```

## With nodes and connectors

The layout works without a DataSource: add `Node` and `Connector` objects (same XAML layout) and the chart is arranged automatically.

```csharp
foreach (var label in new[] { "Project Management", "R&D Team", "HR Team", "Recruitment" })
{
    var node = new Node
    {
        Id = label, Width = 100, Height = 50,
        Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
        Style = new ShapeStyle { Fill = Colors.DarkCyan, StrokeColor = Colors.Black }
    };
    node.Annotations.Add(new ShapeAnnotation
    {
        Content = label,
        Style = new TextStyle { Color = Colors.White, Bold = true }
    });
    Diagram.Nodes.Add(node);
}

AddConnection("Project Management", "R&D Team");
AddConnection("Project Management", "HR Team");
AddConnection("HR Team", "Recruitment");

private void AddConnection(string source, string target) => Diagram.Connectors.Add(new Connector
{
    Id = $"{source}-{target}",
    SourceID = source,
    TargetID = target,
    Style = new ShapeStyle { StrokeColor = Colors.SkyBlue, StrokeWidth = 2 },
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Style = new ShapeStyle { Fill = Colors.SkyBlue, StrokeColor = Colors.SkyBlue }
    }
});
```

## GetLayoutInfo

The layout parses from the root through all children. Assign `Diagram.Layout.GetLayoutInfo` (called for every sub-tree) to control how a node's children are arranged. It receives the parent `node` and returns a `TreeInfo`.

`TreeInfo` properties used in the documentation:

| Property | Description |
|----------|-------------|
| `Orientation` | `SubTreeOrientation.Horizontal` or `Vertical` (default Vertical) |
| `Type` | `SubTreeAlignments` value. Default: Center for horizontal, Alternate for vertical |
| `Role` | `OrganizationalRole.Normal` or `Assistant` |

The conceptual option list also includes `offset` (horizontal space between parent and child, default 20, vertical orientation only), `enableRouting` (default true), `rows` (balanced horizontal type only), and read-only `hasSubTree` and `level`. Confirm their exact C# member names in IntelliSense before using them, since the source examples only use `Orientation`, `Type` and `Role`.

| Orientation | Type | Result |
|-------------|------|--------|
| Horizontal | Left | Children laid out horizontally on the left of the parent |
| Horizontal | Right | Children laid out horizontally on the right of the parent |
| Horizontal | Center | Standard tree layout |
| Horizontal | Balanced | Leaf-level children in multiple rows |
| Vertical | Left | Children stacked vertically on the left |
| Vertical | Right | Children stacked vertically on the right |
| Vertical | Alternate | Children stacked on both sides |

## Sub-tree orientation

Horizontal, centered:

```csharp
Diagram.Layout.GetLayoutInfo = (node, info) => new TreeInfo
{
    Orientation = SubTreeOrientation.Horizontal,
    Type = SubTreeAlignments.Center
};
```

Vertical, left-aligned leaves:

```csharp
Diagram.Layout.GetLayoutInfo = (node, info) => new TreeInfo
{
    Orientation = SubTreeOrientation.Vertical,
    Type = SubTreeAlignments.Left
};
```

Set `DataSourceSettings`, `NodeDefaults` and `ConnectorDefaults` as in the DataSource example above.

## Assistants

Assistants have a different relationship with the parent and sit in a dedicated part of the tree. Mark them through `TreeInfo.Role`:

```csharp
private sealed record Employee(int Id, int? Team, string Role,
    OrganizationalRole RoleInChart = OrganizationalRole.Normal);

var employees = new[]
{
    new Employee(1, null, "General Manager"),
    new Employee(2, 1, "Assistant Manager", OrganizationalRole.Assistant),
    new Employee(3, 1, "Human Resource Manager"),
    new Employee(4, 1, "Design Manager")
};

Diagram.DataSourceSettings = new DataSourceSettings
{
    DataSource = employees,
    Id = "Id",
    ParentId = "Team"
};

Diagram.Layout.GetLayoutInfo = (node, info) => new TreeInfo
{
    Orientation = SubTreeOrientation.Horizontal,
    Type = SubTreeAlignments.Center,
    Role = node.Data is Employee employee ? employee.RoleInChart : OrganizationalRole.Normal
};
```

**Gotcha:** an assistant node cannot have child nodes.
