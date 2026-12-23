# Data Binding (DataSource)

The diagram can populate nodes and connectors from an external collection. Layouts (hierarchical, organizational chart, mind map) use this to build the tree from parent-child fields.

## Key Properties

Set `diagram.DataSourceSettings` to a `DataSourceSettings` instance:

| Property | Purpose |
|----------|---------|
| `DataSource` | Collection of objects (array or `ObservableCollection<T>`) used to create nodes |
| `Id` | Name of the unique field of each item |
| `ParentId` | Name of the field that links an item to its parent's `Id` |
| `Root` | Id of the root node (used in the mind map example) |
| `LayoutInfoMapping` | Maps data fields to layout info, for example `Branch` for mind maps |

Each item becomes a node and each parent-child link becomes a connector. The root item has a `null` parent.

## Node and Connector Defaults

Data-bound nodes have no explicit `Node` objects, so style them with `NodeDefaults` and `ConnectorDefaults`:

```csharp
diagram.NodeDefaults = new NodeDefaults
{
    Width = 120,
    Height = 40,
    Shape = NodeBasicShapes.Rectangle,
    Fill = Colors.CornflowerBlue,
    Stroke = Colors.Black,
    StrokeThickness = 2,
    ExpandIcon = new ExpandIcon { Shape = IconShapeModel.None },
    CollapseIcon = new ExpandIcon { Shape = IconShapeModel.None },
    Annotations = new ObservableCollection<AnnotationMapping>
    {
        new() { TextPath = nameof(Employee.Name), TextColor = Colors.White, FontAttributes = FontAttributes.Bold }
    }
};

diagram.ConnectorDefaults = new ConnectorDefaults
{
    Type = ConnectorSegmentType.Orthogonal,
    Stroke = Colors.CornflowerBlue,
    StrokeThickness = 2,
    ShowTargetArrow = true
};
```

- `AnnotationMapping.TextPath` names the data field shown as the node label.
- `ExpandIcon`/`CollapseIcon` with `IconShapeModel.None` hide the expand/collapse icons. Creating `new ExpandIcon()` without a shape (as in the mind map example) keeps the default icon.

## Minimal Example

```csharp
private sealed record Employee(string Name, string? ReportingPerson);

diagram.DataSourceSettings = new DataSourceSettings
{
    DataSource = new[]
    {
        new Employee("Steve-Ceo", null),
        new Employee("Kevin-Manager", "Steve-Ceo"),
        new Employee("Peter-Manager", "Steve-Ceo")
    },
    Id = "Name",
    ParentId = "ReportingPerson"
};
```

Pair the data source with `diagram.Layout` (see the layout references) so the nodes are arranged as a tree.

## Gotchas

- `Id` and `ParentId` are field names; `nameof(Type.Property)` avoids typos.
- Every non-root `ParentId` must match an existing `Id`.
- Without a `Layout`, data-bound nodes are not arranged into a tree.
