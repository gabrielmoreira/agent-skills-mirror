---
name: syncfusion-maui-circular-charts
description: Implements Syncfusion® .NET MAUI Circular Charts (SfCircularChart) including pie, doughnut, and radial bar chart types. Use when implementing circular data visualization, pie charts, doughnut charts, or radial bar charts. Ideal for percentage breakdowns, category comparisons, part-to-whole relationships, or displaying proportional data in circular format.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Circular Charts

This skill guides you through implementing Syncfusion® .NET MAUI Circular Charts (SfCircularChart), which provides pie, doughnut, and radial bar chart visualizations for displaying part-to-whole relationships and data distributions.

## When to Use This Skill

Use this skill when you need to:
- **Display proportional data** - Show how parts contribute to a whole (market share, budget allocation, survey results)
- **Create pie charts** - Standard circular charts divided into slices
- **Implement doughnut charts** - Circular charts with a center hole, optionally displaying additional information
- **Build radial bar charts** - Compare values across categories with circular progress indicators
- **Show data distributions** - Visualize percentage breakdowns or category comparisons
- **Enable chart interactions** - Add tooltips, explode effects, selection, and legends
- **Group small values** - Automatically combine small data segments into an "Others" category
- **Export visualizations** - Save charts as images or PDFs
- **Customize appearance** - Style colors, strokes, spacing, and visual effects

## Component Overview

Use **SfCircularChart**, the .NET MAUI control for circular data visualization, for these capabilities:

- **Three chart types**: Choose PieSeries, DoughnutSeries, RadialBarSeries
- **Data binding**: Bind to collections with XBindingPath and YBindingPath
- **Interactive features**: Enable tooltips, explode, selection, legends
- **Customization**: Customize colors, strokes, spacing, angles, radius control
- **Data labels**: Show values/percentages on segments
- **Grouping**: Combine small values into "Others" category
- **Center content**: Display custom views in doughnut/radial bar centers
- **Export**: Save as PNG, JPEG, or PDF

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the NuGet package (`Syncfusion.Maui.Charts`)
- Set up and initialize SfCircularChart
- Create data models and view models
- Bind data to chart series
- Add title, legend, and data labels
- Follow the complete minimal working example

### Chart Types
📄 **Read:** [references/chart-types.md](references/chart-types.md)
- Use PieSeries for the standard pie chart
- Use DoughnutSeries for inner radius and center view
- Use RadialBarSeries for circular progress/comparison bars
- Set the Radius property for sizing charts
- Set StartAngle and EndAngle for semi-circular charts
- Configure InnerRadius for doughnut and radial bar
- Use CenterView and CenterHoleSize for center content
- See code examples for all chart types

### Data Labels
📄 **Read:** [references/data-labels.md](references/data-labels.md)
- Enable and configure data labels
- Set label positioning and alignment
- Define custom label templates
- Use smart label positioning to prevent overlap
- Configure label connectors for external labels
- Apply label formatting (values, percentages, custom format)
- Customize styling and appearance

### Legend
📄 **Read:** [references/legend.md](references/legend.md)
- Enable ChartLegend
- Set legend positioning (top, bottom, left, right)
- Customize legend icon types
- Define custom legend templates
- Configure toggle visibility
- Customize legend styling and appearance

### Appearance and Styling
📄 **Read:** [references/appearance.md](references/appearance.md)
- Set PaletteBrushes for segment colors
- Set Stroke and StrokeWidth for borders
- Apply Opacity settings for transparency
- Set GapRatio for segment spacing (radial bar)
- Set MaximumValue for radial bar range
- Customize CapStyle (flat, curved ends) for doughnut and radial bar
- Set GapRatio segment spacing for doughnut and radial bar
- Customize the radial bar track (TrackFill, TrackStroke)
- Apply custom brushes and gradient fills

### Tooltip
📄 **Read:** [references/tooltip.md](references/tooltip.md)
- Enable tooltips with EnableTooltip
- Review default tooltip behavior
- Define custom tooltip templates
- Customize tooltip content
- Customize tooltip appearance
- Handle interactive hover behavior

### Explode Feature
📄 **Read:** [references/explode.md](references/explode.md)
- Explode chart segments outward
- Use ExplodeIndex to specify which segments explode
- Set ExplodeRadius for explosion distance
- Enable ExplodeOnTouch for user interaction
- Explode multiple segments
- Apply visual emphasis and separation

### Selection
📄 **Read:** [references/selection.md](references/selection.md)
- Enable selection behavior
- Configure SelectionBehavior
- Choose selection modes (single, multiple)
- Handle selected index
- Customize visual feedback for selection
- Enable multi-segment selection

### Data Grouping
📄 **Read:** [references/groupto.md](references/groupto.md)
- Use the GroupTo property for automatic grouping
- Combine small values into "Others" category
- Set the grouping threshold
- Customize group labels and appearance
- Improve chart readability with many small segments

### Accessibility
📄 **Read:** [references/accessibility.md](references/accessibility.md)
- Review screen reader announcements for titles, segments, and legend items
- Enable accessibility per platform (TalkBack, VoiceOver, Narrator)
- Follow keyboard navigation (Windows Narrator, macOS VoiceOver)
- Follow gesture navigation (Android TalkBack, iOS VoiceOver)
- Check series compatibility (RadialBarSeries not supported)
- Provide meaningful labels for informative announcements

### Exporting Charts
📄 **Read:** [references/exporting.md](references/exporting.md)
- Export as PNG or JPEG images
- Export as PDF documents
- Use SaveAsImage and GetStreamAsync methods
- Use stream-based export
- Set export quality and resolution
- See code examples for each export format
