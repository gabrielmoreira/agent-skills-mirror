---
name: syncfusion-maui-barcode-generator
description: Implements Syncfusion® .NET MAUI Barcode Generator (SfBarcodeGenerator) for generating machine-readable barcodes. Use when working with barcodes, barcode generation, QR codes, data matrix, EAN codes, UPC codes, Code128, or Code39. This skill covers both one-dimensional (linear) and two-dimensional (matrix) barcode symbologies with extensive customization options.
metadata:
  author: "Syncfusion Inc"
  version: "36.1.28"
---

# Implementing .NET MAUI Barcode Generator

The Syncfusion® .NET MAUI Barcode Generator (SfBarcodeGenerator) is a data visualization control that generates and displays data in machine-readable formats. It provides a comprehensive approach to encode text using various barcode symbology types, supporting both one-dimensional (linear) and two-dimensional (matrix) barcodes.

## When to Use This Skill

Use this skill when you need to:

- **Generate barcodes** for retail products, inventory, shipping labels, or identification
- **Create QR codes** for URLs, contact information, Wi-Fi credentials, or payment systems
- **Encode data visually** in machine-readable formats for scanning applications
- **Support multiple symbologies** in a single application (product codes, batch tracking, etc.)
- **Customize barcode appearance** to match branding or readability requirements
- **Display barcodes** in .NET MAUI applications across Windows, macOS, Android, and iOS
- **Implement scanning solutions** where barcodes need to be generated and displayed
- **Add data matrix codes** for small packaging or high-density data encoding

## Component Overview

The Barcode Generator control enables you to create barcodes for various industry-standard formats including retail (UPC, EAN), inventory management (Code128, Code39), logistics (Codabar), and modern 2D codes (QR Code, Data Matrix). It offers extensive customization for appearance, text display, and barcode sizing.

**Key capabilities:**
- Choose from **13 barcode symbologies** - 11 one-dimensional + 2 two-dimensional types
- Use **one-dimensional barcodes** - Code128, EAN8, EAN13, UPC-A, UPC-E, Code39, Code39 Extended, Code93, Codabar, and Code128 variants (A, B, C)
- Use **two-dimensional barcodes** - QR Code with error correction, Data Matrix with multiple encodings
- Customize **visuals** - Foreground/background colors, bar/dot sizing, text styling
- Show **input values** with custom fonts, colors, spacing, and alignment
- Set the **Module property** for precise sizing, or rely on auto-sizing for optimal display

## Documentation and Navigation Guide

### Getting Started
📄 **Read:** [references/getting-started.md](references/getting-started.md)

Use this reference when setting up the Barcode Generator for the first time:
- Install the NuGet package (`Syncfusion.Maui.Barcode`)
- Register the handler in MauiProgram.cs
- Initialize a basic barcode and import namespaces
- Set the default symbology (Code128) or QR Code
- Display input values with the ShowText property
- Follow multi-IDE setup (Visual Studio, VS Code, JetBrains Rider)

### One-Dimensional Barcodes
📄 **Read:** [references/one-dimensional-barcodes.md](references/one-dimensional-barcodes.md)

Use this reference when working with linear/1D barcodes:
- Use **Codabar** - Libraries, blood banks, numeric + special characters
- Use **Code39** - Alphanumeric with optional check digit, self-checking
- Use **Code39 Extended** - Full ASCII support including lowercase
- Use **Code93** - Enhanced Code39 with higher density
- Use **Code128** - High efficiency, full ASCII, automatic character set selection
- Use **Code128A** - Uppercase, control characters (ASCII 0-95)
- Use **Code128B** - Upper/lowercase, standard keyboard characters (ASCII 32-127)
- Use **Code128C** - Numeric pairs (00-99) for dense numeric encoding
- Use **UPC-A** - 12-digit retail product codes (North America)
- Use **UPC-E** - Zero-suppressed UPC for small packaging
- Use **EAN-13** - 13-digit international product codes
- Use **EAN-8** - 8-digit short product codes
- Set the Module property for bar width control

### Two-Dimensional Barcodes
📄 **Read:** [references/two-dimensional-barcodes.md](references/two-dimensional-barcodes.md)

Use this reference when working with 2D matrix barcodes:
- Use **QR Code** - Square grid barcodes for URLs, text, large data capacity
  - Configure error correction levels (Low 7%, Medium 15%, Quartile 25%, High 30%, Auto)
  - Select input modes (Numeric, AlphaNumeric, Binary, Auto)
  - Choose code versions (1-40, scaling from 21×21 to 177×177 modules)
  - Read damaged codes with error correction
- Use **Data Matrix** - Rectangular/square grid for labels, small packaging
  - Select data types (Numeric, AlphaNumeric, Binary)
  - Choose encoding methods (Auto, ASCII, ASCIINumeric, Base256)
  - Check capacity up to 2335 alphanumeric or 3116 numeric characters
- Set the Module property for dot/cell size control

### Customization and Styling
📄 **Read:** [references/customization.md](references/customization.md)

Use this reference when customizing barcode appearance:
- Customize **text**
  - Enable the ShowText property to display input values
  - Set TextStyle (font family, size, color, attributes like italic/bold)
  - Set TextSpacing (gap between barcode and text)
  - Set TextAlignment (Start, Center, End)
- Customize **bars/dots**
  - Set the Module property (size of smallest bar line or dot)
  - Set ForegroundColor (bar/dot color)
  - Set BackgroundColor (barcode background)
  - Check behavior differences for 1D vs 2D barcodes
  - Rely on auto-sizing when Module is not set
