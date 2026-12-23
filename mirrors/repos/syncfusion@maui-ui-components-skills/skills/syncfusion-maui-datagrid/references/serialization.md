# Serialization and Deserialization

`SfDataGrid` saves and restores its settings with `DataContractSerializer`. By default it serializes: columns, sorting, grouping, caption summaries, group summaries, table summaries, stacked headers, `DetailsViewDefinition`, and unbound rows.

## Table of Contents
- [Serialize](#serialize)
- [Deserialize](#deserialize)
- [Options](#options)
- [Custom Column Serialization](#custom-column-serialization)
- [Template Column Content](#template-column-content)
- [Gotchas](#gotchas)

## Serialize

```csharp
string localPath = Path.Combine(FileSystem.AppDataDirectory, "DataGrid.xml");
using (var file = File.Create(localPath))
{
    dataGrid.Serialize(file);
}
```

Any `Stream` works (e.g. `new FileStream("DataGrid", FileMode.Create, FileAccess.Write)`).

## Deserialize

```csharp
using (var file = File.Open(localPath, FileMode.Open))
{
    dataGrid.Deserialize(file);
}
```

## Options

All options default to enabled. Pass `DataGridSerializationOptions` / `DataGridDeserializationOptions` and set the ones to skip to `false`.

| Feature | Serialize option | Deserialize option |
|---|---|---|
| Sorting | `SerializeSorting` | `DeserializeSorting` |
| Grouping | `SerializeGrouping` | `DeserializeGrouping` |
| Columns | `SerializeColumns` | `DeserializeColumns` |
| Caption summary | `SerializeCaptionSummary` | `DeserializeCaptionSummary` |
| Group summaries | `SerializeGroupSummaries` | `DeserializeGroupSummaries` |
| Table summaries | `SerializeTableSummaries` | `DeserializeTableSummaries` |
| Stacked headers | `SerializeStackedHeaders` | `DeserializeStackedHeaders` |
| Details view | `SerializeDetailsViewDefinition` | `DeserializeDetailsViewDefinition` |
| Unbound rows | `SerializeUnboundRows` | `DeserializeUnboundRows` |

```csharp
using (var file = File.Create(localPath))
{
    var options = new DataGridSerializationOptions();
    options.SerializeSorting = false;
    options.SerializeGrouping = false;
    dataGrid.Serialize(file, options);
}

using (var file = File.Open(localPath, FileMode.Open))
{
    var options = new DataGridDeserializationOptions();
    options.DeserializeSorting = false;
    options.DeserializeGrouping = false;
    dataGrid.Deserialize(file, options);
}
```

## Custom Column Serialization

Unknown column types serialize as `DataGridTextColumn`. To persist a custom column (e.g. `TextImageColumn`), derive from `DataGridSerializationController` and assign it to `SfDataGrid.SerializationController`.

1. Create a serializable type:

```csharp
[DataContract(Name = "SerializableCustomGridColumn")]
public class SerializableCustomGridColumn : SerializableDataGridColumn
{
    [DataMember]
    public string TextMappingName { get; set; }
}
```

2. Override the controller virtual methods:

```csharp
dataGrid.SerializationController = new SerializationControllerExt(dataGrid);

public class SerializationControllerExt : DataGridSerializationController
{
    public SerializationControllerExt(SfDataGrid dataGrid) : base(dataGrid) { }

    // Serialization: pick the serializable type
    protected override SerializableDataGridColumn GetSerializableColumn(DataGridColumn column)
    {
        if (column is TextImageColumn)
            return new SerializableCustomGridColumn();
        return base.GetSerializableColumn(column);
    }

    // Serialization: store custom properties
    protected override void StoreColumnProperties(DataGridColumn column, SerializableDataGridColumn serializableColumn)
    {
        base.StoreColumnProperties(column, serializableColumn);
        if (column is TextImageColumn textImageColumn && serializableColumn is SerializableCustomGridColumn customColumn)
            customColumn.TextMappingName = textImageColumn.MappingName;
    }

    // Register the type with the serializer
    public override Type[] KnownTypes()
    {
        var types = base.KnownTypes().ToList();
        types.Add(typeof(SerializableCustomGridColumn));
        return types.ToArray();
    }

    // Deserialization: create the column
    protected override DataGridColumn GetColumn(SerializableDataGridColumn serializableColumn)
    {
        if (serializableColumn is SerializableCustomGridColumn)
            return new TextImageColumn();
        return base.GetColumn(serializableColumn);
    }

    // Deserialization: restore custom properties
    protected override void RestoreColumnProperties(SerializableDataGridColumn serializableColumn, DataGridColumn column)
    {
        base.RestoreColumnProperties(serializableColumn, column);
        if (column is TextImageColumn textImageColumn && serializableColumn is SerializableCustomGridColumn customColumn)
            textImageColumn.MappingName = customColumn.TextMappingName;
    }
}
```

The custom column sets its internal `CellType` (via reflection on `DataGridColumn.CellType`, e.g. `"TextImage"`) in its constructor and can override `SetConverterForDisplayBinding`.

## Template Column Content

Templates (`DataTemplate`, `ControlTemplate`) cannot be serialized to XML. Rebuild them in `RestoreColumnProperties` from page resources:

```csharp
this.dataGrid.SerializationController = new SerializationControllerExt(this.dataGrid, Resources);

public class SerializationControllerExt : DataGridSerializationController
{
    private readonly ResourceDictionary _pageResources;

    public SerializationControllerExt(SfDataGrid grid, ResourceDictionary pageResources) : base(grid)
    {
        _pageResources = pageResources;
    }

    protected override void RestoreColumnProperties(SerializableDataGridColumn serializableColumn, DataGridColumn column)
    {
        base.RestoreColumnProperties(serializableColumn, column);
        if (column is DataGridTemplateColumn templateColumn &&
            string.Equals(templateColumn.MappingName, "Name", StringComparison.Ordinal))
        {
            if (_pageResources != null &&
                _pageResources.TryGetValue("cellTemplate", out var template) &&
                template is DataTemplate dataTemplate)
            {
                templateColumn.CellTemplate = dataTemplate;
            }
        }
    }
}
```

## Gotchas

- Source typo fixed: the unbound-rows deserialize option is `DeserializeUnboundRows` (source sample wrote `DeserializeUnBoundRows`).
- Template content is never serialized; always restore it in code.
