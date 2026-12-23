# Scale Breaks

A scale break skips a range of axis values and draws a band at the gap. Use it when a few values are much larger than the rest. Without a break, the axis must cover the full range and the small values become too short to read. The break splits the axis into segments, and each segment has its own labels and tick lines.

Scale breaks work only on a `NumericalAxis`, and only on the vertical (Y) axis.

## Table of Contents
- [Define a Scale Break](#define-a-scale-break)
- [Break Position](#break-position)
- [Multiple Scale Breaks](#multiple-scale-breaks)
- [Customization](#customization)
- [Troubleshooting](#troubleshooting)

## Define a Scale Break

Add a `ChartAxisScaleBreak` to the `ScaleBreaks` collection of the Y axis. Set `Start` and `End` to the values to skip.

```xaml
<chart:SfCartesianChart>
    <chart:SfCartesianChart.XAxes>
        <chart:CategoryAxis/>
    </chart:SfCartesianChart.XAxes>

    <chart:SfCartesianChart.YAxes>
        <chart:NumericalAxis>
            <chart:NumericalAxis.ScaleBreaks>
                <chart:ChartAxisScaleBreak Start="1000" End="2500"/>
            </chart:NumericalAxis.ScaleBreaks>
        </chart:NumericalAxis>
    </chart:SfCartesianChart.YAxes>

    <chart:ColumnSeries ItemsSource="{Binding MarketCapData}"
                        XBindingPath="Name"
                        YBindingPath="Value"/>
</chart:SfCartesianChart>
```

```csharp
SfCartesianChart chart = new SfCartesianChart();
chart.XAxes.Add(new CategoryAxis());

NumericalAxis yAxis = new NumericalAxis();
yAxis.ScaleBreaks.Add(new ChartAxisScaleBreak()
{
    Start = 1000,
    End = 2500
});
chart.YAxes.Add(yAxis);

chart.Series.Add(new ColumnSeries()
{
    ItemsSource = viewModel.MarketCapData,
    XBindingPath = "Name",
    YBindingPath = "Value"
});
```

The chart ignores a break when:
- `Start` or `End` is not set.
- `Start` is not less than `End`.
- The range is outside the visible axis range.

A break that overlaps the start or end of the visible range is trimmed to fit.

## Break Position

The `BreakPosition` property of the axis decides how much axis length each segment gets. Its type is the `ScaleBreakPosition` enum.

| Value | Space for each segment depends on |
|---|---|
| `DataCount` (default) | Number of data points in the segment |
| `Scale` | Size of the value range of the segment |
| `Percent` | `BreakPercent` of the break |

### DataCount

Half of the axis length is shared equally between segments. The other half is shared in proportion to the number of data points in each segment.

```xaml
<chart:NumericalAxis BreakPosition="DataCount">
    <chart:NumericalAxis.ScaleBreaks>
        <chart:ChartAxisScaleBreak Start="1000" End="2500"/>
    </chart:NumericalAxis.ScaleBreaks>
</chart:NumericalAxis>
```

```csharp
NumericalAxis yAxis = new NumericalAxis() { BreakPosition = ScaleBreakPosition.DataCount };
```

### Scale

Each segment gets space in proportion to its value range. For visible ranges 0 to 350 and 8000 to 10000, the sizes are 350 and 2000, so the segments get about 15% and 85%.

```xaml
<chart:NumericalAxis BreakPosition="Scale">
    <chart:NumericalAxis.ScaleBreaks>
        <chart:ChartAxisScaleBreak Start="300" End="2500"/>
    </chart:NumericalAxis.ScaleBreaks>
</chart:NumericalAxis>
```

### Percent

Set `BreakPercent` on each break (0 to 100, default `50`). The chart applies the percentages in axis order. The first segment takes its `BreakPercent` of the full axis length, and the next segment takes the length that remains.

```xaml
<chart:NumericalAxis BreakPosition="Percent">
    <chart:NumericalAxis.ScaleBreaks>
        <chart:ChartAxisScaleBreak Start="1000" End="2500" BreakPercent="40"/>
    </chart:NumericalAxis.ScaleBreaks>
</chart:NumericalAxis>
```

```csharp
NumericalAxis yAxis = new NumericalAxis() { BreakPosition = ScaleBreakPosition.Percent };
yAxis.ScaleBreaks.Add(new ChartAxisScaleBreak() { Start = 300, End = 700, BreakPercent = 60 });
yAxis.ScaleBreaks.Add(new ChartAxisScaleBreak() { Start = 1000, End = 2500, BreakPercent = 50 });
```

## Multiple Scale Breaks

Add more than one `ChartAxisScaleBreak` to skip several ranges.

```xaml
<chart:NumericalAxis>
    <chart:NumericalAxis.ScaleBreaks>
        <chart:ChartAxisScaleBreak Start="300" End="700"/>
        <chart:ChartAxisScaleBreak Start="1000" End="2500"/>
    </chart:NumericalAxis.ScaleBreaks>
</chart:NumericalAxis>
```

Overlapping breaks are merged:
- A break inside another break is ignored.
- A break that contains another break replaces it.
- Two breaks that partly overlap become one break that covers both ranges.

## Customization

| Property | Description | Default |
|---|---|---|
| `LineType` | Edge style: `ScaleBreakLineType.StraightLine` or `Wave` | `StraightLine` |
| `Fill` | Color of the band between the edges | White |
| `Stroke` | Color of the edge lines | Black |
| `StrokeWidth` | Thickness of the edge lines | `1` |
| `BreakSpacing` | Space the break band takes on the axis | `5` |

```xaml
<chart:ChartAxisScaleBreak Start="1000"
                           End="2500"
                           LineType="Wave"
                           Fill="PaleTurquoise"
                           Stroke="Black"
                           StrokeWidth="1.5"
                           BreakSpacing="12"/>
```

```csharp
yAxis.ScaleBreaks.Add(new ChartAxisScaleBreak()
{
    Start = 1000,
    End = 2500,
    LineType = ScaleBreakLineType.Wave,
    Fill = new SolidColorBrush(Colors.PaleTurquoise),
    Stroke = new SolidColorBrush(Colors.Black),
    StrokeWidth = 1.5,
    BreakSpacing = 12
});
```

## Troubleshooting

- **Break does not appear:** Check that `Start` and `End` are both set, `Start < End`, and the range is inside the axis range.
- **Break on the X axis:** Not supported. Use a `NumericalAxis` in `YAxes`.
- **Segment sizes look wrong:** Change `BreakPosition`. `DataCount` follows the number of points, `Scale` follows the value range, and `Percent` follows `BreakPercent`.

## Related Topics

- [axis-configuration.md](axis-configuration.md) - Axis types and setup
- [axis-customization.md](axis-customization.md) - Grid lines, ticks and padding
