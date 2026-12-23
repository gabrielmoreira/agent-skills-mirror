# Save and Load in .NET MAUI Diagram

## Table of Contents
- [Overview](#overview)
- [Serialization Methods](#serialization-methods)
- [What Gets Saved](#what-gets-saved)
- [Saving Diagrams](#saving-diagrams)
- [Loading Diagrams](#loading-diagrams)
- [Persistence Patterns](#persistence-patterns)
- [Error Handling](#error-handling)

---

## Overview

Diagram serialization preserves the complete state of a diagram (nodes, connectors, ports, annotations, styling) to JSON format. This enables:
- Saving user work between sessions
- Sharing diagram definitions
- Version control of diagram files
- Database storage
- Undo/redo functionality

---

## Serialization Methods

The `SfDiagram` control provides two methods for JSON serialization:

| Method | Purpose |
|--------|---------|
| `SaveDiagram()` | Converts diagram to JSON string |
| `LoadDiagram(string json)` | Restores diagram from JSON |

**API note:** Verify the exact return type and parameter for your package version by checking the [API reference](https://help.syncfusion.com/cr/maui/Syncfusion.Maui.Diagram.SfDiagram.html).

---

## What Gets Saved

The serialized JSON includes:

- **Nodes**
  - Position (OffsetX, OffsetY)
  - Dimensions (Width, Height)
  - Rotation (RotationAngle)
  - Shape definition (BasicShape or FlowShape)
  - Styling (ShapeStyle)
  - Ports (PointPort with positions)
  - Annotations (ShapeAnnotation with text and styling)

- **Connectors**
  - Source and target nodes/ports
  - Connector type (Straight, Orthogonal)
  - Decorators (SourceDecorator, TargetDecorator)
  - Styling (ShapeStyle)
  - Annotations (PathAnnotation)

- **Visual Styling**
  - Colors, strokes, opacity
  - Text styles (font, size, color)
  - Dash patterns

---

## Saving Diagrams

Save a diagram using `SaveDiagram()`:

```csharp
// Save diagram to string
string serializedData = diagram.SaveDiagram();
```

**Typical usage – save on button click:**

```csharp
private void SaveButton_Clicked(object sender, EventArgs e)
{
    try
    {
        string diagramJson = diagram.SaveDiagram();
        
        // Save to file, database, or cloud storage
        // Example: Save to app data folder
        string filePath = Path.Combine(FileSystem.AppDataDirectory, "diagram.json");
        File.WriteAllText(filePath, diagramJson);
        
        await DisplayAlert("Success", "Diagram saved successfully", "OK");
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Failed to save: {ex.Message}", "OK");
    }
}
```

**Save to file with timestamp:**

```csharp
private void SaveButton_Clicked(object sender, EventArgs e)
{
    string diagramJson = diagram.SaveDiagram();
    
    string timestamp = DateTime.Now.ToString("yyyy-MM-dd_HH-mm-ss");
    string filename = $"diagram_{timestamp}.json";
    string filePath = Path.Combine(FileSystem.AppDataDirectory, filename);
    
    File.WriteAllText(filePath, diagramJson);
}
```

---

## Loading Diagrams

Load a previously saved diagram using `LoadDiagram()`:

```csharp
// Load diagram from JSON string
string diagramJson = /* load from file or database */;
await diagram.LoadDiagram(diagramJson);
```

**Typical usage – load on page appearance:**

```csharp
protected override async void OnAppearing()
{
    base.OnAppearing();

    try
    {
        string filePath = Path.Combine(FileSystem.AppDataDirectory, "diagram.json");
        
        if (File.Exists(filePath))
        {
            string diagramJson = File.ReadAllText(filePath);
            await diagram.LoadDiagram(diagramJson);
        }
        else
        {
            // First time – empty diagram
            diagram.Nodes.Clear();
            diagram.Connectors.Clear();
        }
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Failed to load: {ex.Message}", "OK");
    }
}
```

**Load from cloud storage:**

```csharp
private async Task LoadFromCloudAsync()
{
    try
    {
        // Example: Load from HTTP endpoint
        using (var client = new HttpClient())
        {
            string url = "https://api.example.com/diagrams/mydiagram.json";
            string diagramJson = await client.GetStringAsync(url);
            await diagram.LoadDiagram(diagramJson);
        }
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Failed to load from cloud: {ex.Message}", "OK");
    }
}
```

---

## Persistence Patterns

### Pattern 1: Auto-Save on Changes

Auto-save diagram changes to storage:

```csharp
public partial class MainPage : ContentPage
{
    private string _diagramFilePath;

    public MainPage()
    {
        InitializeComponent();
        _diagramFilePath = Path.Combine(FileSystem.AppDataDirectory, "autosave.json");
        
        // Wire up events to auto-save
        diagram.Nodes.CollectionChanged += (s, e) => AutoSaveDiagram();
        diagram.Connectors.CollectionChanged += (s, e) => AutoSaveDiagram();
    }

    private void AutoSaveDiagram()
    {
        try
        {
            string json = diagram.SaveDiagram();
            File.WriteAllText(_diagramFilePath, json);
            
            // Optional: Show brief notification
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                await DisplayAlert("Auto-saved", "Diagram saved", "OK");
            });
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"Auto-save failed: {ex.Message}");
        }
    }
}
```

### Pattern 2: Versioned Saves

Keep multiple diagram versions:

```csharp
private void SaveVersionedDiagram(string diagramName)
{
    string json = diagram.SaveDiagram();
    string version = DateTime.Now.ToString("yyyy-MM-dd_HH-mm-ss");
    string filename = $"{diagramName}_{version}.json";
    string filePath = Path.Combine(FileSystem.AppDataDirectory, "versions", filename);
    
    Directory.CreateDirectory(Path.GetDirectoryName(filePath));
    File.WriteAllText(filePath, json);
}
```

### Pattern 3: Undo/Redo with Save Points

Maintain save points for undo/redo:

```csharp
private Stack<string> _undoStack = new();
private Stack<string> _redoStack = new();

private void CreateSavePoint()
{
    string currentState = diagram.SaveDiagram();
    _undoStack.Push(currentState);
    _redoStack.Clear();
}

private async void Undo()
{
    if (_undoStack.Count > 0)
    {
        string currentState = diagram.SaveDiagram();
        _redoStack.Push(currentState);
        
        string previousState = _undoStack.Pop();
        await diagram.LoadDiagram(previousState);
    }
}

private async void Redo()
{
    if (_redoStack.Count > 0)
    {
        string currentState = diagram.SaveDiagram();
        _undoStack.Push(currentState);
        
        string nextState = _redoStack.Pop();
        await diagram.LoadDiagram(nextState);
    }
}
```

### Pattern 4: Clear and Reset

Clear diagram and start fresh:

```csharp
private void ClearDiagram()
{
    diagram.Nodes.Clear();
    diagram.Connectors.Clear();
}

private async void ResetToSavedDiagram()
{
    string filePath = Path.Combine(FileSystem.AppDataDirectory, "diagram.json");
    
    if (File.Exists(filePath))
    {
        string diagramJson = File.ReadAllText(filePath);
        ClearDiagram();
        await diagram.LoadDiagram(diagramJson);
    }
}
```

---

## Error Handling

Handle save/load errors gracefully:

```csharp
private async Task SafeSaveDiagram()
{
    try
    {
        string json = diagram.SaveDiagram();
        
        // Validate JSON is not empty
        if (string.IsNullOrWhiteSpace(json))
        {
            throw new InvalidOperationException("Diagram serialization returned empty JSON");
        }
        
        string filePath = Path.Combine(FileSystem.AppDataDirectory, "diagram.json");
        File.WriteAllText(filePath, json);
        
        await DisplayAlert("Success", "Saved", "OK");
    }
    catch (IOException ioEx)
    {
        await DisplayAlert("File Error", $"Cannot write file: {ioEx.Message}", "OK");
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Save failed: {ex.Message}", "OK");
    }
}

private async Task SafeLoadDiagram()
{
    try
    {
        string filePath = Path.Combine(FileSystem.AppDataDirectory, "diagram.json");
        
        if (!File.Exists(filePath))
        {
            // No saved diagram – start fresh
            return;
        }
        
        string json = File.ReadAllText(filePath);
        
        // Validate JSON format
        if (string.IsNullOrWhiteSpace(json))
        {
            throw new InvalidOperationException("Diagram file is empty");
        }
        
        diagram.Nodes.Clear();
        diagram.Connectors.Clear();
        
        await diagram.LoadDiagram(json);
    }
    catch (JsonException jsonEx)
    {
        await DisplayAlert("Format Error", $"Invalid diagram format: {jsonEx.Message}", "OK");
    }
    catch (IOException ioEx)
    {
        await DisplayAlert("File Error", $"Cannot read file: {ioEx.Message}", "OK");
    }
    catch (Exception ex)
    {
        await DisplayAlert("Error", $"Load failed: {ex.Message}", "OK");
    }
}
```

---

## Best Practices

1. **Always use try-catch** – File I/O and serialization can fail.
2. **Clear before loading** – Call `Nodes.Clear()` and `Connectors.Clear()` before `LoadDiagram()`.
3. **Validate JSON** – Check for empty or corrupted serialized data.
4. **Use unique filenames** – Include timestamps or versions for multiple saves.
5. **Handle async properly** – Use `await` with `LoadDiagram()`.
6. **Test round-trip** – Verify save-then-load produces same diagram.
7. **Backup before overwrite** – Keep previous version before saving new one.
8. **Monitor file size** – Large diagrams produce large JSON files.

---

## Example: Complete Save/Load Application

```csharp
public partial class DiagramEditor : ContentPage
{
    private string _currentFilePath;

    public DiagramEditor()
    {
        InitializeComponent();
        _currentFilePath = Path.Combine(FileSystem.AppDataDirectory, "current-diagram.json");
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await LoadLastDiagram();
    }

    private async Task LoadLastDiagram()
    {
        if (File.Exists(_currentFilePath))
        {
            try
            {
                string json = File.ReadAllText(_currentFilePath);
                diagram.Nodes.Clear();
                diagram.Connectors.Clear();
                await diagram.LoadDiagram(json);
                
                Title = "Diagram Editor - Loaded";
            }
            catch (Exception ex)
            {
                await DisplayAlert("Error", $"Cannot load diagram: {ex.Message}", "OK");
            }
        }
    }

    private void SaveButton_Clicked(object sender, EventArgs e)
    {
        try
        {
            string json = diagram.SaveDiagram();
            File.WriteAllText(_currentFilePath, json);
            
            Title = "Diagram Editor - Saved";
        }
        catch (Exception ex)
        {
            DisplayAlert("Error", $"Cannot save diagram: {ex.Message}", "OK");
        }
    }

    private void SaveAsButton_Clicked(object sender, EventArgs e)
    {
        try
        {
            string timestamp = DateTime.Now.ToString("yyyy-MM-dd_HH-mm-ss");
            string filename = $"diagram_{timestamp}.json";
            string filePath = Path.Combine(FileSystem.AppDataDirectory, "backups", filename);
            
            Directory.CreateDirectory(Path.GetDirectoryName(filePath));
            
            string json = diagram.SaveDiagram();
            File.WriteAllText(filePath, json);
            
            DisplayAlert("Success", $"Saved as {filename}", "OK");
        }
        catch (Exception ex)
        {
            DisplayAlert("Error", $"Cannot save: {ex.Message}", "OK");
        }
    }

    private void ClearButton_Clicked(object sender, EventArgs e)
    {
        diagram.Nodes.Clear();
        diagram.Connectors.Clear();
        Title = "Diagram Editor - New";
    }
}
```

