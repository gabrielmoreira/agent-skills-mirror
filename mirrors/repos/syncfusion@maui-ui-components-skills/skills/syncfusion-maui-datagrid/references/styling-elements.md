# Styling Every Grid Element

Complements [styling-customization.md](styling-customization.md) (cells, rows, headers, fonts, borders). This file lists the implicit style `TargetType` for each element, application-level `DataGridStyle`, and column styles.

## Table of Contents
- [Priority](#priority)
- [DefaultStyle from Application Resources](#defaultstyle-from-application-resources)
- [Implicit Style TargetTypes](#implicit-style-targettypes)
- [Column Styles](#column-styles)
- [Hover Highlighting](#hover-highlighting)
- [Gotchas](#gotchas)

## Priority

Column-level (explicit) styles override implicit `TargetType` styles, which override `SfDataGrid.DefaultStyle`. Colors may be hex (`#RRGGBB`), named colors or RGBA values.

`SfDataGrid.DefaultStyle` holds the properties for every element:

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle HeaderRowBackground="#0074E3"
                                  HeaderRowTextColor="White"
                                  RowBackground="#AFD5FB"
                                  RowTextColor="#212121"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

```csharp
dataGrid.DefaultStyle.HeaderRowBackground = Color.FromArgb("#0074E3");
dataGrid.DefaultStyle.HeaderRowTextColor = Colors.White;
dataGrid.DefaultStyle.RowBackground = Color.FromArgb("#AFD5FB");
dataGrid.DefaultStyle.RowTextColor = Color.FromArgb("#212121");
```

## DefaultStyle from Application Resources

Define a `DataGridStyle` in `Application.Resources` (or `ContentPage.Resources`) and assign it with `StaticResource`.

```xaml
<Application.Resources>
    <ResourceDictionary>
        <syncfusion:DataGridStyle x:Key="customStyle"
                                  RowBackground="LightBlue"
                                  HeaderRowBackground="Blue"
                                  RowTextColor="Black"
                                  HeaderRowTextColor="White"/>
    </ResourceDictionary>
</Application.Resources>

<syncfusion:SfDataGrid DefaultStyle="{StaticResource customStyle}"
                       ItemsSource="{Binding Orders}" />
```

## Implicit Style TargetTypes

A style without a key applies to every `SfDataGrid` in scope. Pattern:

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridTableSummaryCell">
        <Setter Property="Background" Value="#0074E3"/>
        <Setter Property="TextColor" Value="White"/>
        <Setter Property="FontAttributes" Value="Bold"/>
        <Setter Property="FontSize" Value="16"/>
        <Setter Property="FontFamily" Value="TimesNewRoman"/>
    </Style>
</ContentPage.Resources>
```

| Element | TargetType | Typical setters |
|---|---|---|
| Record cell (DataContext = the record) | `DataGridCell` | Background, TextColor, FontAttributes, FontSize, FontFamily |
| Record row | `DataGridRow` | Background |
| Header cell | `DataGridHeaderCell` | Background, TextColor, font |
| Header row | `DataGridHeaderRow` | Background |
| Table summary cell | `DataGridTableSummaryCell` | Background, TextColor, font |
| Table summary row | `DataGridTableSummaryRowView` | Background |
| Caption summary cell | `DataGridCaptionSummaryCell` | Background, TextColor, font |
| Caption summary row | `DataGridCaptionSummaryRowView` | Background |
| Group summary cell | `DataGridGroupSummaryCell` | Background, TextColor, font |
| Group summary row | `DataGridGroupSummaryRowView` | Background |
| Unbound row cell | `DataGridUnboundRowCell` | Background, TextColor, font |
| Unbound row | `DataGridUnboundRowView` | Background |
| Row header | `DataGridRowHeaderCell` | Background |
| Filter row | `DataGridFilterRowView` | Background (see [filter-row.md](filter-row.md)) |
| Filter row cell | `DataGridFilterRowCell` | via `DataGridColumn.FilterRowCellStyle` |

```xaml
<Style TargetType="syncfusion:DataGridRowHeaderCell">
    <Setter Property="Background" Value="LightSeaGreen"/>
</Style>
```

## Column Styles

Style a single column with `DataGridColumn.CellStyle` and `DataGridColumn.HeaderStyle`.

```xaml
<ContentPage.Resources>
    <Style TargetType="syncfusion:DataGridHeaderCell" x:Key="customHeaderStyle">
        <Setter Property="Background" Value="#0074E3"/>
        <Setter Property="TextColor" Value="White"/>
        <Setter Property="FontAttributes" Value="Bold"/>
    </Style>
    <Style TargetType="syncfusion:DataGridCell" x:Key="customCellStyle">
        <Setter Property="Background" Value="#AFD5FB"/>
        <Setter Property="TextColor" Value="#212121"/>
        <Setter Property="FontAttributes" Value="Italic"/>
    </Style>
</ContentPage.Resources>

<syncfusion:SfDataGrid ItemsSource="{Binding Orders}">
    <syncfusion:SfDataGrid.Columns>
        <syncfusion:DataGridTextColumn MappingName="OrderID"
                                       HeaderText="Order ID"
                                       CellStyle="{StaticResource customCellStyle}"
                                       HeaderStyle="{StaticResource customHeaderStyle}"/>
    </syncfusion:SfDataGrid.Columns>
</syncfusion:SfDataGrid>
```

## Hover Highlighting

| Property (grid) | Style property (`DefaultStyle`) | Default |
|---|---|---|
| `AllowRowHoverHighlighting` | `RowHoveredBackground` | `false` |
| `AllowColumnHoverHighlighting` | `ColumnHoveredBackground` | `false` |
| `AllowHeaderCellHoverHighlighting` | `HeaderCellHoveredBackground` | `false` |

Alternate rows: `DataGridStyle.AlternateRowBackground` with `SfDataGrid.AlternationRowCount`.

```xaml
<syncfusion:SfDataGrid ItemsSource="{Binding Orders}"
                       AllowRowHoverHighlighting="True"
                       AllowColumnHoverHighlighting="True"
                       AllowHeaderCellHoverHighlighting="True">
    <syncfusion:SfDataGrid.DefaultStyle>
        <syncfusion:DataGridStyle RowHoveredBackground="#AFD5FB"
                                  ColumnHoveredBackground="#E0C375"
                                  HeaderCellHoveredBackground="#B1BFAC"/>
    </syncfusion:SfDataGrid.DefaultStyle>
</syncfusion:SfDataGrid>
```

When header-cell hover and column hover are both enabled, `ColumnHoveredBackground` takes precedence. Hover effects need a mouse (desktop).

## Gotchas

- Source XAML for implicit styles omitted the `<Style TargetType="...">` line in the extracted markdown; always include it.
- Use the exact element type: summary rows use `...RowView` types, summary cells use `...Cell` types.
