# Column Resizing in TreeGrid

## Table of Contents
- [Overview](#overview)
- [Enable Column Resizing](#enable-column-resizing)
- [Width Constraints](#width-constraints)
- [Resizing the Expander Column](#resizing-the-expander-column)
- [Resizing Modes](#resizing-modes)
- [Resizing Events](#resizing-events)
- [Cancel Resizing for a Column](#cancel-resizing-for-a-column)
- [Restrict Column Width During Resizing](#restrict-column-width-during-resizing)
- [Read the Final Width of a Resized Column](#read-the-final-width-of-a-resized-column)
- [Customize the Appearance](#customize-the-appearance)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` lets users resize columns by tapping and dragging the right border of a column header. Set `AllowResizingColumns` to enable it. The default is `false`. A resizing indicator is displayed while a column is being resized.

## Enable Column Resizing

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowResizingColumns="True"
                       GridLinesVisibility="Both"
                       HeaderGridLinesVisibility="Both">
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
EmployeeViewModel employeeViewModel = new EmployeeViewModel();
treeGrid.ItemsSource = employeeViewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowResizingColumns = true; // Enable column resizing
treeGrid.GridLinesVisibility = TreeGridLinesVisibility.Both;
treeGrid.HeaderGridLinesVisibility = TreeGridLinesVisibility.Both;
this.Content = treeGrid;
```

## Width Constraints

Resizing respects `TreeGridColumn.MinimumWidth` and `TreeGridColumn.MaximumWidth`. A column cannot be resized beyond these constraints. By default, columns have no minimum or maximum width limits. A column width cannot be resized below zero.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowResizingColumns="True"
                       ColumnResizeMode="OnMoved"
                       GridLinesVisibility="Both"
                       HeaderGridLinesVisibility="Both"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn HeaderText="First Name"
                                       MappingName="FirstName"
                                       MinimumWidth="80"/>
        <syncfusion:TreeGridTextColumn HeaderText="Last Name"
                                       MappingName="LastName"
                                       MaximumWidth="150"/>
        <syncfusion:TreeGridTextColumn HeaderText="Employee ID"
                                       MappingName="EmployeeID"/>
        <syncfusion:TreeGridTextColumn HeaderText="Salary"
                                       MappingName="Salary"/>
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

```csharp
SfTreeGrid treeGrid = new SfTreeGrid();
EmployeeViewModel employeeViewModel = new EmployeeViewModel();
treeGrid.ItemsSource = employeeViewModel.PersonDetails;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowResizingColumns = true;
treeGrid.ColumnResizeMode = TreeGridColumnResizeMode.OnMoved;
treeGrid.GridLinesVisibility = TreeGridLinesVisibility.Both;
treeGrid.HeaderGridLinesVisibility = TreeGridLinesVisibility.Both;
treeGrid.AutoGenerateColumnsMode = AutoGenerateColumnsMode.None;
treeGrid.Columns.Add(new TreeGridTextColumn { MappingName = "FirstName", HeaderText = "First Name", MinimumWidth = 80 });
treeGrid.Columns.Add(new TreeGridTextColumn { MappingName = "LastName", HeaderText = "Last Name", MaximumWidth = 150 });
treeGrid.Columns.Add(new TreeGridTextColumn { MappingName = "EmployeeID", HeaderText = "Employee ID" });
treeGrid.Columns.Add(new TreeGridTextColumn { MappingName = "Salary", HeaderText = "Salary" });
this.Content = treeGrid;
```

## Resizing the Expander Column

The expander column is resized like any other column. While resizing interactively, its width is restricted to the minimum width required for the expander icon and the node indentation area, so the expander icon is never hidden during dragging. Assigning `TreeGridColumn.Width` programmatically is not restricted by this minimum.

## Resizing Modes

Set `ColumnResizeMode` (type `TreeGridColumnResizeMode`) to choose the mode. The default is `OnTouchUp`.

| Value | Behavior | Use when |
|---|---|---|
| `OnMoved` | The indicator follows the touch point and the column width updates as it moves. | You want real-time visual feedback. |
| `OnTouchUp` | The indicator follows the touch point, but the width updates only when the touch is released. | You resize large datasets and want better performance. |

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowResizingColumns="True"
                       ColumnResizeMode="OnMoved" />
```

```csharp
treeGrid.AllowResizingColumns = true;
treeGrid.ColumnResizeMode = TreeGridColumnResizeMode.OnMoved;
```

## Resizing Events

Handle `SfTreeGrid.ColumnResizing` to react to or cancel resizing. The event is raised when resizing starts, continues to be raised while the column is resized, and is raised again when resizing completes.

`TreeGridColumnResizingEventArgs` derives from `System.ComponentModel.CancelEventArgs`:

| Property | Type | Access | Description |
|---|---|---|---|
| `Index` | `int` | Get | Index of the column being resized in the `SfTreeGrid.Columns` collection. |
| `NewValue` | `double` | Get | Width of the column being resized. |
| `ResizingState` | `TreeGridProgressState` | Get | Current state of the resizing operation. |
| `Cancel` | `bool` | Get/Set | Set to `true` to cancel the resizing operation. |

`TreeGridProgressState` values:

| Value | Description | Effect of setting `Cancel` to `true` |
|---|---|---|
| `Starting` | Resizing is about to start. | Resizing is canceled and the resizing indicator is not displayed. |
| `Progressing` | The column is being resized. | The width change for the current resize action is not applied; the column keeps its previous width. |
| `Completed` | Resizing has completed. | `Cancel` is ignored. |

## Cancel Resizing for a Column

Handle `ColumnResizing` and set `Cancel` to `true` in the `Starting` state.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowResizingColumns="True"
                       ColumnResizing="treeGrid_ColumnResizing" />
```

```csharp
treeGrid.AllowResizingColumns = true;
treeGrid.ColumnResizing += treeGrid_ColumnResizing;

private void treeGrid_ColumnResizing(object sender, TreeGridColumnResizingEventArgs e)
{
    // Cancel resizing of the column at index 2.
    if (e.ResizingState == TreeGridProgressState.Starting && e.Index == 2)
    {
        e.Cancel = true;
    }
}
```

## Restrict Column Width During Resizing

Use the `Progressing` state to restrict width with custom logic.

```csharp
private void treeGrid_ColumnResizing(object sender, TreeGridColumnResizingEventArgs e)
{
    // Do not allow the column at index 1 to grow wider than 250.
    if (e.ResizingState == TreeGridProgressState.Progressing
        && e.Index == 1
        && e.NewValue > 250)
    {
        e.Cancel = true;
    }
}
```

> **Note:** For fixed width limits, use the `MinimumWidth` and `MaximumWidth` properties of the column. They are applied automatically during resizing and need no event-handling code.

## Read the Final Width of a Resized Column

The `Completed` state gives the final width, for example to persist the column layout.

```csharp
private void treeGrid_ColumnResizing(object sender, TreeGridColumnResizingEventArgs e)
{
    if (e.ResizingState == TreeGridProgressState.Completed)
    {
        var column = treeGrid.Columns[e.Index];
        System.Diagnostics.Debug.WriteLine($"{column.MappingName} was resized to {e.NewValue}.");
    }
}
```

> **Note:** When `ColumnResizeMode` is `OnTouchUp`, the new width is applied to the column after the `Completed` state is raised. Use `e.NewValue` instead of `column.Width` in the `Completed` state to get the final width.

## Customize the Appearance

Set `TreeGridStyle.ColumnResizingIndicatorColor` through `SfTreeGrid.DefaultStyle`. The default value is `#6454A2`.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding PersonDetails}"
                       ChildPropertyName="Children"
                       AllowResizingColumns="True">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle ColumnResizingIndicatorColor="Blue"/>
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.ColumnResizingIndicatorColor = Colors.Blue;
```

## Gotchas

- `AllowResizingColumns` defaults to `false`; columns cannot be resized until you enable it.
- In `OnTouchUp` mode, read `e.NewValue` (not `column.Width`) in the `Completed` state.
- Setting `Cancel` in the `Completed` state has no effect.
- Programmatic `TreeGridColumn.Width` assignment on the expander column is not limited by the interactive minimum width.
