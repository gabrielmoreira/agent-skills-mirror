# Color Bar and Rotation

## Table of Contents
- [Show or Hide the Color Bar](#show-or-hide-the-color-bar)
- [Color Bar Settings](#color-bar-settings)
- [Placement](#placement)
- [Labels](#labels)
- [Thickness](#thickness)
- [Label Style](#label-style)
- [Tick Style](#tick-style)
- [Enable Rotation](#enable-rotation)
- [Rotate](#rotate)
- [Tilt](#tilt)

To change how colors map to values on the surface, see [types-and-appearance.md](types-and-appearance.md).

## Show or Hide the Color Bar

`ShowColorBar` (default `true`) controls whether the chart shows the color bar.

```xaml
<chart:SfSurfaceChart ShowColorBar="False" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ShowColorBar = false;
```

## Color Bar Settings

`ColorBarSettings` accepts a `SurfaceColorBarSettings` object.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings Placement="Bottom" />
    </chart:SfSurfaceChart.ColorBarSettings>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ColorBarSettings = new SurfaceColorBarSettings
{
    Placement = SurfaceColorBarPlacement.Bottom
};
```

### Placement

`Placement` (`SurfaceColorBarPlacement`, default `Auto`) sets the side where the color bar appears.

| Value | Description |
|---|---|
| `Auto` | Right on Windows and macOS; bottom on Android and iOS |
| `Left` | Vertical color bar on the left |
| `Top` | Horizontal color bar at the top, below the title |
| `Right` | Vertical color bar on the right |
| `Bottom` | Horizontal color bar at the bottom |

### Labels

`ShowLabels` (default `true`) shows or hides color bar labels. `TickCount` (default `5`, minimum `2`) sets the number of ticks, and so the number of labels.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings ShowLabels="True"
                                       TickCount="7" />
    </chart:SfSurfaceChart.ColorBarSettings>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ColorBarSettings = new SurfaceColorBarSettings
{
    ShowLabels = true,
    TickCount = 7
};
```

### Thickness

`Thickness` (default `16`) sets the thickness of the color strip.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings Thickness="24" />
    </chart:SfSurfaceChart.ColorBarSettings>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ColorBarSettings = new SurfaceColorBarSettings
{
    Thickness = 24
};
```

### Label Style

`LabelStyle` (`SurfaceColorBarLabelStyle`) customizes the labels. `LabelFormat` formats the label text.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings>
            <chart:SurfaceColorBarSettings.LabelStyle>
                <chart:SurfaceColorBarLabelStyle TextColor="Red"
                                                 FontSize="16"
                                                 LabelFormat="0.0" />
            </chart:SurfaceColorBarSettings.LabelStyle>
        </chart:SurfaceColorBarSettings>
    </chart:SfSurfaceChart.ColorBarSettings>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ColorBarSettings = new SurfaceColorBarSettings
{
    LabelStyle = new SurfaceColorBarLabelStyle
    {
        TextColor = Colors.Red,
        FontSize = 16,
        LabelFormat = "0.0"
    }
};
```

### Tick Style

`TickStyle` (`SurfaceTickStyle`) customizes the ticks: `Stroke`, `StrokeWidth`, `TickSize` (default `4`).

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.ColorBarSettings>
        <chart:SurfaceColorBarSettings>
            <chart:SurfaceColorBarSettings.TickStyle>
                <chart:SurfaceTickStyle Stroke="Red"
                                        StrokeWidth="3"
                                        TickSize="12" />
            </chart:SurfaceColorBarSettings.TickStyle>
        </chart:SurfaceColorBarSettings>
    </chart:SfSurfaceChart.ColorBarSettings>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.ColorBarSettings = new SurfaceColorBarSettings
{
    TickStyle = new SurfaceTickStyle
    {
        Stroke = Colors.Red,
        StrokeWidth = 3,
        TickSize = 12
    }
};
```

## Enable Rotation

`EnableRotation` (default `true`) lets users rotate the chart by dragging. Set it to `false` to lock the view. `Rotate` and `Tilt` still apply when rotation is disabled.

```xaml
<chart:SfSurfaceChart EnableRotation="False"
                      Rotate="45"
                      Tilt="30" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.EnableRotation = false;
surfaceChart.Rotate = 45;
surfaceChart.Tilt = 30;
```

`Contour` and `WireframeContour` always use a fixed top-down view, so rotation does not apply to them.

## Rotate

`Rotate` (default `10`) sets the rotation angle around the vertical axis in degrees. The chart wraps the value to the range `0` to `360`.

```xaml
<chart:SfSurfaceChart Rotate="45" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.Rotate = 45;
```

## Tilt

`Tilt` (default `10`) sets the view elevation in degrees. The chart limits the value to `-90` to `90`. A negative value views the surface from below.

```xaml
<chart:SfSurfaceChart Tilt="30" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.Tilt = 30;
```
