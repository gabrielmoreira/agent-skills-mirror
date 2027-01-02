## Read one or several stacked height tables from wet_pixels.eaves.Eaves.texture.
## Wind is horizontal travel in pixels per 32 vertical pixels.
extends RefCounted

var stops: Image
var pad: int
var limit: int
var stride: int


func _init(contact_sheet: Texture2D, width: int, maximum_wind := 16) -> void:
    stops = contact_sheet.get_image()
    pad = (stops.get_width() - width) >> 1
    limit = maximum_wind
    stride = 2 * limit + 1
    assert(stops.get_height() % stride == 0 and pad >= 0)
    assert(stops.get_width() == width + 2 * pad and limit >= 0 and limit <= 32)


static func drift(wind: int, y: int) -> int:
    return floori(float(wind * y + 16) / 32.0)


func ceiling(ray: int, wind: int, pose := 0) -> int:
    assert(absi(wind) <= limit and pose >= 0 and (pose+1) * stride <= stops.get_height())
    var x := pad + ray
    if x < 0 or x >= stops.get_width():
        return 65535
    var cell := stops.get_pixel(x, pose * stride + wind + limit)
    return cell.r8 + 256 * cell.g8


func strike(landing: Vector2i, wind: int, pose := 0) -> Vector2i:
    var ray := landing.x - drift(wind, landing.y)
    var y := mini(landing.y, ceiling(ray, wind, pose))
    return Vector2i(ray + drift(wind, y), y)
