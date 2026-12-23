# Citations in SfAIAssistView

`SfCitationViewer` shows the sources behind a response as a chip with source icons and a count. Tapping it opens a source list. The control adds this chip to responses that have sources.

## Table of Contents
- [Add Sources to a Response](#add-sources-to-a-response)
- [SourceInfo](#sourceinfo)
- [SfCitationViewer](#sfcitationviewer)
- [Handle Source Clicks](#handle-source-clicks)

---

## Add Sources to a Response

`AssistItem.Sources` is an `ObservableCollection<SourceInfo>`. It is empty by default. Add items and the response shows the chip.

### C#

```csharp
var response = new AssistItem
{
    Text = "Here is the answer.",
    IsRequested = false
};
response.Sources.Add(new SourceInfo
{
    Url = "https://learn.microsoft.com/dotnet/maui",
    Title = ".NET MAUI documentation"
});
AssistItems.Add(response);
```

When the response text has Markdown links, the control finds them and adds them to the count and list. They are not added to `AssistItem.Sources`.

---

## SourceInfo

`SourceInfo` is a bindable class.

| Property | Type | Default | Description |
|---|---|---|---|
| `Url` | `string` | `""` | Source address. The control reads the domain from it |
| `Title` | `string` | `""` | Display title. When empty, the domain is shown |

Changes to `Url` or `Title` refresh the chip.

---

## SfCitationViewer

You can also place the chip yourself, for example in a custom response template.

| Member | Type | Default | Description |
|---|---|---|---|
| `Sources` | `IList<SourceInfo>` | empty `ObservableCollection` | Sources shown by the chip. Setting `null` gives an empty collection |
| `SourcePreviewView` | `View` | control-owned | Read-only (the setter is internal) |
| `Clicked` | `EventHandler<SourceClickedEventArgs>` | – | A chip or source item was tapped |
| `Closed` | `EventHandler` | – | The source panel close button was tapped |

### XAML

```xaml
<syncfusion:SfCitationViewer Sources="{Binding Sources}" />
```

### C#

```csharp
var viewer = new SfCitationViewer
{
    Sources = new ObservableCollection<SourceInfo>
    {
        new SourceInfo { Url = "https://example.com/report", Title = "Report" }
    }
};
```

Use an `ObservableCollection<SourceInfo>` for automatic updates. A plain `List<SourceInfo>` needs a new assignment after changes.

---

## Handle Source Clicks

`SourceClickedEventArgs.Source` is a `SourceInfo?`. It is `null` when the user taps the chip. It holds the source when the user taps an item in the list.

```csharp
viewer.Clicked += async (s, e) =>
{
    if (e.Source != null && Uri.TryCreate(e.Source.Url, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
    {
        await Launcher.OpenAsync(uri);
    }
};

viewer.Closed += (s, e) => Debug.WriteLine("Source panel closed");
```

> **Notes**
> - Check the URL scheme before you open it. Source URLs can come from model output.
> - `SfAIAssistView` has no event for clicks on the built-in chip. Use a custom response template with your own `SfCitationViewer` to handle `Clicked`.
