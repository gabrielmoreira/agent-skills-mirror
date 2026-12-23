# Data Binding

`SfSurfaceChart` arranges `ItemsSource` items into a grid. Each distinct X value becomes a column, and each distinct Z value becomes a row. The Y value sets the height at each intersection.

The chart needs at least two distinct X values and two distinct Z values to draw a surface.

## Supported Value Types

`XBindingPath`, `YBindingPath`, and `ZBindingPath` convert values to numbers from:
- `double`, `float`, `int`, `long`, `decimal`
- `DateTime` (converted to OLE Automation date)
- Other `IConvertible` types that convert to a number

A `null`, `string`, or non-convertible value is treated as empty. Items whose X or Z value is not a finite number are ignored.

## Complex Binding Paths

Binding paths read public instance properties only (not fields, static properties, or indexers).

- **Nested property:** Use dot notation, such as `Position.X` or `Position.Z`.
- **Indexed collection item:** Use bracket notation when a property is a collection.

```xaml
<chart:SfSurfaceChart ItemsSource="{Binding Data}"
                      XBindingPath="Position.X"
                      YBindingPath="Height"
                      ZBindingPath="Position.Z" />
```

Combined nested and indexed path example (`Reading.Values[2].Value`):

```xaml
<chart:SfSurfaceChart ItemsSource="{Binding Data}"
                      XBindingPath="Column"
                      YBindingPath="Reading.Values[2].Value"
                      ZBindingPath="Row" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.SetBinding(SfSurfaceChart.ItemsSourceProperty, "Data");
surfaceChart.XBindingPath = "Column";
surfaceChart.YBindingPath = "Reading.Values[2].Value";
surfaceChart.ZBindingPath = "Row";
```

## Updating Data

When `ItemsSource` is an `ObservableCollection`, adding, removing, or replacing items refreshes the chart.

## Empty Points

A missing, `null`, or `NaN` Y value (or a missing X-Z pair) is treated as an empty point. Set `EmptyPointMode` (`SurfaceEmptyPointMode`, default `None`):

| Value | Behavior |
|---|---|
| `None` | Leaves a hole; grid cells touching the point are not drawn |
| `Zero` | Draws the empty point at Y = `0` |
| `Average` | Fills the empty point with the average of its valid neighbors |

```xaml
<chart:SfSurfaceChart ItemsSource="{Binding DataValues}"
                      XBindingPath="X"
                      YBindingPath="Y"
                      ZBindingPath="Z"
                      EmptyPointMode="Average" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.SetBinding(SfSurfaceChart.ItemsSourceProperty, "DataValues");
surfaceChart.XBindingPath = "X";
surfaceChart.YBindingPath = "Y";
surfaceChart.ZBindingPath = "Z";
surfaceChart.EmptyPointMode = SurfaceEmptyPointMode.Average;
```
