# Search in TreeGrid

## Table of Contents
- [Overview](#overview)
- [UI Searching](#ui-searching)
- [Search Toolbar Options](#search-toolbar-options)
- [Appearance of the Search UI](#appearance-of-the-search-ui)
- [Programmatic Searching](#programmatic-searching)
- [Filtering Search Results](#filtering-search-results)
- [Case-Sensitive Search](#case-sensitive-search)
- [Search Type (Pattern Matching)](#search-type-pattern-matching)
- [Search Scope](#search-scope)
- [Highlighting the Search Text](#highlighting-the-search-text)
- [Navigate Between Results](#navigate-between-results)
- [Clear the Search](#clear-the-search)
- [Customize Highlight Appearance](#customize-highlight-appearance)
- [Custom Search Controller](#custom-search-controller)
- [Search Only a Specific Column](#search-only-a-specific-column)
- [Obtain the Search Records](#obtain-the-search-records)
- [Gotchas](#gotchas)

## Overview

`SfTreeGrid` can search the data it displays, either with a built-in search UI or programmatically through `SearchController`. Matched text in cells is highlighted.

## UI Searching

Set `AllowSearching` to `true` (default `false`) to show the built-in search UI above the TreeGrid. Search runs as the user types, and matching cell text is highlighted.

```xaml
<ContentPage.BindingContext>
    <local:EmployeeViewModel x:Name="viewModel"/>
</ContentPage.BindingContext>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowSearching="True">
</syncfusion:SfTreeGrid>
```

```csharp
EmployeeViewModel viewModel = new EmployeeViewModel();
SfTreeGrid treeGrid = new SfTreeGrid();
treeGrid.ItemsSource = viewModel.Employees;
treeGrid.ChildPropertyName = "Children";
treeGrid.AllowSearching = true;
this.Content = treeGrid;
```

## Search Toolbar Options

Style `TreeGridSearchToolbarView` to show or hide parts of the built-in UI.

| Property | Default | Purpose |
|---|---|---|
| `TreeGridSearchToolbarView.ShowMoreOptions` | `true` | Settings icon with **Match Case**, search type (**Contains**, **Starts With**, **Ends With**) and **Filter Result**. |
| `TreeGridSearchToolbarView.ShowNavigationButtons` | `true` | Next/previous result icons. |
| `TreeGridSearchToolbarView.ShowClearButton` | `true` | Clear icon; enabled only when the search bar has text. |

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:TreeGridSearchToolbarView">
        <Setter Property="ShowMoreOptions" Value="False"/>
        <Setter Property="ShowNavigationButtons" Value="False"/>
        <Setter Property="ShowClearButton" Value="False"/>
    </Style>
</ContentPage.Resources>

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowSearching="True">
</syncfusion:SfTreeGrid>
```

## Appearance of the Search UI

Use `TreeGridStyle` through `DefaultStyle`.

Search toolbar:
- `SearchToolbarStroke`: border color.
- `SearchToolbarStrokeThickness`: border thickness (default `1`).
- `SearchToolbarBackground`: background color.

Search bar:
- `SearchBarBackground`: background color (applied on Windows and macOS).
- `SearchBarTextColor`: text color.
- `SearchBarTextFontSize`: font size (default `14`).
- `SearchBarTextFontFamily`: font family.
- `SearchBarTextFontAttributes`: font attributes.

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowSearching="True">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle SearchToolbarBackground="LightBlue"
                                  SearchToolbarStroke="Purple"
                                  SearchToolbarStrokeThickness="2"
                                  SearchBarTextColor="Blue"
                                  SearchBarBackground="Yellow"
                                  SearchBarTextFontAttributes="Bold"
                                  SearchBarTextFontSize="18"
                                  SearchBarTextFontFamily="Roboto"/>
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.SearchToolbarBackground = Colors.LightBlue;
treeGrid.DefaultStyle.SearchToolbarStroke = Colors.Purple;
treeGrid.DefaultStyle.SearchToolbarStrokeThickness = 2;

treeGrid.DefaultStyle.SearchBarTextColor = Colors.Blue;
treeGrid.DefaultStyle.SearchBarBackground = Colors.Yellow;
treeGrid.DefaultStyle.SearchBarTextFontAttributes = FontAttributes.Bold;
treeGrid.DefaultStyle.SearchBarTextFontSize = 18;
treeGrid.DefaultStyle.SearchBarTextFontFamily = "Roboto";
```

## Programmatic Searching

Call `SearchController.Search(string)` to search and highlight matches. Passing an empty string clears the search.

```xaml
<Entry x:Name="entry" Placeholder="Search" />
<Button Text="Search" Clicked="OnSearchClicked" />

<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children" />
```

```csharp
private void OnSearchClicked(object sender, EventArgs e)
{
    this.treeGrid.SearchController.Search(entry.Text);
}
```

## Filtering Search Results

Set `SearchController.AllowFiltering` to `true` (default `false`) to display only the records that match the search text.

```csharp
this.treeGrid.SearchController.AllowFiltering = true;
this.treeGrid.SearchController.Search(entry.Text);
```

## Case-Sensitive Search

Set `SearchController.AllowCaseSensitive` to `true` (default `false`).

```csharp
this.treeGrid.SearchController.AllowCaseSensitive = true;
```

## Search Type (Pattern Matching)

`SearchController.SearchType` uses the `TreeGridSearchType` enum: `StartsWith`, `Contains` (default), `EndsWith`.

```csharp
this.treeGrid.SearchController.SearchType = TreeGridSearchType.StartsWith;
```

## Search Scope

Because the data is hierarchical, restrict the search with `SearchController.SearchScope` (default `Both`). Changing it while search text is present re-applies the search.

| `TreeGridSearchScope` | Description |
|---|---|
| `Both` | Searches root nodes and child nodes. |
| `RootNodes` | Searches only root nodes. |
| `ChildNodes` | Searches only child nodes. |

```csharp
// Search only in the root nodes.
this.treeGrid.SearchController.SearchScope = TreeGridSearchScope.RootNodes;
this.treeGrid.SearchController.Search("Anna");
```

## Highlighting the Search Text

Matches are highlighted by default. Set `SearchController.CanHighlightSearchText` (default `true`) to `false` to clear and disable highlighting; set it back to `true` to re-apply highlighting for the current search text.

```csharp
this.treeGrid.SearchController.CanHighlightSearchText = false;
```

> **Note:** The built-in search UI enables highlighting when text is entered and disables it when the search is cleared with the clear icon.

## Navigate Between Results

`SearchController.FindNext(string)` and `SearchController.FindPrevious(string)` return `true` when a matching cell is found. They scroll the cell into view and highlight it with the current-result highlight colors.

```csharp
this.treeGrid.SearchController.FindNext(entry.Text);
this.treeGrid.SearchController.FindPrevious(entry.Text);
```

## Clear the Search

`SearchController.ClearSearch()` clears highlighting, resets `SearchText` and `CurrentRowColumnIndex`, and removes the search filter when `AllowFiltering` is enabled.

```csharp
this.treeGrid.SearchController.ClearSearch();
```

## Customize Highlight Appearance

Use these `TreeGridStyle` properties:
- `SearchTextColor`, `SearchTextBackground`: applied to all matched text.
- `SearchHighlightTextColor`, `SearchHighlightTextBackground`: applied to the current result (the cell reached with `FindNext` or `FindPrevious`).

```xaml
<syncfusion:SfTreeGrid x:Name="treeGrid"
                       ItemsSource="{Binding Employees}"
                       ChildPropertyName="Children"
                       AllowSearching="True">
    <syncfusion:SfTreeGrid.DefaultStyle>
        <syncfusion:TreeGridStyle SearchTextColor="Black"
                                  SearchTextBackground="LightBlue"
                                  SearchHighlightTextColor="Black"
                                  SearchHighlightTextBackground="LightGreen"/>
    </syncfusion:SfTreeGrid.DefaultStyle>
</syncfusion:SfTreeGrid>
```

```csharp
treeGrid.DefaultStyle.SearchTextColor = Colors.Black;
treeGrid.DefaultStyle.SearchTextBackground = Colors.LightBlue;
treeGrid.DefaultStyle.SearchHighlightTextColor = Colors.Black;
treeGrid.DefaultStyle.SearchHighlightTextBackground = Colors.LightGreen;
```

## Custom Search Controller

Search runs in `TreeGridSearchController`. To change default behavior, derive from it and assign the instance to `SfTreeGrid.SearchController`.

```csharp
this.treeGrid.SearchController = new CustomTreeGridSearchController(this.treeGrid);

public class CustomTreeGridSearchController : TreeGridSearchController
{
    public CustomTreeGridSearchController(SfTreeGrid treeGrid)
        : base(treeGrid)
    {
    }
}
```

## Search Only a Specific Column

Override `SearchCell` and check the column's `MappingName`. The following example searches (and highlights) only the `Name` column.

```csharp
public class CustomTreeGridSearchController : TreeGridSearchController
{
    public CustomTreeGridSearchController(SfTreeGrid treeGrid) : base(treeGrid)
    {
    }

    protected override bool SearchCell(TreeGridDataColumnBase column, object? record, bool applySearchHighlightBrush)
    {
        if (column.TreeGridColumn?.MappingName == "Name")
            return base.SearchCell(column, record, applySearchHighlightBrush);

        return false;
    }
}
```

## Obtain the Search Records

`SearchController.GetSearchRecords()` returns `List<TreeGridSearchCellInfo>` (empty when `SearchText` is empty).

| `TreeGridSearchCellInfo` property | Type | Description |
|---|---|---|
| `Record` | `object?` | Data object of the matched row. |
| `ColumnCollection` | `List<TreeGridColumn>` | Columns in the row that match the search text. |

```csharp
var records = this.treeGrid.SearchController.GetSearchRecords();
```

## Gotchas

- `AllowSearching` is `false` by default; the built-in search UI does not appear until it is `true`.
- `Search("")` clears the search.
- Changing `SearchScope` while search text exists re-runs the search.
- `SearchBarBackground` applies only on Windows and macOS.
- `GetSearchRecords()` returns an empty list when `SearchText` is empty.
