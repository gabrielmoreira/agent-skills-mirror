---
name: syncfusion-maui-maps
description: Implements Syncfusion® .NET MAUI Maps (SfMaps) control. Use when implementing maps, visualizing geographic data, or displaying shape layers and tile layers (OpenStreetMap, Azure maps, Google Maps, Bing Maps). Covers markers, bubbles, legends, data labels, tooltips, sublayers, zoom and pan features, or spatial data visualization in .NET MAUI applications.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Maps (SfMaps)

A comprehensive skill for implementing Syncfusion® .NET MAUI Maps control. The SfMaps control is a powerful data visualization component for displaying statistical information across geographical areas with highly interactive and customizable features.

## When to Use This Skill
Use this skill when you need to:

- **Install and configure** Syncfusion® .NET MAUI Maps (SfMaps) control
- **Display geographic data** using shape layers with shapefile data
- **Integrate tile-based maps** from providers.
- **Add markers** to denote locations with built-in symbols or custom content
- **Visualize data** with bubbles, color mapping, and choropleth maps
- **Display legends** for shapes or bubbles with customizable appearance
- **Show data labels** on map shapes with smart positioning
- **Add sublayers** (circle, arc, line, polygon, polyline) for additional data visualization
- **Enable interactions** like zoom, pan, shape selection, and tooltips
- **Implement AI-driven location search** for smart geocoding and search

## Component Overview

**.NET MAUI Maps** provides two primary layer types:

1. **Shape Layer (`MapShapeLayer`)**: Renders vector maps from GeoJSON or shapefile data
2. **Tile Layer (`MapTileLayer`)**: Renders raster map tiles from web map tile services

**Key Features:**
- Use multiple layers with sublayers
- Add markers with built-in and custom templates
- Show bubble visualization for data representation
- Apply color mapping (equal and range-based)
- Display interactive legends
- Show data labels with smart positioning
- Enable zoom and pan capabilities
- Handle shape selection and tooltips
- Implement AI-driven location search

**Platforms Supported:** Android, iOS, Windows, macOS

## Documentation and Navigation Guide
### Getting Started

📄 **Read:** [references/getting-started.md](references/getting-started.md)

When to read: First-time setup, installation, basic map creation
- Install the NuGet package (`Syncfusion.Maui.Maps`)
- Register the handler in `MauiProgram.cs`
- Create your first map with shape layer
- Load shapefile data from local.
- Create your first map with tile layer
- Apply basic configuration and map display

### Layer Types
#### Shape Layer

📄 **Read:** [references/shape-layer.md](references/shape-layer.md)

When to read: Working with vector maps, shapefile data, choropleth maps, data binding
- Configure `MapShapeLayer`
- Load shape data 
- Bind data source with `DataSource`, `PrimaryValuePath`, and `ShapeDataField`
- Apply color mapping strategies (EqualColorMapping, RangeColorMapping)
- Customize shape styling (fill, stroke, hover states)
- Apply shape customization and theming
- Check AOT mode considerations and preservation attributes

#### Tile Layer

📄 **Read:** [references/tile-layer.md](references/tile-layer.md)

When to read: Integrating OpenStreetMap, Bing Maps, or other tile providers
- Configure `MapTileLayer`
- Use the URL template format and WMTS specification
- Set subscription key configuration
- Set map center and zoom
- Choose map type variations (Road, Aerial, etc.)

### Visual Elements
#### Markers

📄 **Read:** [references/markers.md](references/markers.md)

When to read: Adding location markers, pins, or custom markers to maps
- Configure `MapMarker` and `MapMarkerCollection`
- Add markers to shape layers
- Add markers to tile layers
- Choose built-in icon types (Circle, Diamond, Rectangle, Square)
- Set marker positioning with latitude/longitude
- Customize icons (size, color, fill, stroke)
- Create custom marker templates with `MarkerTemplate`
- Set marker alignment, offset, and anchoring
- Show marker tooltips
- Handle marker events and selection

#### Bubbles

📄 **Read:** [references/bubbles.md](references/bubbles.md)

When to read: Visualizing data with size/color-coded bubbles on shapes
- Use bubble visualization on shapes
- Enable bubbles with `ShowBubbles`
- Configure `BubbleSettings`
- Create size-based bubbles with `SizeValuePath`, `MinSize`, `MaxSize`
- Create color-based bubbles with `ColorValuePath`
- Customize bubble styling (fill, stroke, opacity)
- Show bubble tooltips
- Apply bubble color mapping
- Use multiple bubble series

#### Data Labels

📄 **Read:** [references/data-labels.md](references/data-labels.md)

When to read: Displaying text labels on map shapes
- Use data labels on map shapes
- Enable labels with `ShowDataLabels`
- Configure `DataLabelSettings`
- Bind label text with `DataLabelPath`
- Customize label styling (font, color, size, weight)
- Set label positioning and alignment
- Handle smart label behavior (trim, hide on overflow)
- Create custom label templates
- Handle label interaction and events

#### Legends

📄 **Read:** [references/legends.md](references/legends.md)

When to read: Adding legends for shapes or bubbles
- Configure `MapLegend`
- Show shape legend with `SourceType.Shape`
- Show bubble legend with `SourceType.Bubble`
- Set legend placement (Top, Bottom, Left, Right)
- Customize legend text from `ColorMapping.Text`
- Customize icons (size, type, spacing)
- Set legend positioning and padding
- Configure text style with `TextStyle`
- Create custom legend templates
- Control legend visibility and toggling

### Advanced Features

#### Sublayers

📄 **Read:** [references/sublayers.md](references/sublayers.md)

When to read: Adding multiple layers, circles, arcs, lines, polygons, or polylines
- Use sublayer types
- Add `MapShapeSublayer` for additional shape layers
- Add `MapCircle` for radius-based circles
- Add `MapArc` for connecting two points with arcs
- Add `MapLine` for simple line connections
- Add `MapPolygon` for custom polygon shapes
- Add `MapPolyline` for multi-point line paths
- Bind sublayer data and collections
- Customize sublayer styling and appearance
- Combine multiple sublayers and stacking
- Set layer z-index and ordering

#### Interaction Features

📄 **Read:** [references/interaction-features.md](references/interaction-features.md)

When to read: Enabling zoom, pan, selection, or tooltips
- Configure **zoom and pan**:
  - Set `EnableZooming` and `EnablePanning` properties
  - Configure `ZoomPanBehavior`
  - Set `MinZoomLevel` and `MaxZoomLevel`
  - Use programmatic zoom methods
  - Zoom to specific regions
- Configure **selection**:
  - Enable shape selection with `EnableSelection`
  - Customize selection appearance
  - Handle selection events
- Configure **tooltips**:
  - Use `ShowShapeTooltip` for shape tooltips
  - Customize tooltip templates and styling
  - Show tooltips for markers and bubbles
  - Create custom tooltip content

#### AI-Driven Location Search

📄 **Read:** [references/ai-location-search.md](references/ai-location-search.md)

When to read: Implementing smart location search and geocoding
- Use AI-driven location search
- Use smart search capabilities
- Add location autocomplete
- Integrate geocoding
- Configure search
- Handle search results
- Use custom search providers
