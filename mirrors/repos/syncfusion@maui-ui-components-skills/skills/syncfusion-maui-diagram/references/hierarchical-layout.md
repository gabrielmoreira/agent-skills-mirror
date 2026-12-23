# Hierarchical Tree Layout

The hierarchical tree layout arranges nodes in a tree where nodes may have multiple parents. No layout root needs to be specified.

## Contents
- [Nodes and connectors](#nodes-and-connectors)
- [With DataSource](#with-datasource)

## Nodes and connectors

Set the layout `Type` to `HierarchicalTree`.

```xml
<diagram:SfDiagram x:Name="Diagram">
    <diagram:SfDiagram.Layout>
        <diagram:DiagramLayout Type="HierarchicalTree" VerticalSpacing="50" />
    </diagram:SfDiagram.Layout>
</diagram:SfDiagram>
```

```csharp
using Syncfusion.Maui.Diagram;

foreach (var label in new[]
{
    "Steve-Ceo", "Kevin-Manager", "Peter-Manager", "John-Manager",
    "Mary-CSE", "Jim-CSE", "Martin-CSE"
})
{
    var node = new Node
    {
        Id = label, Width = 100, Height = 40,
        Shape = new BasicShape { Shape = NodeBasicShapes.Rectangle },
        Style = new ShapeStyle { Fill = Color.FromArgb("#6BA5D7"), StrokeColor = Colors.CornflowerBlue }
    };
    node.Annotations.Add(new ShapeAnnotation
    {
        Content = label,
        Style = new TextStyle { Color = Colors.White }
    });
    Diagram.Nodes.Add(node);
}

AddConnection("Steve-Ceo", "Kevin-Manager");
AddConnection("Steve-Ceo", "Peter-Manager");
AddConnection("Peter-Manager", "John-Manager");
AddConnection("Peter-Manager", "Mary-CSE");
AddConnection("Kevin-Manager", "Jim-CSE");
AddConnection("Kevin-Manager", "Martin-CSE");

private void AddConnection(string source, string target) => Diagram.Connectors.Add(new Connector
{
    Id = $"{source}-{target}",
    SourceID = source,
    TargetID = target,
    Style = new ShapeStyle { StrokeColor = Colors.CornflowerBlue },
    TargetDecorator = new DecoratorSettings
    {
        Shape = DecoratorShape.Arrow,
        Style = new ShapeStyle { Fill = Colors.CornflowerBlue, StrokeColor = Colors.CornflowerBlue }
    }
});
```

## With DataSource

Use the same `Layout` XAML, then bind data with `Id` and `ParentId`.

```csharp
using System.Collections.ObjectModel;
using Syncfusion.Maui.Diagram;

private sealed record Employee(string Name, string? ReportingPerson);

Diagram.DataSourceSettings = new DataSourceSettings
{
    DataSource = new[]
    {
        new Employee("Steve-Ceo", null),
        new Employee("Kevin-Manager", "Steve-Ceo"),
        new Employee("Peter-Manager", "Steve-Ceo"),
        new Employee("John-Manager", "Peter-Manager"),
        new Employee("Mary-CSE", "Peter-Manager"),
        new Employee("Jim-CSE", "Kevin-Manager"),
        new Employee("Martin-CSE", "Kevin-Manager")
    },
    Id = "Name",
    ParentId = "ReportingPerson"
};

Diagram.NodeDefaults = new NodeDefaults
{
    Width = 120, Height = 40,
    Shape = NodeBasicShapes.Rectangle,
    Stroke = Colors.Black, StrokeThickness = 2,
    Fill = Colors.CornflowerBlue,
    ExpandIcon = new ExpandIcon { Shape = IconShapeModel.None },
    CollapseIcon = new ExpandIcon { Shape = IconShapeModel.None },
    Annotations = new ObservableCollection<AnnotationMapping>
    {
        new() { TextPath = nameof(Employee.Name), TextColor = Colors.White, FontAttributes = FontAttributes.Bold }
    }
};

Diagram.ConnectorDefaults = new ConnectorDefaults
{
    Type = ConnectorSegmentType.Orthogonal,
    Stroke = Colors.CornflowerBlue,
    StrokeThickness = 2,
    ShowTargetArrow = true
};
```

## Notes
- Use `VerticalSpacing` on `DiagramLayout` to control the gap between levels.
- Choose this layout when nodes can have multiple parents; use the organizational chart layout for strict single-parent hierarchies with assistants and sub-tree alignment.
