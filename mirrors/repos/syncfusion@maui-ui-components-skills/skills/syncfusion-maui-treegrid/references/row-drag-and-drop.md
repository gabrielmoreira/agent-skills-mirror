# Row Drag and Drop in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Dragging Scenarios](#dragging-scenarios)
- [Drop Position and Rules](#drop-position-and-rules)
- [Effect on the Underlying Data](#effect-on-the-underlying-data)
- [Row Drag-and-Drop Template](#row-drag-and-drop-template)
- [Auto-Expand the Target Row](#auto-expand-the-target-row)
- [Multiple Row Drag and Drop](#multiple-row-drag-and-drop)
- [Row Drag Animation](#row-drag-animation)
- [QueryRowDragging Event](#queryrowdragging-event)
- [Cancel Dragging or Dropping](#cancel-dragging-or-dropping)
- [Restrict Drops in the Hierarchy](#restrict-drops-in-the-hierarchy)
- [Reorder the Underlying Data](#reorder-the-underlying-data)
- [Drop a Row in the Last Position](#drop-a-row-in-the-last-position)
- [Disable Auto Scrolling](#disable-auto-scrolling)
- [Customize the Row Drag View](#customize-the-row-drag-view)
- [Gotchas](#gotchas)

## Overview

Set `SfTreeGrid.AllowDraggingRow` to `true` to let users drag and drop rows. On touch devices, long-press and drag; on desktop, click and drag. A row drag view is displayed during the drag. Handle `SfTreeGrid.QueryRowDragging` to control the operation.

Every TreeGrid row is a node in a hierarchy. A row can be dropped above a row, below a row, or as a child of a row, and the dragged row always moves with all its descendant rows.

```xaml
<ContentPage.BindingContext>
    <local:EmployeeInfoViewModel x:Name="viewModel"/>
</ContentPage.BindingContext>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True">
</syncfusion:SfTreeGrid>
```

```csharp
EmployeeInfoViewModel viewModel = new EmployeeInfoViewModel();
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowDraggingRow = true;
this.Content = treeGrid;
```

## Dragging Scenarios

- **Reordering with auto-scrolling**: Rows can be reordered to any position. Auto-scrolling is on by default near the top or bottom boundary.
- **Reorder sibling rows**: Drop a row above or below another row with the same parent.
- **Move a row to another parent**: Drop above or below a row at a different level to become its sibling, or drop as a child to become its last child.
- **Move a row to the root level**: Drop above or below a root-level row.
- **Move a subtree**: Descendants move with the dragged row; their relative order and expand state are preserved.
- **Multiple row drag**: Select multiple rows and drag them together.
- **Auto-expand**: A collapsed row hovered in its drop-as-child area for a set duration expands automatically.

## Drop Position and Rules

The drop position is resolved from the vertical position of the drag view over the target row:

| Area of the target row | `TreeGridDropPosition` | Result |
|---|---|---|
| Top 25% | `DropAbove` | Dragged rows are inserted before the target row, as its preceding sibling. |
| Middle 50% | `DropAsChild` | Dragged rows are inserted as the last child of the target row. |
| Bottom 25% | `DropBelow` | Dragged rows are inserted after the target row, as its following sibling. |

A drop indicator line is shown at the top edge, middle, or bottom edge of the target row.

Drop rules:

- A row cannot be dropped onto itself or one of its own descendants. The drop is ignored and the hierarchy is unchanged.
- When a row is dropped as a child of a collapsed row, the target is expanded and the rows are added as its last children, if `CanAutoExpand` is `true`.
- After the drop, selection follows the moved data, not row indices.

## Effect on the Underlying Data

- **Self-relational data**: Dropping a row updates the child property (the property specified in `ChildPropertyName`) of the dragged item to the parent value of its new parent. When dropped at the root level, the property is set to `SfTreeGrid.SelfRelationRootValue` when it is specified.
- **Hierarchical data with a child collection property**: The row moves in the TreeGrid hierarchy. The source states that whether the child collections of the data objects are modified by the drop is not confirmed. To keep your own data model in sync, use the `DragEnded` action of `QueryRowDragging` (see Reorder the Underlying Data).

## Row Drag-and-Drop Template

`SfTreeGrid.RowDragDropTemplate` loads custom content in the drag view. Define it in XAML or code, or assign a `DataTemplateSelector` to pick a template based on the dragged row data.

The default template shows the cell values of the dragged row. When multiple rows are dragged, a badge with the number of dragged rows is shown.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True">
    <syncfusion:SfTreeGrid.RowDragDropTemplate>
        <DataTemplate>
            <Label Text="Drag View"
                   TextColor="Black"
                   HorizontalTextAlignment="Center"
                   VerticalTextAlignment="Center" />
        </DataTemplate>
    </syncfusion:SfTreeGrid.RowDragDropTemplate>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowDraggingRow = true;
treeGrid.RowDragDropTemplate = new DataTemplate(() =>
{
    return new Label
    {
        Text = "Drag View",
        TextColor = Colors.Black,
        HorizontalTextAlignment = TextAlignment.Center,
        VerticalTextAlignment = TextAlignment.Center
    };
});
```

## Auto-Expand the Target Row

When the drag view stays in the drop-as-child area (middle 50%) of a collapsed row that has children, the row expands after a delay. This is controlled by `TreeGridRowDragDropController`, available through `SfTreeGrid.RowDragDropController`.

| Property | Type | Default | Description |
|---|---|---|---|
| `CanAutoExpand` | `bool` | `true` | Whether a collapsed drop target expands after the drag view stays in its drop-as-child area for `AutoExpandDelay`. Also decides whether a collapsed row is expanded when a row is dropped as its child. |
| `AutoExpandDelay` | `TimeSpan` | 3 seconds | Duration after which a collapsed drop target expands when `CanAutoExpand` is enabled. |

```csharp
treeGrid.AllowDraggingRow = true;

// Expand a collapsed target after 1 second of hovering in its child area.
treeGrid.RowDragDropController.AutoExpandDelay = TimeSpan.FromSeconds(1);

// Or turn off auto-expand.
treeGrid.RowDragDropController.CanAutoExpand = false;
```

## Multiple Row Drag and Drop

Set `AllowDraggingRow` to `true`, `SelectionMode` to `Multiple` or `Extended`, and `SelectionUnit` to `Row` (the default). Users select rows and drag them as usual; a badge on the drag view shows the number of selected rows.

Rules:

- Selected rows are dragged together only when the pressed row is one of the selected rows. Otherwise only the pressed row is dragged.
- A selected row that is a descendant of another selected row is not added separately, because it moves with its ancestor.
- In `QueryRowDragging`, `DraggingNodes` and `DraggingRecords` contain all dragged rows.

> **Note:** The badge view is not displayed when a custom view is defined with `RowDragDropTemplate`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True"
                       SelectionMode="Multiple"
                       SelectionUnit="Row">
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowDraggingRow = true;
treeGrid.SelectionMode = TreeGridSelectionMode.Multiple;
treeGrid.SelectionUnit = TreeGridSelectionUnit.Row;
```

## Row Drag Animation

Set `AllowDraggingRowAnimation` to `true` (default `false`) so the row itself follows the pointer and the other rows move to create a gap at the drop position, instead of using a separate drag view.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True"
                       AllowDraggingRowAnimation="True">
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.AllowDraggingRow = true;
treeGrid.AllowDraggingRowAnimation = true;
```

> **Note:** The row animation is not used when row heights are customized by handling `QueryRowHeight`. The default drag view is used in that case.

## QueryRowDragging Event

`QueryRowDragging` is an `EventHandler<TreeGridQueryRowDraggingEventArgs>`. It fires when a row begins to be dragged and continuously while it is dragged.

| Stage (`TreeGridDragAction`) | When it occurs | Effect of setting `Cancel` to `true` |
|---|---|---|
| `DragStarted` | A row drag begins, before the drag view is displayed. | The drag is canceled. No drag view is shown and the hierarchy is unchanged. |
| `Dragging` | Continuously while the drag view moves over rows. | The current target is marked invalid. The drop indicator is hidden and the row cannot be dropped there. |
| `DragEnded` | The drag view is released over a valid target, before the rows are moved. | The drop is canceled and the hierarchy is unchanged. |

> **Note:** `DragEnded` is not raised when the drop target is the dragged row itself or one of its descendants, because the drop is ignored.

`TreeGridQueryRowDraggingEventArgs` properties:

- `From`: index of the row where the drag started.
- `To`: index of the row where you are attempting to drop. This is a view index and changes when the visible tree changes through expand, collapse, sort, or filter.
- `Position`: current x and y coordinates of the drag view.
- `DraggingAction`: `TreeGridDragAction` (`DragStarted`, `Dragging`, `DragEnded`).
- `RowData`: data object of the dragged row (the first dragged record).
- `CurrentRowData`: data object of the row under the drag view (the target row).
- `CanAutoScroll`: get/set; whether auto-scrolling occurs at the top or bottom of the grid. Default `true`.
- `Cancel`: get/set; cancels the operation. The effect depends on `DraggingAction`.

TreeGrid-specific properties:

- `DraggingNodes`: `IList<TreeNode>` of dragged nodes; each node carries its descendant subtree.
- `DraggingRecords`: `IList<object>` of the underlying data records being dragged.
- `SourceNode`: the first dragged node.
- `SourceLevel`: level of the first dragged node, or `-1` when there is no dragged node.
- `TargetNode`: the tree node under the drag view.
- `DropPosition`: resolved `TreeGridDropPosition` relative to `TargetNode`: `DropAbove`, `DropBelow`, or `DropAsChild`.
- `DestinationParentNode`: the node that becomes the parent of the dragged nodes after the drop. `null` means the root level.
- `DropLevel`: the level at which the dragged nodes land after the drop.

`DestinationParentNode` and `DropLevel` are resolved by the TreeGrid, so you do not need to recompute the tree to validate a level change.

The args class also has a public constructor intended for unit testing: `TreeGridQueryRowDraggingEventArgs(int from, int to, IList<TreeNode> draggingNodes, IList<object> draggingRecords, TreeNode? targetNode, TreeGridDropPosition dropPosition, Point position, TreeGridDragAction dragAction, bool canAutoScroll, bool cancel, object? rowData, object? currentRowData)`.

## Cancel Dragging or Dropping

Wire up the handler:

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True"
                       QueryRowDragging="TreeGrid_QueryRowDragging">
</syncfusion:SfTreeGrid>
```

```csharp
this.treeGrid.QueryRowDragging += TreeGrid_QueryRowDragging;
```

Cancel dragging of a particular row:

```csharp
private void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    if (e.From == 1 && e.DraggingAction == TreeGridDragAction.DragStarted)
        e.Cancel = true;
}
```

Cancel dragging based on level or data (`SourceLevel` is `0` for root-level rows):

```csharp
private void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    if (e.DraggingAction != TreeGridDragAction.DragStarted)
        return;

    if (e.SourceLevel == 0)
    {
        e.Cancel = true;
    }

    if (e.RowData is EmployeeInfo employee && employee.IsAvailable)
    {
        e.Cancel = true;
    }
}
```

Cancel dropping over particular rows (hides the indicator; apply the same condition to `DragEnded` for consistency):

```csharp
private void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    // Rows from index 5 to 10 cannot be used as drop targets.
    if (e.To >= 5 && e.To <= 10 && e.DraggingAction != TreeGridDragAction.DragStarted)
        e.Cancel = true;
}
```

Cancel dropping of a particular row:

```csharp
if (e.From == 1 && e.DraggingAction == TreeGridDragAction.DragEnded)
    e.Cancel = true;
```

Cancel dropping at particular positions:

```csharp
if ((e.To == 5 || e.To == 7) && e.DraggingAction == TreeGridDragAction.DragEnded)
    e.Cancel = true;
```

Cancel dropping of a particular row at a position:

```csharp
if (e.From == 1 && e.To == 3 && e.DraggingAction == TreeGridDragAction.DragEnded)
    e.Cancel = true;
```

## Restrict Drops in the Hierarchy

Use the resolved `DropPosition`, `DropLevel`, and `DestinationParentNode` values, with the same condition for `Dragging` and `DragEnded`. All snippets below go inside the `QueryRowDragging` handler.

Disallow dropping as a child:

```csharp
if (e.DraggingAction != TreeGridDragAction.DragStarted
    && e.DropPosition == TreeGridDropPosition.DropAsChild)
{
    e.Cancel = true;
}
```

Restrict the drop level (levels start at `0` for root rows; this blocks anything deeper than the second level):

```csharp
if (e.DraggingAction != TreeGridDragAction.DragStarted && e.DropLevel > 1)
{
    e.Cancel = true;
}
```

Allow reordering only within the same parent:

```csharp
if (e.DraggingAction != TreeGridDragAction.DragStarted
    && e.DestinationParentNode != e.SourceNode?.ParentNode)
{
    e.Cancel = true;
}
```

Allow drop-as-child only on rows that can have children:

```csharp
if (e.DraggingAction != TreeGridDragAction.DragStarted
    && e.DropPosition == TreeGridDropPosition.DropAsChild
    && e.CurrentRowData is ProjectInfo target && !target.CanHaveChildren)
{
    e.Cancel = true;
}
```

## Reorder the Underlying Data

The TreeGrid moves the dragged nodes in its own hierarchy on drop. To persist the change in your own store (database, service), use the `DragEnded` action. The event is raised before the rows are moved, so the arguments describe the drop about to be applied.

```csharp
private void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    if (e.DraggingAction != TreeGridDragAction.DragEnded)
        return;

    var movedRecords = e.DraggingRecords.OfType<ProjectInfo>().ToList();
    var newParent = e.DestinationParentNode?.Item as ProjectInfo;

    // Save the change in your own store. Do not modify the bound collection here,
    // because the TreeGrid applies the move after the event.
    repository.MoveProjects(movedRecords, newParent, e.DropPosition);
}
```

> **Note:** To run code after the TreeGrid moves the rows, post it to the dispatcher, for example `Dispatcher.Dispatch(() => { ... })`.

## Drop a Row in the Last Position

A row is dropped as the last sibling when `DropPosition` is `DropBelow` and `TargetNode` is the last child of its parent. A drop as the last child of a row has `DropPosition` of `DropAsChild`.

```csharp
private async void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    if (e.DraggingAction != TreeGridDragAction.DragEnded || e.TargetNode == null)
        return;

    bool isLastChildDrop = e.DropPosition == TreeGridDropPosition.DropAsChild;

    if (e.DropPosition == TreeGridDropPosition.DropBelow && e.TargetNode.ParentNode != null)
    {
        var siblings = e.TargetNode.ParentNode.ChildNodes;
        isLastChildDrop = siblings[siblings.Count - 1] == e.TargetNode;
    }

    if (isLastChildDrop)
    {
        await DisplayAlert("Row drag and drop", "The row is dropped at the last position.", "OK");
    }
}
```

## Disable Auto Scrolling

Set `CanAutoScroll` to `false` in the handler.

```csharp
private void TreeGrid_QueryRowDragging(object? sender, TreeGridQueryRowDraggingEventArgs e)
{
    // Disable automatic scrolling during drag operations.
    e.CanAutoScroll = false;
}
```

## Customize the Row Drag View

Use these `TreeGridStyle` properties through `SfTreeGrid.DefaultStyle`:

| Property | Type | Default | Description |
|---|---|---|---|
| `RowDragViewBackgroundColor` | `Brush` | `#F7F2FB` | Background of the drag view. |
| `RowDragViewBorderColor` | `Color` | `#CAC4D0` | Border color of the drag view. |
| `RowDragViewTextColor` | `Color` | `#1C1B1F` | Text color of the drag view. |
| `RowDragViewBadgeBackgroundColor` | `Color` | `#6750A4` | Background of the badge showing the dragged row count. |
| `RowDragViewBadgeTextColor` | `Color` | `#FFFFFF` | Text color of the badge. |
| `RowDraggingIndicatorLineColor` | `Color` | `#6750A4` | Color of the drop indicator line. |

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowDraggingRow="True">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle RowDraggingIndicatorLineColor="Blue"
                                  RowDragViewBackgroundColor="LightCyan"
                                  RowDragViewBorderColor="DarkCyan"
                                  RowDragViewTextColor="Maroon"
                                  RowDragViewBadgeBackgroundColor="Red"
                                  RowDragViewBadgeTextColor="White" />
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
var style = new TreeGridStyle
{
    RowDraggingIndicatorLineColor = Colors.Blue,
    RowDragViewBackgroundColor = new SolidColorBrush(Colors.LightCyan),
    RowDragViewBorderColor = Colors.DarkCyan,
    RowDragViewTextColor = Colors.Maroon,
    RowDragViewBadgeBackgroundColor = Colors.Red,
    RowDragViewBadgeTextColor = Colors.White
};
treeGrid.DefaultStyle = style;
```

## Gotchas

- A row cannot be dropped onto itself or its descendants; `DragEnded` is not raised for such drops.
- `To` is a view index and shifts when the visible tree changes (expand, collapse, sort, filter).
- Use the same cancel condition in `Dragging` and `DragEnded` so the indicator and drop result agree.
- `DragEnded` fires before the move: do not modify the bound collection in the handler; use `Dispatcher.Dispatch` for post-move code.
- The multi-row badge is not shown with a custom `RowDragDropTemplate`.
- `AllowDraggingRowAnimation` is ignored (default drag view used) when `QueryRowHeight` customizes row heights.
- Multiple-row drag requires `SelectionMode` of `Multiple` or `Extended` with `SelectionUnit` `Row`, and the pressed row must be selected.
- For hierarchical (child collection) data, the source does not confirm that the data objects' child collections are modified; sync your own model in `DragEnded`.
