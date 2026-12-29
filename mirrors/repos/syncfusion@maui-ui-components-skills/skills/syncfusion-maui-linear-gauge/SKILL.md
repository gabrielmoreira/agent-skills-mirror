---
name: syncfusion-maui-linear-gauge
description: Implements Syncfusion® .NET MAUI Linear Gauge (SfLinearGauge) for data visualization with scales, pointers, and ranges. Use when creating linear gauges, displaying measurements on linear scales, showing progress indicators, or building thermometer-style visualizations. Covers gauge pointer configuration, bar pointers or shape markers, draggable gauge pointers, and animated gauge transitions.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Linear Gauges

The Syncfusion® .NET MAUI Linear Gauge (SfLinearGauge) is a powerful data visualization control for displaying values on a linear scale. Use it to create intuitive measurement displays, progress indicators, thermometer-style visualizations, and interactive slider controls in your .NET MAUI applications.

## When to Use This Skill

Use this skill when you need to:

- **Display measurements on linear scales** - Temperature, pressure, volume, speed, or any linear metric
- **Create progress indicators** - Download progress, task completion, loading states with visual feedback
- **Build interactive gauges** - User-adjustable sliders, draggable value selectors
- **Show performance ranges** - Color-coded zones (e.g., red/yellow/green performance indicators)
- **Visualize multiple data points** - Multiple pointers on the same scale for comparison
- **Implement vertical or horizontal displays** - Thermometers, fuel gauges, battery indicators
- **Create animated visualizations** - Smooth transitions when values change
- **Build mirrored gauge layouts** - RTL support or symmetric dual displays

## Component Overview

**Key Capabilities:**
- Set **flexible orientation** - Vertical or horizontal layout
- Customize the **scale** - Adjustable min/max values, intervals, appearance
- Choose **multiple pointer types** - Bar pointers, shape markers, custom content markers
- Add **visual ranges** - Color-coded zones to highlight specific value ranges
- Enable **interactive gestures** - Drag and swipe to change pointer values
- Customize **labels, ticks, styling, gradients, corner styles**
- Apply **animation** - Smooth value transitions and loading animations
- Enable the **mirror effect** - RTL layouts and symmetric designs

## Documentation and Navigation Guide

### Getting Started

📄 **Read:** [references/getting-started.md](references/getting-started.md)

**When to read:** First-time setup, installation, or basic implementation

Topics covered:
- Install the `Syncfusion.Maui.Gauges` NuGet package
- Register the handler in MauiProgram.cs
- Create your first linear gauge
- Add basic scale elements
- Add ranges and pointers
- Follow the complete working example
- Troubleshoot setup issues

### Scale Configuration

📄 **Read:** [references/scale-configuration.md](references/scale-configuration.md)

**When to read:** Configuring gauge scale properties, min/max values, intervals, or appearance

Topics covered:
- Check default scale behavior (0-100)
- Customize minimum and maximum values
- Set scale intervals
- Configure scale appearance (thickness, fill color, edge styles)
- Set orientation (vertical vs horizontal)
- Apply inverse scale (reversed value direction)
- Configure scale positioning and offset
- Follow common scale patterns

### Labels and Ticks

📄 **Read:** [references/labels-and-ticks.md](references/labels-and-ticks.md)

**When to read:** Customizing scale labels, formatting text, or configuring tick marks

Topics covered:
- Configure label positioning and alignment
- Format label text (number formats, custom text)
- Customize label styling (font, color, size)
- Set label offset and visibility
- Configure major ticks
- Configure minor ticks
- Set tick positioning, length, and style
- Hide ticks or labels
- Follow complete customization examples

### Ranges

📄 **Read:** [references/ranges.md](references/ranges.md)

**When to read:** Adding visual ranges, color-coded zones, or performance indicators

Topics covered:
- Understand range overview and purpose
- Add a basic range
- Customize range shape (start/mid/end width)
- Set range positioning (start/end values)
- Apply range styling (solid fills, gradients)
- Combine multiple ranges on same scale
- Set range positioning relative to scale
- Customize corner styles and appearance
- Follow performance zones and color coding examples

### Bar Pointer

📄 **Read:** [references/bar-pointer.md](references/bar-pointer.md)

**When to read:** Implementing bar-style pointers (filled progress bars)

Topics covered:
- Read the bar pointer overview
- Add a basic bar pointer
- Set pointer value and position
- Customize bar styling (fill, gradient, opacity)
- Apply corner styles for bars
- Set bar offset and positioning
- Enable animation on value changes
- Add multiple bar pointers
- Handle pointer events
- Follow common bar pointer patterns

### Marker Pointers

📄 **Read:** [references/marker-pointers.md](references/marker-pointers.md)

**When to read:** Adding shape markers or custom content pointers

Topics covered:
- Configure shape marker pointer (built-in shapes)
  - Choose available shapes: circle, triangle, diamond, inverted triangle, rectangle
  - Customize shape size, fill, and stroke
  - Set shape positioning and offset
- Configure content marker pointer (custom content)
  - Use images as pointers
  - Use text-based pointers
  - Use custom views as pointers
  - Set content alignment and positioning
- Add multiple marker pointers on same scale
- Apply marker animation effects
- Follow common marker patterns and use cases

### Interaction

📄 **Read:** [references/interaction.md](references/interaction.md)

**When to read:** Enabling user interaction, drag gestures, or pointer events

Topics covered:
- Read the interaction overview
- Enable the IsInteractive property
- Handle drag gestures
- Handle swipe gestures
- Handle the ValueChangeStarted event
- Handle the ValueChanging event (real-time updates)
- Handle the ValueChangeCompleted event
- Constrain pointer movement
- Follow interactive pointer examples
- Handle multi-pointer interaction scenarios

### Animation and Effects

📄 **Read:** [references/animation-and-effects.md](references/animation-and-effects.md)

**When to read:** Adding animations, mirror effects, or special visual effects

Topics covered:
- Read the animation overview
- Enable animation on load
- Set animation duration and easing
- Apply pointer animation on value changes
- Configure range animation effects
- Enable mirror gauge effect (IsMirrored)
- Support RTL and mirrored layouts
- Handle orientation changes and transitions
- Follow complete animation examples
