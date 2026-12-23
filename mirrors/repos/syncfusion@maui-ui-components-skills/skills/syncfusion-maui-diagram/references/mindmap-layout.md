# Mind Map Layout

A mind map organizes information around a central concept, spreading branches from the root. Set the layout `Type` to `DiagramLayoutType.MindMap`, bind data with `Root`, and run `DoLayoutAsync()` once the diagram is created.

## Contents
- [Orientation](#orientation)
- [Complete example](#complete-example)
- [Branch control](#branch-control)

## Orientation

`DiagramLayout.Orientation` (`LayoutOrientation`) sets the tree direction. Default is Horizontal.

| Value | Description |
|-------|-------------|
| `Horizontal` | Tree flows left to right |
| `Vertical` | Tree flows top to bottom |

## Complete example

```xml
<diagram:SfDiagram x:Name="diagram" />
```

```csharp
using System.Collections.ObjectModel;
using Syncfusion.Maui.Diagram;

namespace MindMap;

public partial class MainPage : ContentPage
{
    private sealed record MindMapNode(string Id, string? ParentId, string Label)
    {
        public BranchTypes? Branch { get; init; }
    }

    public MainPage()
    {
        InitializeComponent();
        CreateDiagram();
    }

    private void CreateDiagram()
    {
        diagram.Layout = new DiagramLayout
        {
            Type = DiagramLayoutType.MindMap,
            Orientation = LayoutOrientation.Horizontal,
        };
        diagram.NodeDefaults = CreateNodeDefaults();
        diagram.ConnectorDefaults = CreateConnectorDefaults();
        diagram.GetConnectorDefaults = (connector, source, target) =>
        {
            connector.TargetDecorator.Style = new ShapeStyle
            {
                Fill = Color.FromArgb("#6BA5D7"),
                StrokeColor = Color.FromArgb("#6BA5D7")
            };
        };
        diagram.DataSourceSettings = CreateDataSourceSettings(CreateItems());
        diagram.Created += diagram_Created;
    }

    private static ObservableCollection<MindMapNode> CreateItems() =>
    [
        new("1", null, "StackPanel"),
        new("2", "1", "Label"),
        new("3", "1", "ListBox"),
        new("4", "2", "StackPanel"),
        new("5", "2", "Border"),
        new("6", "4", "Border"),
        new("7", "4", "Button"),
        new("8", "5", "ContentPresenter"),
        new("9", "5", "Text Block"),
    ];

    private static NodeDefaults CreateNodeDefaults() => new()
    {
        Width = 140,
        Height = 60,
        Shape = NodeBasicShapes.Rectangle,
        Fill = Color.FromArgb("#6BA5D7"),
        Stroke = Colors.White,
        StrokeThickness = 1,
        CollapseIcon = new ExpandIcon(),
        ExpandIcon = new ExpandIcon(),
        Annotations =
        [
            new AnnotationMapping { TextPath = nameof(MindMapNode.Label), TextColor = Colors.White, FontSize = 14 },
        ],
    };

    private static ConnectorDefaults CreateConnectorDefaults() => new()
    {
        Type = ConnectorSegmentType.Orthogonal,
        ShowTargetArrow = true,
        Stroke = Color.FromArgb("#6BA5D7"),
        StrokeThickness = 2,
    };

    private static DataSourceSettings CreateDataSourceSettings(ObservableCollection<MindMapNode> items) => new()
    {
        DataSource = items,
        Id = nameof(MindMapNode.Id),
        ParentId = nameof(MindMapNode.ParentId),
        Root = "1",
        LayoutInfoMapping = new LayoutInfoMapping { Branch = nameof(MindMapNode.Branch) },
    };

    private async void diagram_Created(object? sender, EventArgs e)
    {
        if (sender is SfDiagram diagram)
        {
            await diagram.DoLayoutAsync();
        }
    }
}
```

## Branch control

Use `GetBranch` on the layout to decide which side each branch goes to. This puts every branch on the left:

```csharp
diagram.Layout = new DiagramLayout
{
    Type = DiagramLayoutType.MindMap,
    Orientation = LayoutOrientation.Horizontal,
    GetBranch = node => BranchTypes.Left
};
```

`LayoutInfoMapping.Branch` maps a data field (`BranchTypes?`, such as `MindMapNode.Branch`) to the branch of each item.

## Gotchas
- Set `Root` in `DataSourceSettings` to the Id of the central node.
- Call `await diagram.DoLayoutAsync()` in the `Created` event so the layout is applied after the diagram is ready.
