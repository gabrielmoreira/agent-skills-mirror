## Bind a native-size opaque street to live viewports and hand-painted sprites.
## Each plate needs binary coverage and a matching ground line.
extends RefCounted

const Surface = preload("pavement.gdshader")
const Planes := [&"far_plate", &"middle_plate", &"near_plate"]

var material := ShaderMaterial.new()
var size: Vector2i
var count: int


func _init(street: Sprite2D, water: Texture2D, pins: Texture2D, plates: Array,
        sky := Vector3i(23, 50, 74)) -> void:
    size = Vector2i(street.texture.get_size())
    count = plates.size()
    assert(count >= 1 and count <= 3, "Use one to three planes, back to front")
    assert(Vector2i(water.get_size()) == size, "Paint the whole surface map")
    material.shader = Surface
    material.set_shader_parameter("surface", water)
    material.set_shader_parameter("sky", sky)
    register_feet(pins)
    for i: int in count:
        var plate: Texture2D = plates[i]
        assert(Vector2i(plate.get_size()) == size, "Register plates at stage size")
        material.set_shader_parameter(Planes[i], plate)
    street.material = material


func register_feet(pins: Texture2D) -> void:
    assert(Vector2i(pins.get_size()) == Vector2i(size.x, count), "One ground line per plate")
    material.set_shader_parameter("contacts", pins)


func disturb(ripples: Texture2D = null) -> void:
    assert(not ripples or Vector2i(ripples.get_size()) == size, "Use full-stage ripples")
    material.set_shader_parameter("ripples", ripples)
    material.set_shader_parameter("use_ripples", ripples != null)


func soak(wet: int) -> void:
    material.set_shader_parameter("wet", clampi(wet, 0, 256))
