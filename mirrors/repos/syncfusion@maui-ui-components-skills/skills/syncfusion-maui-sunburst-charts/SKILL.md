---
name: syncfusion-maui-sunburst-charts
description: Implements Syncfusion® .NET MAUI Sunburst Chart (SfSunburstChart) for hierarchical data visualization using a radial, multi-level circular layout. Use this when working with sunburst charts, radial hierarchical charts, multi-level pie charts, or hierarchical data visualization with drill-down capabilities. Ideal for visualizing organizational structures, file systems, or nested categorical data.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Sunburst Charts

Guide users to implement Syncfusion® .NET MAUI Sunburst Chart (SfSunburstChart), a powerful hierarchical data visualization component that displays multi-level categorical data in a radial layout. Each ring represents a level in the hierarchy, with segments sized proportionally to their values. The component supports interactive drill-down, customizable appearance, data labels, tooltips, selection, and modern liquid glass effects.

## When to Use This Skill

Use the Syncfusion® .NET MAUI Sunburst Chart when you need to:

- **Visualize hierarchical data** with 2-5 levels (organizational charts, file systems, product categories)
- **Show proportional relationships** where segment size represents value or count
- **Enable drill-down exploration** of large hierarchical datasets with interactive navigation
- **Display nested categorical data** like sales by region → department → product
- **Create radial visualizations** as an alternative to tree maps or nested pie charts
- **Build interactive dashboards** with multi-level data exploration capabilities

The sunburst chart is ideal when users need to understand both the hierarchy structure and the relative proportions at each level.

## Component Overview

The SfSunburstChart presents hierarchical data in concentric rings, where:
- **Center** represents the root or can display custom content
- **Inner rings** represent higher-level categories
- **Outer rings** represent detailed subcategories
- **Segment size** is determined by the value property
- **Drill-down** allows focusing on specific branches

**Key capabilities:**
- Configure hierarchical levels with GroupMemberPath
- Set level based segment coloring with the Fill property of SunburstHierarchicalLevel
- Customize angles, radius, and inner radius
- Enable data labels with rotation and overflow modes
- Show interactive tooltips with custom templates
- Apply selection highlighting with multiple display modes
- Use drill-down with animated toolbar navigation
- Add a center view for displaying summary information
- Apply liquid glass effect for modern iOS/macOS styling

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the NuGet package and set up the project
- Create a basic sunburst chart implementation
- Create hierarchical data models
- Configure ItemsSource and ValueMemberPath
- Add hierarchical levels with GroupMemberPath
- Enable title, legend, tooltips, and labels
- Follow the complete working example

### Visual Customization

#### Appearance Configuration
📄 **Read:** [references/appearance.md](references/appearance.md)
- Adjust start and end angles for partial circles
- Customize radius and inner radius
- Configure stroke color and width
- Create donut-style visualizations

#### Data Labels
📄 **Read:** [references/data-labels.md](references/data-labels.md)
- Enable and position data labels
- Set overflow modes (Trim, Hide)
- Set rotation modes (Angle, Normal)
- Customize fonts (family, size, color, attributes)

### Interactivity Features

#### Tooltips
📄 **Read:** [references/tooltips.md](references/tooltips.md)
- Enable tooltips for segment details
- Customize tooltip appearance
- Create custom tooltip templates
- Configure display duration and styling

#### Selection
📄 **Read:** [references/selection.md](references/selection.md)
- Choose selection types (Single, Child, Group, Parent)
- Select display modes (Brush, Opacity, Stroke)
- Handle selection events (SelectionChanging, SelectionChanged)
- Highlight selected segments and related hierarchies

#### Drill-Down
📄 **Read:** [references/drill-down.md](references/drill-down.md)
- Enable interactive drill-down navigation
- Configure toolbar alignment and positioning
- Customize drill-down toolbar appearance
- Use zoom-back and reset operations

### Advanced Features

#### Center View
📄 **Read:** [references/center-view.md](references/center-view.md)
- Add custom views to chart center
- Use CenterHoleSize for proper sizing
- Create summary displays in center
- Build complex layouts with borders and labels

#### Liquid Glass Effect
📄 **Read:** [references/liquid-glass-effect.md](references/liquid-glass-effect.md)
- Apply modern glass design styling (.NET 10+)
- Wrap charts in SfGlassEffectView
- Enable glass effect on tooltips
- Use iOS/macOS platform-specific features
