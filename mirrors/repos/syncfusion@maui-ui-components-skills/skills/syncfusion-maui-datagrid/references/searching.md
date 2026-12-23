# Searching

## Enable Search

```csharp
dataGrid.SearchController.Search(searchText);
```

## Search Functionality

### Basic Search

```csharp
string searchText = "John";
dataGrid.SearchController.Search(searchText);
```

### Clear Search

```csharp
dataGrid.SearchController.ClearSearch();
```

### Search Options

```csharp
// Case-sensitive search
dataGrid.SearchController.AllowCaseSensitive = true;

// Pattern matching: StartsWith, Contains, EndsWith
dataGrid.SearchController.SearchType = DataGridSearchType.StartsWith;
```

### Search Highlighting

Matched text is automatically highlighted in cells.

### Customize Highlight Color

The text and background colors for searched and highlighted search results can be customized using SearchTextColor, SearchTextBackground, SearchHighlightTextColor, and SearchHighlightTextBackground in SfDataGrid.DefaultStyle.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding OrderInfoCollection}">
        <syncfusion:SfDataGrid.DefaultStyle>
            <syncfusion:DataGridStyle SearchTextColor="Black" 
                                    SearchTextBackground="LightBlue" 
                                    SearchHighlightTextColor="Black" 
                                    SearchHighlightTextBackground="LightGreen" />
        </syncfusion:SfDataGrid.DefaultStyle>
    </syncfusion:SfDataGrid>
```

### Change Background Color for Search Match Cells

Highlight entire cells containing search matches with a background color:

```xaml
<syncfusion:SfDataGrid AllowSearching="True"
                       ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle SearchCellBackground="#FFFACD" />
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.AllowSearching = true;
dataGrid.DefaultStyle.SearchCellBackground = Color.FromArgb("#FFFACD"); // Light yellow
```

**Features:**
- Cell background changes when search text is found
- Helps visually identify matching rows
- Customizable match cell background color

## Built-in Search UI

Enable the built-in search toolbar UI for user-friendly searching:

```xaml
<syncfusion:SfDataGrid AllowSearching="True"
                       ItemsSource="{Binding Orders}" />
```

```csharp
dataGrid.AllowSearching = true;
```

**Features:**
- Search bar appears above the grid
- Navigation buttons for next/previous matches
- Settings icon for search options
- Clear button to reset search
- Case sensitivity toggle
- Pattern matching options

### Customize Built-in Search UI

```xaml
<ContentPage.Resources>
    <Style TargetType="datagrid:DataGridSearchToolbarView">
        <Setter Property="ShowMoreOptions" Value="True"/>
        <Setter Property="ShowNavigationButtons" Value="True"/>
        <Setter Property="ShowClearButton" Value="True"/>
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid AllowSearching="True"
                       ItemsSource="{Binding Orders}" />
```

## Search Navigation

```csharp
// Find next match
dataGrid.SearchController.FindNext(searchText);

// Find previous match
dataGrid.SearchController.FindPrevious(searchText);
```

## Search Pattern

```csharp
// Implement search with UI
Entry searchEntry = new Entry();
searchEntry.TextChanged += (s, e) =>
{
    dataGrid.SearchController.Search(e.NewTextValue);
};

Button nextButton = new Button { Text = "Next" };
nextButton.Clicked += (s, e) =>
{
    dataGrid.SearchController.FindNext(searchEntry.Text);
};

Button clearButton = new Button { Text = "Clear" };
clearButton.Clicked += (s, e) =>
{
    dataGrid.SearchController.ClearSearch();
    searchEntry.Text = string.Empty;
};
```


## Built-in Search UI Options

Set these on a `DataGridSearchToolbarView` implicit style (as in the style above):

- `ShowMoreOptions` - settings icon (filtering, pattern matching, case sensitivity); set `False` to hide.
- `ShowNavigationButtons` - next/previous icons; set `False` to hide.
- `ShowClearButton` - clear icon; set `False` to hide.

### Style the Search Toolbar and Search Bar

`DataGridStyle` properties:

- Toolbar: `SearchToolbarViewStroke`, `SearchToolbarViewStrokeThickness`, `SearchToolbarViewBackground`.
- Search bar: `SearchbarBackground`, `SearchbarTextColor`, `SearchbarTextFontSize`, `SearchbarTextFontFamily`, `SearchbarTextFontAttributes`.

```xaml
<syncfusion:SfDataGrid AllowSearching="True" ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle SearchToolbarViewBackground="Yellow"
                                  SearchToolbarViewStroke="Brown"
                                  SearchToolbarViewStrokeThickness="2"
                                  SearchbarTextColor="Blue"
                                  SearchbarBackground="Yellow"
                                  SearchbarTextFontAttributes="Bold"
                                  SearchbarTextFontSize="18"
                                  SearchbarTextFontFamily="Roboto"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.DefaultStyle = new DataGridStyle
{
    SearchToolbarViewBackground = Colors.Yellow,
    SearchToolbarViewStroke = Colors.Brown,
    SearchToolbarViewStrokeThickness = 2,
    SearchbarTextColor = Colors.Blue,
    SearchbarBackground = Colors.Yellow,
    SearchbarTextFontAttributes = FontAttributes.Bold,
    SearchbarTextFontSize = 18,
    SearchbarTextFontFamily = "Roboto"
};
```

## Programmatic Search Options

```csharp
// Show only matching rows
dataGrid.SearchController.AllowFiltering = true;
dataGrid.SearchController.Search(entry.Text);

// Pattern: StartsWith, Contains, EndsWith (DataGridSearchType)
dataGrid.SearchController.SearchType = DataGridSearchType.StartsWith;
```

## Custom Search Controller

`SfDataGrid` processes search in `DataGridSearchController`. Derive from it and assign it to `SfDataGrid.SearchController`.

```csharp
dataGrid.SearchController = new CustomDataGridSearchController(dataGrid);

public class CustomDataGridSearchController : DataGridSearchController
{
    public CustomDataGridSearchController(SfDataGrid dataGrid) : base(dataGrid) { }

    // Search only the Customer column
    protected override bool SearchCell(DataColumnBase column, object record, bool ApplySearchHighlightBrush)
    {
        if (column.DataGridColumn?.MappingName == "Customer")
            return base.SearchCell(column, record, ApplySearchHighlightBrush);
        return false;
    }
}
```

### Get Search Records

```csharp
var records = dataGrid.SearchController.GetSearchRecords();
```

## Gotchas

- The pattern enum is `DataGridSearchType` (the earlier `SearchType.StartsWith` example was corrected).

## Next Steps

- Read [sorting-filtering.md](sorting-filtering.md) for filtering
- Read [selection.md](selection.md) for selection features
