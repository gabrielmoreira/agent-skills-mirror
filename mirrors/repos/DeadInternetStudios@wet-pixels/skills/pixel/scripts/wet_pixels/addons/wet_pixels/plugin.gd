@tool
extends EditorPlugin

const Marks = preload("registration.gd")
const MENU := "Wet Pixels — toggle registration marks"
var _sprite: AnimatedSprite2D
var _enabled := true


func _enter_tree() -> void:
    set_force_draw_over_forwarding_enabled()
    add_tool_menu_item(MENU, _toggle)
    EditorInterface.get_selection().selection_changed.connect(_selection_changed)
    _selection_changed()


func _exit_tree() -> void:
    remove_tool_menu_item(MENU)
    EditorInterface.get_selection().selection_changed.disconnect(_selection_changed)
    _watch(null)


func _toggle() -> void:
    _enabled = not _enabled
    update_overlays()


func _watch(item: AnimatedSprite2D) -> void:
    if is_instance_valid(_sprite) and _sprite.frame_changed.is_connected(_changed):
        _sprite.frame_changed.disconnect(_changed)
        _sprite.animation_changed.disconnect(_changed)
    _sprite = item
    if is_instance_valid(_sprite):
        _sprite.frame_changed.connect(_changed)
        _sprite.animation_changed.connect(_changed)
    _changed()


func _changed() -> void:
    update_overlays()


func _selection_changed() -> void:
    var items := EditorInterface.get_selection().get_selected_nodes()
    _watch(items[0] if items.size() == 1 and Marks.accepts(items[0]) else null)


func _forward_canvas_force_draw_over_viewport(view: Control) -> void:
    if not _enabled or not is_instance_valid(_sprite) or not _sprite.is_visible_in_tree():
        return
    var data := Marks.current(_sprite)
    if data.is_empty():
        return
    var xf := _sprite.get_global_transform_with_canvas()
    var gold := Color("#ffd569")
    var mint := Color("#70f8c5")
    var ink := Color("#15182d")
    for box: Rect2 in data.boxes.values():
        var path := PackedVector2Array([box.position, Vector2(box.end.x, box.position.y),
            box.end, Vector2(box.position.x, box.end.y), box.position])
        view.draw_polyline(xf * path, Color("#ff8b79"), 1.5)
    var font := view.get_theme_default_font()
    var label_size := roundi(11 * EditorInterface.get_editor_scale())
    for group in ["sockets", "contacts"]:
        for name: String in data[group]:
            if group == "sockets" and data.contacts.has(name):
                continue
            var point: Vector2 = xf * (data[group][name] + Vector2(0.5, 0.5))
            var color := gold if group == "contacts" else mint
            view.draw_circle(point, 4.0, ink)
            view.draw_circle(point, 2.5, color)
            if xf.x.length() >= 3.0:
                var pen := point + Vector2(6, -4)
                view.draw_string_outline(font, pen, name, HORIZONTAL_ALIGNMENT_LEFT, -1, label_size, 3, ink)
                view.draw_string(font, pen, name, HORIZONTAL_ALIGNMENT_LEFT, -1, label_size, color)
