# Getting Started with the .NET MAUI Document Editor

This reference covers setup: prerequisites, the NuGet package, handler registration, adding the control, and opening a first document.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Step 1: Create a .NET MAUI project](#step-1-create-a-net-maui-project)
- [Step 2: Install the NuGet package](#step-2-install-the-nuget-package)
- [Step 3: Register the Syncfusion handler](#step-3-register-the-syncfusion-handler)
- [Step 4: Import the namespace](#step-4-import-the-namespace)
- [Step 5: Add the Document Editor](#step-5-add-the-document-editor)
- [Step 6: Open a document](#step-6-open-a-document)
- [Mac Catalyst entitlements](#mac-catalyst-entitlements)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Install the following before you start:

1. The .NET 10 SDK or later.
2. A .NET MAUI environment. Use one of these:
   - Visual Studio 2022 version 17.12 or later.
   - Visual Studio Code with the .NET MAUI workloads installed.
   - JetBrains Rider 2024.3 or later with the MAUI workloads installed.

Check that the MAUI workloads are installed before you create the project. The MAUI workload setup is described in the Microsoft .NET MAUI installation guide.

## Step 1: Create a .NET MAUI project

Pick the tool you use.

**Visual Studio:**

1. Go to **File > New > Project** and choose the **.NET MAUI App** template.
2. Name the project, choose a location, and click **Next**.
3. Select the .NET framework version and click **Create**.

**Visual Studio Code:**

1. Press `Ctrl+Shift+P`, type **.NET: New Project**, and press Enter.
2. Choose the **.NET MAUI App** template.
3. Select the project location, type the project name, and press Enter.
4. Choose **Create project**.

**JetBrains Rider:**

1. Go to **File > New Solution**, select **.NET (C#)**, and choose the **.NET MAUI App** template.
2. Enter the project name, solution name, and location.
3. Select the .NET framework version and click **Create**.

## Step 2: Install the NuGet package

Add the `Syncfusion.Maui.DocumentEditor` package to the project.

**Visual Studio or Rider:** right-click the project, choose **Manage NuGet Packages**, search for `Syncfusion.Maui.DocumentEditor`, and install the latest version.

**Command line:** open a terminal in the folder that contains the `.csproj` file and run:

```bash
dotnet add package Syncfusion.Maui.DocumentEditor
dotnet restore
```

Run `dotnet restore` after the install. It makes sure every dependency is resolved.

## Step 3: Register the Syncfusion handler

Register the Syncfusion core handler in `MauiProgram.cs`. The control does not render without it.

```csharp
// MauiProgram.cs
using Syncfusion.Maui.Core.Hosting;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .ConfigureSyncfusionCore();

        return builder.Build();
    }
}
```

## Step 4: Import the namespace

Add the namespace in XAML or C#.

XAML:

```xml
xmlns:editor="clr-namespace:Syncfusion.Maui.DocumentEditor;assembly=Syncfusion.Maui.DocumentEditor"
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;
```

## Step 5: Add the Document Editor

The control fills the space it is given and shows the built-in ribbon.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

SfDocumentEditor documentEditor = new SfDocumentEditor();
this.Content = documentEditor;
```

## Step 6: Open a document

Wait for the `EditorReady` event before you call any API method. The example below opens a Word document that you add to the project's `Resources/Raw` folder, so `FileSystem.OpenAppPackageFileAsync` can read it.

XAML:

```xml
<editor:SfDocumentEditor x:Name="documentEditor"
                         EditorReady="OnEditorReady" />
```

C#:

```csharp
using Syncfusion.Maui.DocumentEditor;

private async void OnEditorReady(object? sender, DocumentInitializedEventArgs e)
{
    using Stream stream = await FileSystem.OpenAppPackageFileAsync("GettingStarted.docx");
    await documentEditor.OpenDocumentAsync(stream, DocumentFormat.Docx, "GettingStarted.docx");
}
```

If you create the editor in C#, subscribe to the event before you add the control:

```csharp
documentEditor.EditorReady += OnEditorReady;
```

## Mac Catalyst entitlements

On Mac Catalyst, the app needs two entitlements to open, save, and print documents. Add them to `Platforms/MacCatalyst/Entitlements.plist`:

```xml
<key>com.apple.security.files.user-selected.read-write</key>
<true/>
<key>com.apple.security.print</key>
<true/>
```

Without these keys, the file picker and print dialog cannot complete their actions.

## Troubleshooting

**Problem: calls such as `OpenDocumentAsync` do nothing or throw before the document loads.**
Cause: the editor is not ready. The docs require the calls to start after `EditorReady`.
Fix: move the calls into the `EditorReady` handler, as shown in Step 6.

**Problem: a DOC or RTF file fails to open.**
Cause: these formats convert through the service set in `ServiceUrl`. The default address is for evaluation only.
Fix: host your own conversion service and set `ServiceUrl` to it. SFDT and TXT files open without a service.

**Problem: the handler error appears at startup, or the control does not render.**
Cause: `ConfigureSyncfusionCore()` is not called in `MauiProgram.cs`.
Fix: add `using Syncfusion.Maui.Core.Hosting;` and call `.ConfigureSyncfusionCore()` on the builder.

**Problem: on Mac Catalyst, the file picker, save, or print does nothing.**
Cause: the entitlements are missing from `Entitlements.plist`.
Fix: add the two entitlements listed in this reference and rebuild the app.

**Problem: `OpenAppPackageFileAsync` cannot find the file.**
Cause: the file is not packaged with the app, or the name does not match.
Fix: place the file in `Resources/Raw`, set its build action as the project template requires, and match the file name exactly.
