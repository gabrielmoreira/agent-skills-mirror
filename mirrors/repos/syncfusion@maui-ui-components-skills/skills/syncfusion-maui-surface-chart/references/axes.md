# Surface Chart Axes

`SfSurfaceChart` has three `SurfaceAxis` properties:
- `XAxis`: X values across the chart's width
- `YAxis`: Y values along the chart's height
- `ZAxis`: Z values through the chart's depth

`Contour` and `WireframeContour` types show only `XAxis` and `ZAxis` because they use a top-down view.

## Visibility

Set `IsVisible="False"` on a `SurfaceAxis` to hide the axis, including its labels, ticks, and title.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ZAxis>
        <chart:SurfaceAxis IsVisible="False" />
    </chart:SfSurfaceChart.ZAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ZAxis = new SurfaceAxis { IsVisible = false };
```

## Range and Interval

`Minimum` and `Maximum` set the axis bounds, and `Interval` sets the spacing between major ticks. All three default to `null` (calculated automatically from data).

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis Minimum="-0.5" Maximum="2.5" Interval="0.5" />
    </chart:SfSurfaceChart.XAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.XAxis = new SurfaceAxis
{
    Minimum = -0.5,
    Maximum = 2.5,
    Interval = 0.5
};
```

### Range Padding

`RangePadding` (`SurfaceNumericalPadding`, default `Round`) controls extra space at the ends of the axis range. If only `Minimum` or `Maximum` is set, padding applies only to the other end.

| Value | Description |
|---|---|
| `Auto` | Rounds start and end to the nearest interval |
| `None` | Uses the exact data range |
| `Round` | Rounds both ends outward to the nearest interval |
| `Normal` | Like `Round`, but start does not go below zero for positive data |
| `Additional` | Rounds the range and adds one extra interval on each side |
| `RoundStart` | Rounds only the start down |
| `RoundEnd` | Rounds only the end up |
| `PrependInterval` | Adds one interval before the start |
| `AppendInterval` | Adds one interval after the end |

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.YAxis>
        <chart:SurfaceAxis RangePadding="Additional" />
    </chart:SfSurfaceChart.YAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.YAxis = new SurfaceAxis
{
    RangePadding = SurfaceNumericalPadding.Additional
};
```

## Axis Labels

Use `LabelStyle` (`SurfaceLabelStyle`) to style and format axis labels:
- `TextColor`, `FontSize`, `FontFamily`, `FontAttributes`, `Margin`
- `LabelFormat`: .NET numeric format string (by default, labels show at most one decimal digit and omit trailing zeros)

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.LabelStyle>
                <chart:SurfaceLabelStyle TextColor="Red"
                                         FontSize="14"
                                         FontAttributes="Italic"
                                         LabelFormat="0.00" />
            </chart:SurfaceAxis.LabelStyle>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.XAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.XAxis = new SurfaceAxis
{
    LabelStyle = new SurfaceLabelStyle
    {
        TextColor = Colors.Red,
        FontSize = 14,
        FontAttributes = FontAttributes.Italic,
        LabelFormat = "0.00"
    }
};
```

## Axis Line

Use `AxisLineStyle` (`SurfaceLineStyle`) to customize the axis line (`Stroke`, `StrokeWidth` default `2`, `StrokeDashArray`):

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.AxisLineStyle>
                <chart:SurfaceLineStyle Stroke="Red"
                                        StrokeWidth="3"
                                        StrokeDashArray="5,3" />
            </chart:SurfaceAxis.AxisLineStyle>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.XAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.XAxis = new SurfaceAxis
{
    AxisLineStyle = new SurfaceLineStyle
    {
        Stroke = Colors.Red,
        StrokeWidth = 3,
        StrokeDashArray = new DoubleCollection { 5, 3 }
    }
};
```

## Grid Lines

- `ShowMajorGridLines` (default `true`): Shows or hides major grid lines.
- `ShowMinorGridLines` (default `false`): Shows or hides minor grid lines. Minor grid lines appear only when `MinorTicksPerInterval` is greater than `0`.
- `MajorGridLineStyle` (`SurfaceLineStyle`, default `StrokeWidth` `1`): Styles major grid lines.
- `MinorGridLineStyle` (`SurfaceLineStyle`, default `StrokeWidth` `0.5`): Styles minor grid lines.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis ShowMajorGridLines="False"
                           ShowMinorGridLines="True"
                           MinorTicksPerInterval="1">
            <chart:SurfaceAxis.MajorGridLineStyle>
                <chart:SurfaceLineStyle Stroke="Red" StrokeWidth="2" StrokeDashArray="5,3" />
            </chart:SurfaceAxis.MajorGridLineStyle>
            <chart:SurfaceAxis.MinorGridLineStyle>
                <chart:SurfaceLineStyle Stroke="Blue" StrokeWidth="1" StrokeDashArray="3,2" />
            </chart:SurfaceAxis.MinorGridLineStyle>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.XAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.XAxis = new SurfaceAxis
{
    ShowMajorGridLines = false,
    ShowMinorGridLines = true,
    MinorTicksPerInterval = 1,
    MajorGridLineStyle = new SurfaceLineStyle
    {
        Stroke = Colors.Red,
        StrokeWidth = 2,
        StrokeDashArray = new DoubleCollection { 5, 3 }
    },
    MinorGridLineStyle = new SurfaceLineStyle
    {
        Stroke = Colors.Blue,
        StrokeWidth = 1,
        StrokeDashArray = new DoubleCollection { 3, 2 }
    }
};
```

## Tick Lines

- `MajorTickStyle` (`SurfaceTickStyle`, default `TickSize` `8`): `Stroke`, `StrokeWidth`, `TickSize`.
- `MinorTicksPerInterval` (default `0`): Number of minor ticks between each pair of major ticks.
- `MinorTickStyle` (`SurfaceTickStyle`, default `TickSize` `3`): `Stroke`, `StrokeWidth`, `TickSize`.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.XAxis>
        <chart:SurfaceAxis MinorTicksPerInterval="3">
            <chart:SurfaceAxis.MajorTickStyle>
                <chart:SurfaceTickStyle Stroke="Red" StrokeWidth="2" TickSize="12" />
            </chart:SurfaceAxis.MajorTickStyle>
            <chart:SurfaceAxis.MinorTickStyle>
                <chart:SurfaceTickStyle Stroke="Blue" StrokeWidth="1" TickSize="5" />
            </chart:SurfaceAxis.MinorTickStyle>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.XAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.XAxis = new SurfaceAxis
{
    MinorTicksPerInterval = 3,
    MajorTickStyle = new SurfaceTickStyle
    {
        Stroke = Colors.Red,
        StrokeWidth = 2,
        TickSize = 12
    },
    MinorTickStyle = new SurfaceTickStyle
    {
        Stroke = Colors.Blue,
        StrokeWidth = 1,
        TickSize = 5
    }
};
```

## Axis Title

Assign a `SurfaceAxisTitle` to `Title` (`Text`, `TextColor`, `FontSize`, `FontFamily`, `FontAttributes`, `Margin`). Axes do not display a title by default.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.YAxis>
        <chart:SurfaceAxis>
            <chart:SurfaceAxis.Title>
                <chart:SurfaceAxisTitle Text="Elevation (m)"
                                        TextColor="Red"
                                        FontSize="16"
                                        FontAttributes="Bold"
                                        Margin="5" />
            </chart:SurfaceAxis.Title>
        </chart:SurfaceAxis>
    </chart:SfSurfaceChart.YAxis>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.YAxis = new SurfaceAxis
{
    Title = new SurfaceAxisTitle
    {
        Text = "Elevation (m)",
        TextColor = Colors.Red,
        FontSize = 16,
        FontAttributes = FontAttributes.Bold,
        Margin = new Thickness(5)
    }
};
```
