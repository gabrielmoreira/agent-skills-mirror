---
name: syncfusion-maui-cartesian-charts
description: Implements Syncfusion® .NET MAUI Cartesian Chart (SfCartesianChart) for data visualization with 20+ chart types including line, area, column, bar, financial, statistical, and stacked charts. Use when implementing cartesian charts, line charts, area charts, or financial charts (candle, OHLC). Covers chart axes, legends, tooltips, trackball, zooming and panning, chart annotations, and trendlines.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Cartesian Charts

Guide users to implement the Syncfusion® .NET MAUI Cartesian Chart (SfCartesianChart), a comprehensive data visualization solution with over 20 chart types, interactive features, and extensive customization options. Use this skill to implement charts ranging from simple line graphs to complex financial and statistical visualizations.

## When to Use This Skill

Use this skill when the user needs to:
- **Visualize Data:** Display quantitative data with line, area, column, bar, or scatter charts
- **Financial Analysis:** Create candle or OHLC charts for stock price visualization
- **Statistical Data:** Plot box-and-whisker, histogram, or error bar charts
- **Comparative Analysis:** Use stacked charts (area, column, line) for comparing multiple datasets
- **Range Visualization:** Show high-low data with range area or range column charts
- **Interactive Dashboards:** Implement zooming, panning, selection, and trackball features
- **Time-Series Data:** Plot temporal data with datetime axes and auto-scrolling
- **Custom Visualizations:** Add annotations, plotbands, trendlines, and custom styling

## Component Overview

Use the **SfCartesianChart** control for:
- **20+ Chart Types:** Choose Line, Area, Column, Bar, Scatter, Bubble, Candle, OHLC, Histogram, Box-and-Whisker, Stacked variations, Range charts, Waterfall, and more
- **Flexible Axes:** Configure Category, Numerical, DateTime, Logarithmic axes with full customization
- **Interactive Features:** Enable zooming, panning, selection, tooltips, trackball, crosshair
- **Rich Customization:** Customize data labels, legends, annotations, plotbands, trendlines, appearance
- **Data Handling:** Handle empty point modes, data binding, dynamic updates
- **Export & Localization:** Export images and apply multi-language support

## Documentation and Navigation Guide

### Getting Started

📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the NuGet package (`Syncfusion.Maui.Charts`)
- Initialize SfCartesianChart in XAML and C#
- Create data models and view models
- Set up axes (XAxes, YAxes)
- Add your first series with data binding
- Follow the complete working example

### Chart Types

#### Basic Chart Types
📄 **Read:** [references/basic-chart-types.md](references/basic-chart-types.md)
- Choose between Line, Area, Column, Bar, Scatter, Bubble charts
- Select the right chart type for your data
- Follow the implementation examples
- Apply common properties and styling

#### Financial Charts
📄 **Read:** [references/financial-charts.md](references/financial-charts.md)
- Create Candle charts (candlestick visualization)
- Create OHLC (Open-High-Low-Close) charts
- Define financial data structure and binding
- Customize bullish/bearish styling

#### Technical Indicators
📄 **Read:** [references/technical-indicators.md](references/technical-indicators.md)
- Add SMA, EMA, TMA, Bollinger Band, MACD, RSI, Stochastic, Momentum, ATR, A/D indicators
- Bind data directly or through SeriesName
- Plot oscillators on a secondary axis with YAxisName
- Configure IndicatorValueType and indicator-specific properties

#### Statistical Charts
📄 **Read:** [references/statistical-charts.md](references/statistical-charts.md)
- Create Box and Whisker charts
- Create Histogram charts
- Create Error Bar charts
- Check statistical data requirements

#### Stacked Charts
📄 **Read:** [references/stacked-charts.md](references/stacked-charts.md)
- Create Stacked Area (normal and 100%)
- Create Stacked Column (normal and 100%)
- Create Stacked Line (normal and 100%)
- Group series for stacking
- Choose percentage vs absolute values

#### Range Charts
📄 **Read:** [references/range-charts.md](references/range-charts.md)
- Create Range Area charts
- Create Range Column charts
- Create Spline Range Area charts
- Bind High-Low data

#### Advanced Chart Types
📄 **Read:** [references/advanced-chart-types.md](references/advanced-chart-types.md)
- Use Fastline (optimized for large datasets)
- Create Step Area and Step Line
- Create Waterfall charts
- Check performance considerations

### Axis Configuration

#### Axis Basics
📄 **Read:** [references/axis-configuration.md](references/axis-configuration.md)
- Choose axis types (Category, Numerical, DateTime, Logarithmic)
- Configure XAxes and YAxes collections
- Customize axis labels and formatting
- Set axis titles
- Set up multiple axes
- Apply custom label customization

#### Axis Customization
📄 **Read:** [references/axis-customization.md](references/axis-customization.md)
- Customize gridlines (major, minor) styling
- Configure tick lines
- Set axis padding
- Set range padding
- Configure auto-scrolling delta
- Set axis positioning

#### Scale Breaks
📄 **Read:** [references/scale-breaks.md](references/scale-breaks.md)
- Skip a value range on a numerical Y axis with ChartAxisScaleBreak
- Set BreakPosition (DataCount, Scale, Percent) and BreakPercent
- Configure multiple breaks, wave or straight edges, Fill, Stroke, BreakSpacing

### Data Visualization & Interaction

#### Data Labels
📄 **Read:** [references/data-labels.md](references/data-labels.md)
- Enable and position data labels
- Set label placement (Inner, Outer, Auto)
- Apply label formatting and templates
- Customize styling and appearance
- Configure release mode display

#### Tooltips and Interactive Features
📄 **Read:** [references/tooltips-and-interaction.md](references/tooltips-and-interaction.md)
- Configure and customize tooltips
- Enable the trackball for multi-series comparison
- Customize per-point trackball via TrackballCreated and TrackballPointInfo (including IsVisible)
- Use the crosshair for precise value reading
- Apply tooltip templates
- Choose interactive display modes

#### Zooming and Panning
📄 **Read:** [references/zooming-and-panning.md](references/zooming-and-panning.md)
- Choose zoom modes (Pinch, Selection, MouseWheel)
- Configure panning
- Set up ZoomPanBehavior
- Control zoom programmatically
- Reset zoom

#### Selection
📄 **Read:** [references/selection.md](references/selection.md)
- Choose selection types (Single, Multiple, Series)
- Configure DataPointSelectionBehavior
- Configure SeriesSelectionBehavior
- Handle selection events
- Customize selection styling

### Customization & Styling

#### Legend and Appearance
📄 **Read:** [references/legend-and-appearance.md](references/legend-and-appearance.md)
- Configure and position the legend
- Define legend item templates
- Customize chart appearance
- Apply color palettes
- Apply themes and liquid glass effect

#### Annotations and PlotBands
📄 **Read:** [references/annotations-and-plotbands.md](references/annotations-and-plotbands.md)
- Choose annotation types (Text, View, Shape)
- Add and position annotations
- Configure PlotBand for highlighting regions
- Follow the use cases and examples

#### Custom Styling
📄 **Read:** [references/customization-and-styling.md](references/customization-and-styling.md)
- Customize series appearance
- Add custom labels
- Apply color and gradient fills
- Set border and corner radius
- Customize templates

### Data Handling & Advanced Features

#### Trendlines
📄 **Read:** [references/trendlines.md](references/trendlines.md)
- Choose trendline types (Linear, Exponential, Logarithmic, Polynomial, Power, Moving Average)
- Add trendlines to series
- Configure forecast and backcast
- Customize trendlines

#### Data Point Management
📄 **Read:** [references/data-handling.md](references/data-handling.md)
- Handle empty points
- Choose empty point modes (Gap, Zero, Average, Drop)
- Get data points by region
- Detect touch position
- Manipulate data

#### Export and Localization
📄 **Read:** [references/exporting-and-localization.md](references/exporting-and-localization.md)
- Export charts as images
- Choose export formats and options
- Configure localization
- Apply culture-specific formatting
- Use resource files

### Accessibility

📄 **Read:** [references/accessibility.md](references/accessibility.md)
- Review chart elements and screen reader announcement formats
- Enable accessibility on Android, iOS, macOS, and Windows
- Check series compatibility for accessibility navigation
- Follow keyboard navigation (Windows Narrator, macOS VoiceOver)
- Follow gesture navigation (Android TalkBack, iOS VoiceOver)
- Provide meaningful labels for informative announcements
- See the complete accessible chart example
