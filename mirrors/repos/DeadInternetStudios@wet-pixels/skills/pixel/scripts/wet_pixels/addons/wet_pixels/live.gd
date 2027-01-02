## Local preview only. Python owns the temporary project and publishes complete generations.
extends Node

const Stage = preload("stage.gd")
var stage: Stage
var generation := -1
var _displayed := -1
var _next := 0
var _message := Label.new()


func _ready() -> void:
    var overlay := CanvasLayer.new()
    add_child(overlay)
    overlay.add_child(_message)
    _message.mouse_filter = Control.MOUSE_FILTER_IGNORE
    _message.add_theme_font_size_override("font_size",9)
    _message.add_theme_color_override("font_color",Color("fff1d2"))
    _message.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    var style := StyleBoxFlat.new()
    style.bg_color = Color("300d25ed")
    style.set_content_margin_all(3.)
    _message.add_theme_stylebox_override("normal",style)
    _message.hide()
    _poll()


func _process(_delta: float) -> void:
    var now := Time.get_ticks_msec()
    if now >= _next:
        _next = now + 100
        _poll()


func _notice(reason: String) -> void:
    _message.size = get_viewport().get_visible_rect().size
    _message.max_lines_visible = maxi(1,int((_message.size.y-6.)/13.))
    _message.text = reason
    _message.visible = not reason.is_empty()
    if _message.visible:
        _message.size.y = minf(_message.size.y, _message.get_minimum_size().y)


func _read(path: String) -> Dictionary:
    if not FileAccess.file_exists(path): return {}
    var json := JSON.new()
    if json.parse(FileAccess.get_file_as_string(path)) != OK or not json.data is Dictionary:
        return {}
    return json.data


func _poll() -> void:
    var current := _read("res://live.json")
    if not current.has("generation") or int(current.generation) <= generation: return
    generation = int(current.generation)
    var error := str(current.error) if current.get("error") != null else ""
    if error.is_empty():
        error = _load_generation("res://" + str(current.folder))
    _notice(error)
    if error.is_empty(): _displayed = generation
    _acknowledge(generation,error.is_empty())


func _acknowledge(number: int, good: bool) -> void:
    await RenderingServer.frame_post_draw
    if number != generation: return
    var name := "res://shown.txt" if good else "res://error.txt"
    var file := FileAccess.open(name,FileAccess.WRITE)
    if file: file.store_string(str(number))


func _load_generation(folder: String) -> String:
    if folder != "res://g%04d" % generation: return "Unexpected live folder"
    var data := _read(folder.path_join("stage.json"))
    if data.get("schema") != 1 or not data.has_all(["atlas","surfaces","size","cycle_ms","keys"]):
        return "Could not read the new stage"
    var maps := {"paint":Image.FORMAT_RGBA8, "slope":Image.FORMAT_RGB8, "response":Image.FORMAT_RGB8}
    if data.has("pages"): maps.ident = Image.FORMAT_RGBA8
    if data.has("vfx_bank"): maps.vfx = Image.FORMAT_RGBA8
    if data.has("tone"):
        maps.tone = Image.FORMAT_RGBA8
        maps.ramps = Image.FORMAT_RGBA8
    for face: Dictionary in data.surfaces:
        if face.has("score") and (not maps.has("ident") or face.score.get("schema") != 1):
            return "Unsupported score for " + str(face.name)
    var decoded := {}
    for key: String in maps:
        var path := folder.path_join(key+".png")
        if not FileAccess.file_exists(path): return "Missing "+key+".png"
        var image := Image.load_from_file(ProjectSettings.globalize_path(path))
        if not image or image.is_empty(): return "Could not decode "+key+".png"
        var size := Vector2i(data.atlas[0],data.atlas[1])
        if key == "ramps": size = Vector2i(16,data.tone.count)
        if key == "vfx": size = Vector2i(data.vfx_bank.size[0],data.vfx_bank.size[1])
        if key != "ident" and image.get_size() != size:
            return "Wrong dimensions for "+key+".png"
        if image.get_format() != maps[key]: image.convert(maps[key])
        decoded[key] = image
    # Nothing above here can change the last good picture.
    var first := not is_instance_valid(stage)
    if first: stage = Stage.new()
    for key: String in decoded:
        var texture: ImageTexture = stage.get(key)
        var image: Image = decoded[key]
        if not texture:
            stage.set(key,ImageTexture.create_from_image(image))
        elif Vector2i(texture.get_size()) == image.get_size():
            texture.update(image)
        else:
            texture.set_image(image)
    for key in ["ident","tone","ramps","vfx"]:
        if not maps.has(key): stage.set(key,null)
    get_window().content_scale_size = Vector2i(data.size[0],data.size[1])
    if first:
        stage.recipe = data
        for key in ["hour","rain","snow","wet","cover","wind","mist","bounce","shadows","reflections"]:
            stage.set(key,data[key])
        var start := _read("res://start.json")
        stage.view = start.view if start.get("view") != null else data.view
        add_child(stage)
        if start.get("at") != null:
            stage.playing = false
            stage.wet_pixels_seek(int(start.at))
    elif not stage.reload(data):
        return "Could not reload the new recipe"
    return ""


func _input(event: InputEvent) -> void:
    if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_R:
        var file := FileAccess.open("res://reload.request",FileAccess.WRITE)
        if file: file.store_string(str(generation))
        get_viewport().set_input_as_handled()
    if stage and event is InputEventMouseButton and event.pressed and not event.shift_pressed:
        if event.button_index != MOUSE_BUTTON_LEFT: return
        var info := stage.explain(event.position)
        if info.is_empty(): return
        info.screen = [floori(event.position.x), floori(event.position.y)]
        info.ms = roundi(stage._ms)
        info.generation = _displayed
        var target := ProjectSettings.globalize_path("res://pick.json")
        var pending := FileAccess.open(target + ".tmp",FileAccess.WRITE)
        if pending:
            pending.store_string(JSON.stringify(info))
            pending.close()
            DirAccess.rename_absolute(target + ".tmp",target)
