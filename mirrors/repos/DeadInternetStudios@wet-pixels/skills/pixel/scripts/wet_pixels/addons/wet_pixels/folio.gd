## Read a WPFOLIO1 bank using FileAccess. Decode the PNG bytes where they are used.
extends RefCounted

const MAGIC := "WPFOLIO1"
const HEADER_SIZE := 16
const PNG_HEADER_SIZE := 33
const MAX_DIMENSION := 8192
const MAX_PNG := 100 * 1024 * 1024
const MAX_INDEX := 64 * 1024 * 1024
const MAX_SIZE := 9007199254740991
# The PNG signature and IHDR length and tag, as read by decode_u64.
const PNG_SIGNATURE := 0x0a1a0a0d474e5089
const PNG_IHDR := 0x524448490d000000

var entries: Array[Dictionary]:
    get:
        return _entries.duplicate(true)

var _file: FileAccess
var _entries: Array[Dictionary] = []


## Open a bank and validate its index without reading any PNG payloads.
func open(path: String) -> Error:
    close()
    var file := FileAccess.open(path, FileAccess.READ)
    if file == null:
        var error := FileAccess.get_open_error()
        push_error("Could not open Wet Pixels folio %s (%s)." % [path, error_string(error)])
        return error

    var size := file.get_length()
    if size < HEADER_SIZE or size > MAX_SIZE:
        return _corrupt("invalid file size")
    if file.get_buffer(8).get_string_from_ascii() != MAGIC:
        return _corrupt("invalid signature")
    var index_offset := file.get_64()
    if index_offset < HEADER_SIZE or index_offset > size:
        return _corrupt("invalid index offset")
    var index_size := size - index_offset
    if index_size < 2 or index_size > MAX_INDEX:
        return _corrupt("invalid index size")

    file.seek(index_offset)
    var data := file.get_buffer(index_size)
    if data.size() != index_size:
        return _corrupt("truncated index")
    var source := data.get_string_from_utf8()
    if source.to_utf8_buffer() != data:
        return _corrupt("invalid index UTF-8")
    var parser := JSON.new()
    if parser.parse(source) != OK or not parser.data is Array:
        return _corrupt("invalid index JSON")

    var ordered: Array[Dictionary] = []
    var keys := {}
    var ranges := {}
    var next_offset := HEADER_SIZE
    for row: Variant in parser.data:
        if not row is Dictionary or not row.get("meta") is Dictionary:
            return _corrupt("invalid index entry")
        var entry: Dictionary = row
        var key: Variant = entry.get("key")
        if not key is String or key.is_empty() or key.to_utf8_buffer().has(0) or keys.has(key):
            return _corrupt("invalid or duplicate key")
        var width := _integer(entry.get("width"), 1, MAX_DIMENSION)
        var height := _integer(entry.get("height"), 1, MAX_DIMENSION)
        if width < 0 or height < 0:
            return _corrupt("invalid PNG dimensions for %s" % key)
        var offset := _integer(entry.get("offset"), HEADER_SIZE, index_offset)
        if offset < 0:
            return _corrupt("invalid PNG offset for %s" % key)
        var length := _integer(entry.get("length"), PNG_HEADER_SIZE, mini(MAX_PNG, index_offset - offset))
        if length < 0:
            return _corrupt("invalid PNG length for %s" % key)

        var shape := Vector3i(length, width, height)
        if offset == next_offset:
            ranges[offset] = shape
            next_offset += length
        elif not ranges.has(offset) or ranges[offset] != shape:
            return _corrupt("invalid shared PNG range for %s" % key)
        entry["width"] = width
        entry["height"] = height
        entry["offset"] = offset
        entry["length"] = length
        keys[key] = true
        ordered.append(entry)
    if next_offset != index_offset:
        return _corrupt("index does not cover the PNG data")

    _entries = ordered
    _file = file
    return OK


## Fetch the encoded PNG for an entry. Return an empty buffer on error.
func read_png(index: int) -> PackedByteArray:
    if _file == null or index < 0 or index >= _entries.size():
        push_error("Wet Pixels folio entry %d is unavailable." % index)
        return PackedByteArray()
    var entry := _entries[index]
    var length: int = entry["length"]
    _file.seek(entry["offset"])
    var data := _file.get_buffer(length)
    if data.size() != length:
        _corrupt("truncated PNG for %s" % entry["key"])
        return PackedByteArray()
    if (
        data.decode_u64(0) != PNG_SIGNATURE
        or data.decode_u64(8) != PNG_IHDR
        or _png_integer(data, 16) != entry["width"]
        or _png_integer(data, 20) != entry["height"]
    ):
        _corrupt("invalid PNG header for %s" % entry["key"])
        return PackedByteArray()
    return data


func close() -> void:
    if _file != null:
        _file.close()
        _file = null
    _entries.clear()


static func _corrupt(reason: String) -> Error:
    push_error("Invalid Wet Pixels folio (%s)." % reason)
    return ERR_FILE_CORRUPT


static func _integer(value: Variant, minimum: int, maximum: int) -> int:
    if not value is int and not (value is float and is_finite(value) and floorf(value) == value):
        return -1
    if value < minimum or value > maximum:
        return -1
    return int(value)


static func _png_integer(data: PackedByteArray, offset: int) -> int:
    return (data[offset] << 24) | (data[offset + 1] << 16) | (data[offset + 2] << 8) | data[offset + 3]
