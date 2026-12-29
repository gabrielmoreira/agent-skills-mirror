---
name: syncfusion-maui-treemap
description: Implements Syncfusion® .NET MAUI TreeMap (SfTreeMap) for visualizing hierarchical data with rectangles sized and colored by values. Use when implementing hierarchical data visualization, heat maps, squarified layouts, multi-level data grouping, or brush settings for hierarchical displays. This skill covers installation, data binding, layout types, hierarchical levels with GroupPath, legend configuration, tooltips, and TreeMap customization.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI TreeMap

The Syncfusion® .NET MAUI TreeMap (SfTreeMap) is a powerful data visualization control that represents hierarchical data using nested rectangles. Each rectangle's size and color are determined by underlying data values, making it ideal for visualizing large datasets with hierarchical structure, such as organizational charts, file systems, population data, sales distributions, and more.

## When to Use This Skill

Use this skill when you need to:

- **Visualize hierarchical data** with nested rectangles where size represents data magnitude
- **Display multi-level categorized data** (e.g., sales by region → country → product)
- **Create heat maps** showing data distribution across categories with color-coded values
- **Implement squarified or slice-and-dice layouts** for optimal space utilization
- **Show data with legends and tooltips** for interactive exploration
- **Enable selection and interaction** with hierarchical data items
- **Apply various color schemes** (uniform, range-based, desaturation, or palette) to represent data values
- **Customize appearance** of leaf items, group headers, borders, labels, and more

Common scenarios include population visualization, sales analytics, file storage analysis, organizational hierarchies, budget breakdowns, and any domain requiring proportional area representation of hierarchical data.

## Component Overview

**Key Features:**

- **Bind data**: bind to hierarchical collections with automatic visualization
- Choose **layout types**: Squarified (default), SliceAndDiceAuto, SliceAndDiceHorizontal, SliceAndDiceVertical
- Define **hierarchical levels**: use GroupPath for multi-level nested data structures
- Apply **brush settings**: Uniform, Range, Desaturation, and Palette for flexible coloring
- Configure the **legend**: customize icon types, placement, and text styling
- Enable **tooltips**: display data details on hover/tap
- Set **selection**: use single or multiple selection modes with customizable highlighting
- Use **accessibility support**: keyboard navigation, screen reader support, and WCAG compliance
- Customize **styling** for leaf items, headers, borders, labels, and spacing

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the NuGet package (`Syncfusion.Maui.TreeMap`)
- Register the handler (ConfigureSyncfusionCore in MauiProgram.cs)
- Create a basic TreeMap in XAML and C#
- Set up the data model and view model
- Bind DataSource and configure PrimaryValuePath
- Add labels with LabelPath
- Follow the complete minimal working example

**When to read**: Start here for initial setup and first TreeMap implementation.

### Layout Configuration
📄 **Read:** [references/layouts.md](references/layouts.md)
- Use the Squarified layout (optimal aspect ratio, default)
- Use the SliceAndDiceAuto layout (adaptive direction)
- Use the SliceAndDiceHorizontal layout (horizontal slicing)
- Use the SliceAndDiceVertical layout (vertical slicing)
- Set the LayoutType property
- Choose the right layout for your data
- See the visual comparison of layout types

**When to read**: When you need to change the TreeMap layout algorithm or understand which layout works best for your data structure.

### Hierarchical Levels
📄 **Read:** [references/hierarchical-levels.md](references/hierarchical-levels.md)
- Understand levels in TreeMap
- Set the GroupPath property for multi-level categorization
- Add multiple levels (n-level support)
- Customize level appearance (Spacing, HeaderHeight, Background)
- Set Stroke and StrokeWidth for level borders
- Configure TextStyle for header text
- Apply group item brush settings (PaletteBrushSettings)

**When to read**: When implementing multi-level hierarchical data (e.g., Continent → Country → City) or customizing group header appearance.

### Color and Brush Settings
📄 **Read:** [references/brush-settings.md](references/brush-settings.md)
- Use UniformBrushSettings (single color for all items)
- Use RangeBrushSettings (color by value ranges with From/To)
- Use DesaturationBrushSettings (gradient by saturation levels)
- Use PaletteBrushSettings (multiple colors from a palette)
- Configure RangeColorValuePath
- Set LegendLabel for range definitions
- Choose the right brush type

**When to read**: When you need to apply color schemes to visualize data values, ranges, or categories.

### Leaf Item Customization
📄 **Read:** [references/leaf-item-customization.md](references/leaf-item-customization.md)
- Use LabelPath to display text on leaf items
- Set Spacing between leaf items
- Set Stroke and StrokeWidth for leaf borders
- Configure TextStyle (color, font, size, attributes)
- Choose label overflow modes (wrap, trim)
- Customize the label template
- Toggle the ShowLabels property

**When to read**: When customizing the appearance and labeling of individual data items (leaf nodes).

### Legend Configuration
📄 **Read:** [references/legend.md](references/legend.md)
- Enable the legend with the ShowLegend property
- Set legend placement (Top, Bottom, Left, Right)
- Configure LegendSettings
- Choose icon types (Circle, Rectangle, Diamond, Triangle, etc.)
- Customize icon size
- Set the text style for legend items
- Define a legend item template
- Combine the legend with RangeBrushSettings

**When to read**: When adding a legend to explain color coding or value ranges in the TreeMap.

### Tooltip Implementation
📄 **Read:** [references/tooltip.md](references/tooltip.md)
- Enable the tooltip with the ShowToolTip property
- Review the default tooltip behavior
- Customize the tooltip template
- Set the TooltipTemplate property
- Use the data context in tooltips
- Customize tooltip appearance
- Show tooltips for leaf items vs group items

**When to read**: When adding interactive tooltips to display additional data on hover or tap.

### Selection and Interaction
📄 **Read:** [references/selection-interaction.md](references/selection-interaction.md)
- Set the SelectionMode property (None, Single, Multiple)
- Compare single vs multiple selection behavior
- Read the SelectedItems collection
- Handle the SelectionChanged event
- Configure highlight settings (HighlightOnSelection)
- Customize selection stroke and fill
- Apply programmatic selection

**When to read**: When implementing user interaction features like selecting items, highlighting, or responding to selection events.

### Accessibility and Events
📄 **Read:** [references/accessibility-events.md](references/accessibility-events.md)
- See the accessibility support overview
- Use keyboard navigation support
- Follow WCAG compliance features
- Handle ItemSelected and ItemDeselected events
- Handle the ItemTapped event
- Implement drilldown functionality
- Enable right-to-left (RTL) support
- Set semantic properties for accessibility

**When to read**: When implementing accessible TreeMaps, handling events, or supporting RTL languages.
