---
name: syncfusion-maui-digital-gauge
description: Implements Syncfusion® .NET MAUI DigitalGauge (SfDigitalGauge) control to display alphanumeric characters in LED-style digital format. Use when working with digital gauges, LED displays, seven-segment displays, digital clocks, or digital counters. Ideal for displaying numbers, letters, or special characters in a digital/electronic display format.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Digital Gauges

The Syncfusion® .NET MAUI DigitalGauge (SfDigitalGauge) control displays alphanumeric characters in digital LED-style format. It supports multiple segment types for rendering numbers, alphabets, and special characters, making it ideal for digital clocks, counters, status displays, and retro-style interfaces.

## When to Use This Skill

Use this skill when you need to:
- Display text in digital/LED display format (like digital clocks, calculators, or instrument panels)
- Implement seven-segment, fourteen-segment, or sixteen-segment character displays
- Show numeric values with a retro or industrial visual style
- Create digital counters, timers, or scoreboards
- Display alphanumeric data in 8×8 dot matrix format
- Build dashboard components with digital readouts
- Implement status indicators with LED-style characters

## Component Overview

Choose from four character segment types in the DigitalGauge:
- Use **7-segment**: Best for displaying numbers and limited uppercase letters
- Use **14-segment**: Displays numbers and full alphabet
- Use **16-segment**: Clear display of numbers and alphabet
- Use **8×8 dot matrix**: Supports numbers, alphabet, and special characters

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)
- Install the `Syncfusion.Maui.Gauges` NuGet package
- Register handlers in MauiProgram.cs
- Create a basic DigitalGauge in XAML and C#
- Display text with the Text property
- Apply initial configuration

### Character Segment Types
📄 **Read:** [references/character-segment-types.md](references/character-segment-types.md)
- Understand the four segment types (7, 14, 16, 8×8 dot matrix)
- Choose the right segment type for your use case
- Implement a seven-segment display
- Implement a fourteen-segment display
- Implement a sixteen-segment display
- Implement an EightCrossEightDotMatrix display
- Check segment type comparison and recommendations

### Character Display Types
📄 **Read:** [references/character-display-types.md](references/character-display-types.md)
- Display numeric characters
- Display alphabetic characters
- Display special characters
- Follow Text property usage patterns
- Select compatible segment types for different content

### Customization Options
📄 **Read:** [references/customization.md](references/customization.md)
- Set character size (CharacterHeight, CharacterWidth)
- Configure character spacing
- Set segment colors (CharacterStroke)
- Customize stroke width
- Style disabled segments (DisabledSegmentStroke, DisabledSegmentAlpha)
- Configure background color
- Follow complete styling examples

### Events
📄 **Read:** [references/events.md](references/events.md)
- Handle the TextChanged event
- Use event arguments and handling
- Follow event patterns in XAML and C#
