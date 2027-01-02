## Runs as --script with a real renderer. A custom root may implement wet_pixels_seek(ms).
extends SceneTree

const Marks = preload("res://addons/wet_pixels/registration.gd")


func _initialize() -> void:
    _capture.call_deferred()


func _fail(reason: String) -> void:
    push_error("Wet Pixels capture failed. " + reason)
    quit(2)


func _capture() -> void:
    if DisplayServer.get_name() == "headless":
        _fail("Start Godot with a rendering device.")
        return
    var args := OS.get_cmdline_user_args()
    if args.size() != 1:
        _fail("Expected a single JSON request path.")
        return
    var cfg: Variant = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
    if not cfg is Dictionary:
        _fail("Cannot read the capture request.")
        return
    var file: PackedScene = load(cfg.scene)
    if file == null:
        _fail("Cannot load " + str(cfg.scene))
        return
    var art := file.instantiate()
    var is_actor := Marks.accepts(art)
    var manual := art.has_method(&"wet_pixels_seek")
    if not manual and not is_actor and (cfg.times.size() != 1 or cfg.times[0] != 0):
        art.free()
        _fail("Add wet_pixels_seek(ms) to the root to capture specific times.")
        return
    var size := Vector2i(ProjectSettings.get_setting("display/window/size/viewport_width", 1152),
                          ProjectSettings.get_setting("display/window/size/viewport_height", 648))
    if cfg.size:
        size = Vector2i(cfg.size[0], cfg.size[1])
    elif is_actor:
        var native: Array = art.get_meta(&"wet_pixels").size
        size = Vector2i(native[0], native[1])
    if size.x < 1 or size.y < 1 or size.x > 8192 or size.y > 8192:
        art.free()
        _fail("Viewport size out of range.")
        return
    var view := SubViewport.new()
    view.size = size
    view.disable_3d = not (art is Node3D)
    view.transparent_bg = is_actor or cfg.transparent
    view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    view.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    root.add_child(view)
    view.add_child(art)
    if is_actor:
        var table: Dictionary = art.get_meta(&"wet_pixels")
        art.position = Vector2(table.pivot[0], table.pivot[1]) + Vector2(
            floorf((size.x - table.size[0]) * 0.5), floorf((size.y - table.size[1]) * 0.5)
        )
    art.process_mode = Node.PROCESS_MODE_DISABLED
    await process_frame
    var shots: Array[Dictionary] = []
    for i: int in cfg.times.size():
        var ms := int(cfg.times[i])
        if is_actor:
            var choice: String = cfg.clips[i] if cfg.has("clips") else cfg.clip
            var clip := StringName(choice) if choice else StringName(art.get_meta(&"wet_pixels").initial)
            if not Marks.seek(art, clip, ms):
                _fail("The sprite and its registration table disagree, or the clip is missing.")
                return
        elif manual:
            art.call(&"wet_pixels_seek", ms)
        await RenderingServer.frame_post_draw
        var image := view.get_texture().get_image()
        if image == null or image.get_size() != size:
            _fail("No full-resolution image returned by the viewport.")
            return
        var name := "%04d.png" % i
        if image.save_png(String(cfg.output).path_join(name)) != OK:
            _fail("Cannot write " + name)
            return
        var row := {"file": name, "ms": ms}
        if is_actor:
            row["frame"] = art.frame
            row["clip"] = art.animation
            var frames: SpriteFrames = art.sprite_frames
            row["ms_per_cel"] = 1000.0 * frames.get_frame_duration(art.animation, art.frame) / frames.get_animation_speed(art.animation)
            row["loops"] = frames.get_animation_loop(art.animation)
            var reg := Marks.current(art)
            row["events"] = reg.events
            for key in ["sockets", "contacts", "boxes"]:
                row[key] = {}
                for mark: String in reg[key]:
                    if key == "boxes":
                        var box: Rect2 = reg.boxes[mark]
                        row[key][mark] = [box.position.x, box.position.y, box.size.x, box.size.y]
                    else:
                        var location: Vector2 = reg[key][mark]
                        row[key][mark] = [location.x, location.y]
        shots.append(row)
    var report := FileAccess.open(String(cfg.output).path_join("capture.json"), FileAccess.WRITE)
    if report == null:
        _fail("Cannot save the capture record.")
        return
    report.store_string(JSON.stringify({"schema": 1, "engine": Engine.get_version_info()["string"],
        "gpu": RenderingServer.get_video_adapter_name(), "renderer": RenderingServer.get_current_rendering_method(),
        "size": [size.x, size.y], "scene": cfg.scene, "shots": shots}, "  ") + "\n")
    report.close()
    quit()
