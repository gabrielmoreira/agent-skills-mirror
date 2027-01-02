## Bind one map to a padded Sprite2D or AnimatedSprite2D. Keep the node
## unrotated. Call tilt() whenever the angle changes. Use turn() to keep
## one or more attachment points on their exact painted pixels.
extends RefCounted

const TiltShader = preload("hinge.gdshader")

var material: ShaderMaterial
var table: Image
var size: Vector2i
var span: int
var row: int
var steps_per_degree: int


func _init(item: CanvasItem, steps: Texture2D, cell: Vector2i, divisions: int = 1) -> void:
    assert(steps.get_width() == maxi(cell.x, cell.y) and steps.get_height() % 2 == 1)
    assert(cell.x > 0 and cell.y > 0)
    size = cell
    table = steps.get_image()
    span = steps.get_height() >> 1
    assert(divisions in [1, 2, 4, 8] and span % divisions == 0)
    steps_per_degree = divisions
    row = span
    material = ShaderMaterial.new()
    material.shader = TiltShader
    material.set_shader_parameter("steps", steps)
    material.set_shader_parameter("cell", cell)
    material.set_shader_parameter("angle", 0)
    item.material = material


func tilt(degrees: float) -> void:
    var angle := clampi(roundi(degrees * steps_per_degree), -span, span)
    row = span + angle
    material.set_shader_parameter("angle", angle)


func turn(pixel: Vector2i) -> Vector2i:
    # Coordinates start at the top left of one padded cel before flipping.
    assert(Rect2i(Vector2i.ZERO, size).has_point(pixel))
    pixel.x += table.get_pixel(pixel.y, row).r8 - 128
    assert(pixel.x >= 0 and pixel.x < size.x)
    pixel.y += table.get_pixel(pixel.x, row).g8 - 128
    assert(pixel.y >= 0 and pixel.y < size.y)
    pixel.x += table.get_pixel(pixel.y, row).b8 - 128
    assert(pixel.x >= 0 and pixel.x < size.x)
    return pixel
