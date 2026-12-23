# Export and Print in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Export Members](#export-members)
- [Print Members](#print-members)
- [Exporting Diagrams](#exporting-diagrams)
- [Printing Diagrams](#printing-diagrams)
- [Fit to Page](#fit-to-page)
- [Best Practices](#best-practices)

---

## Overview

The Diagram control supports exporting and printing to share, archive, and distribute diagrams outside the application.

**Export:** Saves diagram to an external file or stream (e.g., image file for email, attachment, archiving).

**Print:** Sends diagram to the system printing pipeline for physical or PDF output.

**API note:** Verify exact parameters and platform support by checking the [API reference](https://help.syncfusion.com/cr/maui/Syncfusion.Maui.Diagram.SfDiagram.html) for your package version.

---

## Export Members

| Member | Description | Status |
|--------|-------------|--------|
| `ExportDiagram()` | Exports diagram to file or stream | Implemented |
| `ExportDiagram(DiagramExportOptions)` | Exports with configuration options | Implemented |

---

## Print Members

| Member | Description | Status |
|--------|-------------|--------|
| `Print()` | Sends diagram to system print dialog | Implemented |
| `Print(DiagramExportOptions)` | Prints with configuration options | Implemented |

---

## Exporting Diagrams

Export a diagram to create a shareable file:

### Basic Export

```csharp
// Export with default settings
diagram.ExportDiagram();
```

This opens the system file save dialog allowing the user to choose export location and filename.

### Export on Button Click

```csharp
private void ExportButton_Clicked(object sender, EventArgs e)
{
    try
    {
        diagram.ExportDiagram();
    }
    catch (Exception ex)
    {
        DisplayAlert("Error", $"Export failed: {ex.Message}", "OK");
    }
}
```

### Export with Options

```csharp
// Export with specific options
var exportOptions = new DiagramExportOptions
{
    // Configure export parameters if available
    // (Check API reference for supported properties)
};

diagram.ExportDiagram(exportOptions);
```

**Typical export use cases:**
- Exporting flowcharts to images for reports
- Saving organizational charts for stakeholder distribution
- Archiving process diagrams for documentation
- Attaching diagrams to emails
- Creating diagram backups

---

## Printing Diagrams

Print a diagram using the system print dialog:

### Basic Print

```csharp
// Print with default settings
diagram.Print();
```

This opens the system print dialog allowing the user to select printer and options.

### Print on Button Click

```csharp
private void PrintButton_Clicked(object sender, EventArgs e)
{
    try
    {
        diagram.Print();
    }
    catch (Exception ex)
    {
        DisplayAlert("Error", $"Print failed: {ex.Message}", "OK");
    }
}
```

### Print with Options

```csharp
// Print with specific options
var printOptions = new DiagramExportOptions
{
    // Configure print parameters if available
};

diagram.Print(printOptions);
```

**Typical print use cases:**
- Printing flowcharts for team meetings
- Creating physical copies for design reviews
- Generating PDF output via "Print to PDF"
- Archiving diagrams on paper
- Sharing large diagrams in printed form

---

## Fit to Page

Use `FitToPage()` before exporting or printing to ensure all diagram elements are visible:

```csharp
// Fit all elements to page bounds
diagram.FitToPage();

// Then export
diagram.ExportDiagram();

// Or print
diagram.Print();
```

**Benefits of FitToPage:**
- Ensures entire diagram fits on printed page/export area
- Adjusts zoom automatically
- Prevents clipping or cropping
- Professional output appearance

**Example: Export entire diagram on one page**

```csharp
private void ExportToPageButton_Clicked(object sender, EventArgs e)
{
    try
    {
        // Fit diagram to page
        diagram.FitToPage();
        
        // Then export
        diagram.ExportDiagram();
        
        await DisplayAlert("Success", "Diagram exported", "OK");
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Export failed: {ex.Message}", "OK");
    }
}
```

**Example: Print entire diagram on one page**

```csharp
private void PrintToPageButton_Clicked(object sender, EventArgs e)
{
    try
    {
        diagram.FitToPage();
        diagram.Print();
        
        // Print dialog opens; user completes printing
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Print failed: {ex.Message}", "OK");
    }
}
```

---

## Platform Considerations

**Printing support varies by platform:**

| Platform | Support | Notes |
|----------|---------|-------|
| Windows | ✓ Full | Native print dialog |
| macOS | ✓ Full | Native print dialog |
| iOS | Partial | Limited by OS |
| Android | Partial | Limited by OS |

**Recommendation:** Test printing on target platforms. Check the API reference for your package version to confirm supported platforms.

---

## Best Practices

1. **Use FitToPage before export/print** – Ensures complete diagram visibility.
2. **Provide user feedback** – Show success/error messages after export/print.
3. **Use async operations** – Keep UI responsive during long export/print operations.
4. **Test on target platforms** – Print support varies; verify beforehand.
5. **Combine with Save** – Export and save both preserve diagrams.
6. **Document export format** – Let users know what format is being exported.
7. **Handle errors gracefully** – Catch and display export/print failures.

---

## Complete Export/Print Example

```csharp
public partial class DiagramViewer : ContentPage
{
    public DiagramViewer()
    {
        InitializeComponent();
    }

    // Export the diagram
    private async void ExportButton_Clicked(object sender, EventArgs e)
    {
        try
        {
            // Show loading indicator
            busyIndicator.IsRunning = true;
            
            // Optional: Fit diagram to page first
            diagram.FitToPage();
            
            // Export
            diagram.ExportDiagram();
            
            await DisplayAlert("Success", "Diagram exported successfully", "OK");
        }
        catch (OperationCanceledException)
        {
            // User cancelled
        }
        catch (Exception ex)
        {
            await DisplayAlert("Export Error", $"Failed to export: {ex.Message}", "OK");
        }
        finally
        {
            busyIndicator.IsRunning = false;
        }
    }

    // Print the diagram
    private async void PrintButton_Clicked(object sender, EventArgs e)
    {
        try
        {
            busyIndicator.IsRunning = true;
            
            // Optional: Fit diagram to page first
            diagram.FitToPage();
            
            // Print
            diagram.Print();
            
            // Print dialog opens; user completes interaction
        }
        catch (Exception ex)
        {
            await DisplayAlert("Print Error", $"Failed to print: {ex.Message}", "OK");
        }
        finally
        {
            busyIndicator.IsRunning = false;
        }
    }

    // Export and share
    private async void ShareButton_Clicked(object sender, EventArgs e)
    {
        try
        {
            busyIndicator.IsRunning = true;
            
            // Fit to page
            diagram.FitToPage();
            
            // Export
            diagram.ExportDiagram();
            
            // After export completes, get the file and share
            // (Implementation depends on platform and file location)
            
            await DisplayAlert("Shared", "Diagram exported and ready to share", "OK");
        }
        catch (Exception ex)
        {
            await DisplayAlert("Error", $"Share failed: {ex.Message}", "OK");
        }
        finally
        {
            busyIndicator.IsRunning = false;
        }
    }
}

// In XAML
<?xml version="1.0" encoding="utf-8" ?>
<ContentPage xmlns:diagram="clr-namespace:Syncfusion.Maui.Diagram;assembly=Syncfusion.Maui.Diagram"
             x:Class="DiagramApp.DiagramViewer"
             Title="Diagram Viewer">
    
    <VerticalStackLayout Padding="10" Spacing="10">
        <!-- Toolbar -->
        <HorizontalStackLayout Spacing="10">
            <Button Text="Export" Clicked="ExportButton_Clicked" />
            <Button Text="Print" Clicked="PrintButton_Clicked" />
            <Button Text="Share" Clicked="ShareButton_Clicked" />
        </HorizontalStackLayout>
        
        <!-- Diagram -->
        <diagram:SfDiagram x:Name="diagram" />
        
        <!-- Loading indicator -->
        <ActivityIndicator x:Name="busyIndicator" IsRunning="False" />
    </VerticalStackLayout>
</ContentPage>
```

---

## Troubleshooting

**Q: Print dialog doesn't appear**
- Check platform support in API reference
- Verify print functionality is implemented for your platform
- Test on different devices/OS versions

**Q: Export creates empty or blank file**
- Call `FitToPage()` before export
- Verify diagram has nodes and connectors
- Check write permissions to export location

**Q: Exported diagram is cut off or scaled incorrectly**
- Use `FitToPage()` before export
- Check export options configuration
- Verify target export size/resolution

**Q: Print on mobile doesn't work**
- Mobile print support is platform-limited
- Try exporting to PDF instead
- Test with system print dialog

