## One lamp response per material, in native coordinates. Works on static sprites
## or an atlas whose cells have the same size as a single response plane.
extends RefCounted

const Light = preload("catchlight.gdshader")


static func bind_inks(item: CanvasItem, field: Texture2D, keys: Texture2D,
        spacing := Vector2i.ONE) -> ShaderMaterial:
    assert(field.get_height() % 4 == 0, "Export four RGB pages using wet_pixels.catchlight.pack")
    assert(keys.get_height() == 26 and keys.get_width() <= 4096,
        "Expected sorted original colours and 25 lighting levels")
    assert(spacing.x >= 1 and spacing.x <= 32 and spacing.y >= 1 and spacing.y <= 32)
    var tone := ShaderMaterial.new()
    tone.shader = Light
    tone.set_shader_parameter("responses", field)
    tone.set_shader_parameter("keys", keys)
    tone.set_shader_parameter("spacing", spacing)
    item.material = tone
    return tone


static func aim(item: CanvasItem, lamp: Vector2i, strength := 256) -> void:
    var tone := item.material as ShaderMaterial
    assert(tone and tone.shader == Light, "Bind the inks before aiming the lamp")
    tone.set_shader_parameter("lamp", lamp)
    tone.set_shader_parameter("strength", clampi(strength, 0, 512))
