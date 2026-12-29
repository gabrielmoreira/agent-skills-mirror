---
name: syncfusion-maui-funnel-charts
description: Implement and customize Syncfusion® .NET MAUI Funnel Charts (SfFunnelChart). Use when implementing funnel charts, sales funnel visualization, conversion funnel analysis, process stage visualization, or marketing funnel tracking. Covers funnel chart implementation, customization, data labels, legends, tooltips, segment spacing, and orientation.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Funnel Charts

A comprehensive skill for implementing and customizing Syncfusion® .NET MAUI Funnel Charts (SfFunnelChart). Funnel charts visualize data as progressively decreasing segments, ideal for representing stages in a process like sales pipelines, conversion funnels, or marketing campaigns.

## When to Use This Skill

Use this skill when you need to:
- **Create funnel charts** to visualize process stages (sales, marketing, conversion)
- **Display hierarchical data** with progressively narrowing segments
- **Show conversion rates** or drop-off analysis
- **Implement customizable funnel** visualizations with data labels and legends
- **Export funnel charts** as images

## Component Overview

**SfFunnelChart** is a .NET MAUI control that creates beautiful funnel segments to analyze various stages in a process. Key capabilities include:

- Use **selection, tooltips, and legend toggling** for user interaction
- Display values as **data labels** with customizable placement and styling
- Add **scrollable legends** with item identification
- Customize **appearance**, colors, gradients, spacing, and effects
- Choose vertical or horizontal funnel **orientation**
- Save charts as images through **exporting**

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the NuGet package (`Syncfusion.Maui.Charts`)
- Create a basic SfFunnelChart implementation (XAML and C#)
- Create view models and data models
- Bind data with ItemsSource, XBindingPath, YBindingPath
- Add title, legend, tooltips, and data labels
- Follow the complete working example

### Data Labels
📄 **Read:** [references/data-labels.md](references/data-labels.md)
- Enable data labels (ShowDataLabels property)
- Choose label placement options (Auto, Inner, Center, Outer)
- Configure context (XValue, YValue display)
- Customize label style (font, colors, margins, borders)
- Use UseSeriesPalette for segment-colored labels

### Appearance and Customization
📄 **Read:** [references/appearance.md](references/appearance.md)
- Set custom PaletteBrushes for segment colors
- Apply gradients (LinearGradientBrush, RadialGradientBrush)
- Create custom color schemes
- Configure GradientStops
- Follow visual design best practices

### Legend
📄 **Read:** [references/legend.md](references/legend.md)
- Define and initialize ChartLegend
- Set legend visibility and placement (Top, Bottom, Left, Right)
- Customize label style
- Choose legend icon types
- Configure floating legend with OffsetX/OffsetY
- Toggle series visibility
- Customize items layout and ItemTemplate
- Handle the LegendItemCreated event

### Tooltip
📄 **Read:** [references/tooltip.md](references/tooltip.md)
- Enable tooltips (EnableTooltip property)
- Customize the tooltip template
- Use binding context and data formatting
- Customize tooltip appearance

### Advanced Features
📄 **Read:** [references/advanced-features.md](references/advanced-features.md)
- Set orientation (Vertical vs Horizontal)
- Configure segment spacing
- Implement Liquid Glass Effect
- Set gap ratio and size
- Apply visual effects and polish

### Exporting
📄 **Read:** [references/exporting.md](references/exporting.md)
- Export chart as image
- Choose export format options
- Share and save charts

### Accessibility
📄 **Read:** [references/accessibility.md](references/accessibility.md)
- Read about screen reader announcements for title, funnel layers, and legend items
- Enable accessibility per platform (TalkBack, VoiceOver, Narrator)
- Use keyboard navigation (Windows Narrator, macOS VoiceOver)
- Use gesture navigation (Android TalkBack, iOS VoiceOver)
- Provide meaningful labels for informative announcements
