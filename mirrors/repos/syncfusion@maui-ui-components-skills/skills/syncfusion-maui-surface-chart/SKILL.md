---
name: syncfusion-maui-surface-chart
description: Implements Syncfusion .NET MAUI Surface Chart (SfSurfaceChart) for 3D surface, wireframe, and contour visualization. Use when building 3D terrain, mathematical surfaces, heat-like 2D contours, or XYZ grid plots in .NET MAUI. Covers data binding, SurfaceType, palette brushes, color ranges, color bar, 3D rotation and tilt, and SurfaceAxis configuration.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Surface Charts

Guide users to implement Syncfusion .NET MAUI Surface Chart (`SfSurfaceChart`) for three-dimensional and contour visualization of X, Y, and Z grid data.

## When to Use This Skill

Use `SfSurfaceChart` when you need to:
- Visualize 3D surfaces where height (Y) varies over an X-Z grid
- Render wireframe meshes (`WireframeSurface`) or flat top-down contours (`Contour`, `WireframeContour`)
- Map Y values to custom color gradients, bounds (`ColorMinimum`, `ColorMaximum`), or discrete value ranges
- Let users rotate and tilt a 3D plot by touch or code

## Component Overview

`SfSurfaceChart` arranges items into a grid of distinct X columns and Z rows, using Y as the height at each intersection.

**Key capabilities:**
- Four surface types: `Surface`, `WireframeSurface`, `Contour`, `WireframeContour` (with `ShowContourLine`)
- Direct, nested-property, and indexed-collection binding paths (`XBindingPath`, `YBindingPath`, `ZBindingPath`), `ObservableCollection` updates, and `EmptyPointMode` (`None`, `Zero`, `Average`)
- Palette brushes, `ColorMinimum`/`ColorMaximum` bounds, `ColorRanges` (`SurfaceColorRange`), and `EnableLighting`
- Configurable color bar (`ShowColorBar`, `ColorBarSettings` with `Placement`, `ShowLabels`, `TickCount`, `Thickness`, `LabelStyle`, `TickStyle`)
- Interactive 3D rotation and tilt (`EnableRotation`, `Rotate`, `Tilt`)
- Three `SurfaceAxis` instances (`XAxis`, `YAxis`, `ZAxis`) with range, labels, gridlines, ticks, and titles

## Documentation and Navigation Guide

### Getting Started
Read: [references/getting-started.md](references/getting-started.md)
- `Syncfusion.Maui.SurfaceChart` package, `ConfigureSyncfusionCore()`, XAML namespace, and basic example

### Surface Types and Appearance
Read: [references/types-and-appearance.md](references/types-and-appearance.md)
- `SurfaceType` (`Surface`, `WireframeSurface`, `Contour`, `WireframeContour`)
- `WireframeStroke`, `WireframeStrokeWidth`
- `PaletteBrushes`, `ColorMinimum`, `ColorMaximum`, and color ranges

### Data Binding
Read: [references/data-binding.md](references/data-binding.md)
- Grid mapping rules, supported value types, nested/indexed paths, and empty points

### Axes
Read: [references/axes.md](references/axes.md)
- `XAxis`, `YAxis`, `ZAxis` (`SurfaceAxis`), range, labels, lines, gridlines, tick lines, and titles

### Color Bar and Rotation
Read: [references/color-bar-and-rotation.md](references/color-bar-and-rotation.md)
- `ShowColorBar`, `ColorBarSettings`, `Placement`
- `EnableRotation`, `Rotate`, `Tilt`
