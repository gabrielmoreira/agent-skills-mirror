# Surface Types and Appearance

## Surface Types

Set `Type` (`SurfaceType`, default `Surface`) to choose how the chart renders data:

| Value | Description |
|---|---|
| `Surface` | Filled 3D surface colored by Y values |
| `WireframeSurface` | Filled 3D surface with a mesh drawn on top |
| `Contour` | Flat top-down 2D contour colored by Y values |
| `WireframeContour` | Flat top-down 2D contour with mesh lines |

Style the mesh lines on `WireframeSurface` and `WireframeContour` with `WireframeStroke` and `WireframeStrokeWidth` (default `1`).

For `Contour` and `WireframeContour`, set `ShowContourLine="True"` (default `false`) to draw lines along the edges of the colored bands:

```xaml
<chart:SfSurfaceChart Type="Contour"
                      ShowContourLine="True"
                      ItemsSource="{Binding Data}"
                      XBindingPath="X"
                      YBindingPath="Y"
                      ZBindingPath="Z" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.Type = SurfaceType.Contour;
surfaceChart.ShowContourLine = true;
surfaceChart.SetBinding(SfSurfaceChart.ItemsSourceProperty, "Data");
surfaceChart.XBindingPath = "X";
surfaceChart.YBindingPath = "Y";
surfaceChart.ZBindingPath = "Z";
```

## Palette Brushes

Set `PaletteBrushes` to a list of `Brush` objects. The chart spreads them evenly from the lowest to the highest Y value.

```xaml
<chart:SfSurfaceChart>
    <chart:SfSurfaceChart.PaletteBrushes>
        <SolidColorBrush Color="Blue" />
        <SolidColorBrush Color="Green" />
        <SolidColorBrush Color="Yellow" />
        <SolidColorBrush Color="Red" />
    </chart:SfSurfaceChart.PaletteBrushes>
</chart:SfSurfaceChart>
```

## Color Minimum and Maximum

`ColorMinimum` and `ColorMaximum` set the Y values where the palette starts and ends. When `null` (default), the chart uses the Y-axis minimum and maximum. Values below `ColorMinimum` use the first palette color; values above `ColorMaximum` use the last.

```xaml
<chart:SfSurfaceChart ColorMinimum="20"
                      ColorMaximum="80" />
```

## Color Ranges

Use `ColorRanges` to map bands of Y values to solid colors with `SurfaceColorRange` (`Start`, `End`, `Color`). Ranges without a color or with `NaN` bounds are ignored.

```xaml
<chart:SfSurfaceChart Title="Surface Chart - ColorRanges">
    <chart:SfSurfaceChart.ColorRanges>
        <chart:SurfaceColorRange Start="-8" End="-3" Color="Blue" />
        <chart:SurfaceColorRange Start="-3" End="2" Color="Green" />
        <chart:SurfaceColorRange Start="2" End="8" Color="Red" />
    </chart:SfSurfaceChart.ColorRanges>
</chart:SfSurfaceChart>
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.Title = "Surface Chart - ColorRanges";
surfaceChart.ColorRanges.Add(new SurfaceColorRange { Start = -8, End = -3, Color = new SolidColorBrush(Colors.Blue) });
surfaceChart.ColorRanges.Add(new SurfaceColorRange { Start = -3, End = 2, Color = new SolidColorBrush(Colors.Green) });
surfaceChart.ColorRanges.Add(new SurfaceColorRange { Start = 2, End = 8, Color = new SolidColorBrush(Colors.Red) });
```

## Lighting

`EnableLighting` (default `true`) adds shading to the surface. Set it to `false` for flat colors:

```xaml
<chart:SfSurfaceChart Type="Surface"
                      EnableLighting="False"
                      ItemsSource="{Binding Data}"
                      XBindingPath="X"
                      YBindingPath="Y"
                      ZBindingPath="Z" />
```

```csharp
SfSurfaceChart surfaceChart = new SfSurfaceChart();
surfaceChart.Type = SurfaceType.Surface;
surfaceChart.EnableLighting = false;
surfaceChart.SetBinding(SfSurfaceChart.ItemsSourceProperty, "Data");
surfaceChart.XBindingPath = "X";
surfaceChart.YBindingPath = "Y";
surfaceChart.ZBindingPath = "Z";
```
