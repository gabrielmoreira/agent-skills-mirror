---
name: syncfusion-maui-treegrid
description: Implement and customize Syncfusion .NET MAUI Tree Grid (SfTreeGrid) for displaying and manipulating hierarchical data in a tabular view. Use when working with MAUI tree grids, SfTreeGrid, hierarchical data binding, tree grid columns, sorting, filtering, cell and extended selection, hyperlink and image columns, auto-fit row heights, stacked headers, empty view, editing, search, load more, column resizing, column and row drag and drop, export to Excel or PDF, freeze panes, or expander customization.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Tree Grid

A skill for implementing and customizing the Syncfusion .NET MAUI Tree Grid (`SfTreeGrid`) control. The Tree Grid displays and manipulates hierarchical data in a tabular view, combining the clarity of a grid with the ability to present parent-child relationships in an organized structure. Built for excellent performance, it handles large datasets efficiently while maintaining smooth interaction.

## When to Use This Skill

Use this skill when you need to:
- Display hierarchical or self-relational data in a .NET MAUI app
- Bind nested collections or self-referencing data sources to a tree grid
- Configure tree grid columns (auto-generated or manually defined)
- Choose and configure column types (Text, Numeric, Date, CheckBox, Template, Hyperlink, Image)
- Apply column sizing modes (Fill, Auto, LastColumnFill, FitByCell, FitByHeader)
- Sort or filter hierarchical data
- Freeze columns for navigation across wide datasets
- Implement row or cell selection (Single, Multiple, SingleDeselect, Extended, None)
- Auto-fit row heights to content with QueryRowHeight
- Group columns under multilevel stacked headers
- Show an empty view when there is no data
- Edit cells (ComboBox and Picker columns included) and react to value changes
- Search and highlight text, or load more records on demand
- Resize columns, reorder columns, or drag and drop rows between parents
- Export the tree to Excel or PDF
- Customize the expander column (icon, width, placement, initial expansion state)
- Style cells, headers, and rows (DefaultStyle, implicit styling, grid lines)
- Expand/collapse nodes programmatically

## Component Overview

**SfTreeGrid** is a high-performance hierarchical data grid for .NET MAUI that provides:

**Core Features:**
- Two data binding modes — self-relational (ParentPropertyName/ChildPropertyName) and nested collection (ChildPropertyName)
- Rich column types — Text, Numeric, Date, CheckBox, Template, Hyperlink, Image
- Auto-generated or manually defined columns
- Data operations — sorting (single/multi-column, tri-state, custom) and filtering (programmatic, condition-based)
- Freeze panes — left and right column freezing
- Selection — row or cell unit; Single, Multiple, SingleDeselect, Extended, None
- Row height — fixed, per-row, or content-based auto-fit
- Stacked headers — multilevel grouped headers
- Empty view — string, view, template, or selector
- Editing — cell editing, edit gestures, ComboBox and Picker columns
- Search — built-in search UI, SearchController, highlighting
- Load more — manual, auto, or on-scroll loading
- Column resizing, column drag and drop, and row drag and drop
- Export — Excel (.xlsx) and PDF with hierarchy, styles and events
- Expander customization — icon templates, column placement, width, model-driven expansion state
- Styling — column-level, implicit (TargetType), DefaultStyle, grid line control

**NuGet Package:** `Syncfusion.Maui.TreeGrid`

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Prerequisites and project setup (.NET 9 SDK, Visual Studio 2022 v17.12+)
- Installing the Syncfusion.Maui.TreeGrid NuGet package
- Registering the Syncfusion core handler in MauiProgram.cs
- Defining data models and ViewModels
- Basic TreeGrid implementation (XAML and C#)
- Importing the TreeGrid namespace

### Data Binding
📄 **Read:** [references/data-binding.md](references/data-binding.md)
- Binding self-relational data (ParentPropertyName, ChildPropertyName, SelfRelationRootValue)
- Binding nested collections (ChildPropertyName)
- Binding IEnumerable sources
- AutoExpandMode (None, RootNodesExpanded, AllNodesExpanded)
- Programmatic node expansion (ExpandAllNodes, ExpandNode, by level/index/business object)
- Programmatic node collapse (CollapseAllNodes, CollapseNode)
- NodeExpanding and NodeCollapsing events
- IsExpanded property on TreeNode
- NodeExpanded / NodeCollapsed event args, ExpandStateMappingName, ItemsSourceChanged
- Dynamic (ExpandoObject) data, [Member] mapping names, TreeGridDynamicPropertiesProvider

### Columns
📄 **Read:** [references/columns.md](references/columns.md)
- Automatic column generation (AutoGenerateColumnsMode)
- Auto-generation modes (None, Reset, ResetAll, RetainOld, SmartReset)
- Customizing auto-generated columns (AutoGeneratingColumn event)
- Manually generating columns
- Column manipulation (add, access, clear, remove)
- Column-to-data-type mapping

### Column Types
📄 **Read:** [references/column-types.md](references/column-types.md)
- TreeGridColumn base properties (MappingName, HeaderText, Width, Format)
- TreeGridTextColumn, TreeGridNumericColumn, TreeGridDateColumn, TreeGridCheckBoxColumn, TreeGridTemplateColumn
- TreeGridHyperlinkColumn (CurrentCellRequestNavigating, HyperlinkTextColor)
- TreeGridImageColumn (ImageSource, Aspect)
- TreeGridComboBoxColumn (ItemsSource, DisplayMemberPath/ValueMemberPath, ItemsSourceSelector, editable mode, suggestions)
- TreeGridPickerColumn (popup/dialog, per-row items)
- Template column with DataTemplateSelector; formatting via converter and CultureInfo
- DisplayBinding and value converters
- Text alignment (HeaderTextAlignment, CellTextAlignment)
- Padding (HeaderPadding, CellPadding)
- Header customization (HeaderText, HeaderTemplate)
- Hiding columns (Visible)
- Formatting values (C2, N2, P2, date formats)

### Column Sizing
📄 **Read:** [references/column-sizing.md](references/column-sizing.md)
- ColumnWidthMode options (Fill, Auto, LastColumnFill, FitByCell, FitByHeader, None)
- DefaultColumnWidth
- Retrieving auto-calculated width (ActualWidth)
- Per-column ColumnWidthMode
- Minimum and maximum column widths (MinimumWidth, MaximumWidth)
- Refreshing ColumnSizer at runtime
- Custom TreeGridColumnSizer (OnComputeCellWidth, OnComputeHeaderCellWidth)

### Expander Customization
📄 **Read:** [references/expander-customization.md](references/expander-customization.md)
- Loading expander icon through DataTemplate (ExpanderIcon)
- Using DataTemplateSelector for expanded/collapsed icons
- Changing the expander column (ExpanderColumn)
- Customizing expander column width (ExpanderWidth)
- Controlling initial expansion through a model property (ExpandStateMappingName)

### Sorting & Filtering
📄 **Read:** [references/sorting-filtering.md](references/sorting-filtering.md)
- Programmatic sorting (SortColumnDescriptions, SortColumnDescription)
- Sorting modes (Single, Multiple, None)
- Tri-state sorting (AllowTriStateSorting)
- Showing sort numbers (ShowSortNumbers)
- Sorting gesture (tap vs double-tap, SortingGestureType)
- Sorting events (SortColumnsChanging, SortColumnsChanged)
- Disabling sorting per column (AllowSorting)
- Custom sorting (SortComparers, IComparer, ISortDirection)
- Filter levels (Root, All, Extended)
- Programmatic view filtering (View.Filter, View.RefreshFilter)
- Condition-based filtering (Equals, Contains, Does Not Equal)
- Clearing filters
- Sort icon color (SortIconColor), sort icon template, ascending/descending template selector

### Selection
📄 **Read:** [references/selection.md](references/selection.md)
- Selection unit (Row, Cell) and NavigationMode
- Selection modes (None, Single, Multiple, SingleDeselect, Extended)
- Cell selection (SelectCell, SelectCells, GetSelectedCells, GetSelectedCellInfo, CurrentCell)
- Extended selection (mouse, Shift/Ctrl keys, drag, limitations)
- Keyboard behavior and selection behavior properties
- Getting selected rows (SelectedIndex, SelectedRow, SelectedRows)
- Programmatic selection (index, row, multiple rows, SelectAll)
- Clearing selection (SelectionMode.None, ClearSelection)
- Selection events (SelectionChanging, SelectionChanged)
- Customizing selection appearance (SelectionBackground, SelectedRowTextColor)
- Binding selection properties to ViewModel

### Row Height
📄 **Read:** [references/row-height.md](references/row-height.md)
- RowHeight and HeaderRowHeight
- Auto-fit rows with QueryRowHeight and GetIntrinsicRowHeight
- Excluding or including hidden columns in the calculation
- Custom heights for specific rows, GetRowHeight

### Stacked Headers
📄 **Read:** [references/stacked-headers.md](references/stacked-headers.md)
- StackedHeaderRows, TreeGridStackedHeaderRow, TreeGridStackedColumn
- Multilevel headers, adding/removing child columns dynamically
- Header heights, DefaultStyle, implicit and conditional styling, templates

### Empty View
📄 **Read:** [references/empty-view.md](references/empty-view.md)
- EmptyView as string or view
- EmptyViewTemplate and DataTemplateSelector
- Custom binding for filter/search messages

### Editing
📄 **Read:** [references/editing.md](references/editing.md)
- AllowEditing (grid and column), EditTapAction, EditorSelectionBehavior, LostFocusBehavior
- Keyboard keys (F2, Enter, Escape, Tab) and IEditableObject support
- CurrentCellBeginEdit / CurrentCellEndEdit with Cancel
- BeginEdit, EndEdit, CancelEdit

### Events
📄 **Read:** [references/events.md](references/events.md)
- CellValueChanged and its arguments
- CurrentCellDropDownSelectionChanged (ComboBox and Picker columns)
- TreeGridLoaded

### Search
📄 **Read:** [references/search.md](references/search.md)
- AllowSearching, TreeGridSearchToolbarView options
- SearchController (Search, FindNext, FindPrevious, ClearSearch, GetSearchRecords)
- AllowFiltering, AllowCaseSensitive, SearchType, SearchScope, highlighting
- Custom TreeGridSearchController (search a single column)

### Load More
📄 **Read:** [references/load-more.md](references/load-more.md)
- AllowLoadMore, LoadMoreCommand, LoadMoreCommandParameter, IsBusy
- LoadMoreOption (Manual, Auto, AutoOnScroll), LoadMorePosition, LoadMoreText
- Load more view styling and custom TreeGridLoadMoreView

### Column Resizing
📄 **Read:** [references/column-resizing.md](references/column-resizing.md)
- AllowResizingColumns, ColumnResizeMode (OnMoved, OnTouchUp)
- Minimum/maximum width, ColumnResizing event (TreeGridProgressState), cancel or cap width
- ColumnResizingIndicatorColor

### Column Drag and Drop
📄 **Read:** [references/column-drag-and-drop.md](references/column-drag-and-drop.md)
- AllowDraggingColumn, QueryColumnDragging, TreeGridDragAction
- Locking columns, frozen-column boundary, auto-scroll
- ColumnDragDropTemplate and drag view colors

### Row Drag and Drop
📄 **Read:** [references/row-drag-and-drop.md](references/row-drag-and-drop.md)
- AllowDraggingRow, TreeGridDropPosition (DropAbove, DropAsChild, DropBelow)
- QueryRowDragging arguments (DraggingNodes, TargetNode, DropLevel, ...)
- RowDragDropTemplate, RowDragDropController (CanAutoExpand, AutoExpandDelay)
- Multi-row drag and hierarchy restrictions

### Export to Excel
📄 **Read:** [references/export-to-excel.md](references/export-to-excel.md)
- TreeGridExcelExportingController.ExportToExcel overloads
- TreeGridExcelExportingOption (ExportMode, ExcludedColumns, start index, ExcelVersion)
- Hierarchy outline, header/record styles, column width and row height
- RowExporting and CellExporting events, file-saving setup

### Export to PDF
📄 **Read:** [references/export-to-pdf.md](references/export-to-pdf.md)
- TreeGridPdfExportingController.ExportToPdf and ExportToPdfGrid
- TreeGridPdfExportingOption (ExcludedColumns, fit columns, repeat headers, indent, GridLineType)
- Styles, landscape orientation, header/footer, RowExporting and CellExporting events

### Freeze Panes
📄 **Read:** [references/freeze-panes.md](references/freeze-panes.md)
- Freezing left columns (FrozenColumnCount)
- Freezing right/footer columns (FooterFrozenColumnCount)
- Freeze pane line color (FreezePaneLineColor)
- Freeze pane line thickness (FreezePaneLineStrokeThickness)

### Styling
📄 **Read:** [references/styling.md](references/styling.md)
- Column cell styling (CellStyle)
- Column header styling (HeaderStyle)
- Implicit styling (TreeGridCell, TreeGridExpanderCell, TreeGridHeaderCell, TreeGridRow, TreeGridHeaderRow)
- DefaultStyle (HeaderRowBackground, RowBackground, RowTextColor)
- Applying styles from app/page resources
- Grid line visibility (Both, Horizontal, Vertical, None)
- Grid line color and stroke customization
- Grid line stroke thickness (GridLineStrokeThickness, HeaderGridLineStrokeThickness)
- Styling priority order

## Quick Start

A minimal TreeGrid bound to a nested collection:

```csharp
using Syncfusion.Maui.TreeGrid;
using System.Collections.ObjectModel;

public class EmployeeInfo
{
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public double Salary { get; set; }
    public ObservableCollection<EmployeeInfo> Children { get; set; } = new();
}

SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = new ObservableCollection<EmployeeInfo>
{
    new EmployeeInfo
    {
        FirstName = "James", LastName = "Smith", Salary = 2000000,
        Children = new ObservableCollection<EmployeeInfo>
        {
            new EmployeeInfo { FirstName = "Andrew", LastName = "Fuller", Salary = 1200000 }
        }
    }
};
treeGrid.ChildPropertyName = "Children";
this.Content = treeGrid;
```

**Namespace (XAML):**

```xaml
xmlns:syncfusion="clr-namespace:Syncfusion.Maui.TreeGrid;assembly=Syncfusion.Maui.TreeGrid"
```

**Don't forget** to register the Syncfusion core handler in `MauiProgram.cs`:

```csharp
builder.ConfigureSyncfusionCore();
```

Forgetting `ConfigureSyncfusionCore()` causes runtime errors when rendering the TreeGrid.

## Common Patterns

### Display hierarchical data with a specific column

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding EmployeeCollection}"
                       ChildPropertyName="Children"
                       AutoGenerateColumnsMode="None">
    <syncfusion:SfTreeGrid.Columns>
        <syncfusion:TreeGridTextColumn HeaderText="First Name" MappingName="FirstName" />
        <syncfusion:TreeGridTextColumn HeaderText="Last Name" MappingName="LastName" />
        <syncfusion:TreeGridNumericColumn HeaderText="Salary" MappingName="Salary" Format="C2" />
    </syncfusion:SfTreeGrid.Columns>
</syncfusion:SfTreeGrid>
```

### Bind self-relational data

```csharp
treeGrid.ItemsSource = employeeViewModel.Employees;
treeGrid.ParentPropertyName = "ID";
treeGrid.ChildPropertyName = "ReportsTo";
treeGrid.SelfRelationRootValue = -1;
treeGrid.AutoExpandMode = TreeGridExpandMode.RootNodesExpanded;
```

### Apply default styling

```csharp
treeGrid.DefaultStyle.HeaderRowBackground = Color.FromArgb("#0074E3");
treeGrid.DefaultStyle.HeaderRowTextColor = Colors.White;
treeGrid.DefaultStyle.RowBackground = Color.FromArgb("#AFD5FB");
treeGrid.DefaultStyle.RowTextColor = Color.FromArgb("#212121");
```

### Choosing the right reference

| User wants to... | Read |
|---|---|
| Set up the TreeGrid for the first time | `references/getting-started.md` |
| Bind self-relational or nested data | `references/data-binding.md` |
| Auto-generate or manually define columns | `references/columns.md` |
| Pick a column type (incl. hyperlink, image) or format cell values | `references/column-types.md` |
| Control column widths automatically | `references/column-sizing.md` |
| Customize the expand/collapse icon or column | `references/expander-customization.md` |
| Sort or filter hierarchical data | `references/sorting-filtering.md` |
| Select rows or cells, use extended selection, or respond to selection changes | `references/selection.md` |
| Auto-fit or customize row heights | `references/row-height.md` |
| Group columns under stacked headers | `references/stacked-headers.md` |
| Show a message or view when there is no data | `references/empty-view.md` |
| Keep columns visible during horizontal scroll | `references/freeze-panes.md` |
| Enable cell editing or use ComboBox/Picker columns | `references/editing.md`, `references/column-types.md` |
| React to cell value or drop-down changes, or grid load | `references/events.md` |
| Add search, highlight matches, or jump between results | `references/search.md` |
| Load more records on demand | `references/load-more.md` |
| Let users resize columns | `references/column-resizing.md` |
| Let users reorder columns by dragging headers | `references/column-drag-and-drop.md` |
| Let users move rows or re-parent nodes by dragging | `references/row-drag-and-drop.md` |
| Export to an Excel file | `references/export-to-excel.md` |
| Export to a PDF file | `references/export-to-pdf.md` |
| Style cells, headers, rows, or grid lines | `references/styling.md` |
