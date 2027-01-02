## Fixed orthographic artwork. All public placements use [x, ground y] and a separate lift.
extends Node3D

const Lit = preload("stage.gdshader")
const Transfer = preload("stage_transfer.gdshader")
const Fabric = preload("stage_fabric.gd")
const Pose = preload("stage_pose.gd")
const Surface = preload("stage_surface.gd")
const C = 0.894427190999916
const S = 0.447213595499958
const MAX_FACES = 32
const MAX_LIGHTS = 8
const CONFIG = MAX_FACES + MAX_LIGHTS
const PATCH_START = CONFIG + 2
const MAX_PATCHES = 42 + (MAX_FACES - 2) * 4
const PANEL_START = PATCH_START + MAX_PATCHES
const TYPES = ["wall", "floor", "front", "top", "actor"]
const VIEWS = ["lit", "paint", "normals", "shadow", "bounce", "reflection", "weather", "depth"]

@export_group("Sky")
@export_range(0, 24) var hour: float = 20.0
@export_range(0, 1) var rain: float = 0.0
@export_range(0, 1) var snow: float = 0.0
@export_range(-1, 1) var wind: float = 0.0
@export_range(0, 1) var wet: float = 0.83
@export_range(0, 1) var cover: float = 0.0
@export_range(0, 1) var mist: float = 0.1
@export_group("Illumination")
@export_range(0, 4) var bounce: float = 1.0
@export var shadows := true
@export var reflections := true
@export_enum("lit","paint","normals","shadow","bounce","reflection","weather","depth") var view: String = "lit"
@export var interactive := true
@export_group("Sources")
@export var paint: Texture2D
@export var slope: Texture2D
@export var response: Texture2D
@export var recipe: Dictionary

## Batch several actor and light edits. In this mode either a regular _process
## tick or a call to wet_pixels_seek() submits all changes in a single upload.
var defer_updates := false
var playing := true
var _ms := 0.0
var _manual_hour := -1.0
var _fast_day := false
var _weather := {}
var _wind_preset := 0
var _freeze_at := -1
var _overrides := {}
var _actions := {}
var _default_bounce := 1.0
var _camera: Camera3D
var _faces: Array[MeshInstance3D] = []
var _table: Image
var _world: ImageTexture
var _cache: SubViewport
var _environment := Color.WHITE
var _occlusion := Color(0., 48., 0., 0.)
var _surface_light := {}
var _response := {}
var _roofs: Array[Dictionary] = []
var _actors := {}
var _surface: Surface
var _remainder := 0.
var _has_plants := false
var _stroke := Vector3.ZERO
var _sweeping := false
var _actor_overrides := {}
var _facing := {}
var _lamp_overrides := {}
var _lamp_settings := {}
var _drag := -1
var _drag_offset := Vector2.ZERO
var _drag_depth := 0.
var _canvas: Vector2


func _light_cache(parent: Node, second: bool) -> SubViewport:
    # A nested viewport finishes before its parent in the same frame. There is
    # no feedback texture, temporal smoothing or warm-up on an arbitrary seek.
    var cache := SubViewport.new()
    cache.name = "Interreflection" if second else "Irradiance"
    cache.size = Vector2i(MAX_PATCHES, 2)
    cache.disable_3d = true
    cache.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    parent.add_child(cache)
    var strip := ColorRect.new()
    strip.size = Vector2(cache.size)
    strip.material = _material(Transfer)
    if second:
        var first := _light_cache(cache, false)
        strip.material.set_shader_parameter("scatter", true)
        strip.material.set_shader_parameter("radiance_map", first.get_texture())
    cache.add_child(strip)
    return cache


func _ready() -> void:
    _default_bounce = bounce
    _canvas = Vector2(recipe.size[0], recipe.size[1])
    var rows := PANEL_START
    for spec: Dictionary in recipe.surfaces:
        if spec.kind != "actor": continue
        var actor := Pose.new(spec, rows)
        _actors[spec.name] = actor
        if spec.has("footsteps"): _has_plants = true
        if actor.panel: rows += actor.panel.count
    _table = Image.create_empty(5, rows, false, Image.FORMAT_RGBAF)
    _world = ImageTexture.create_from_image(_table)
    var env: Dictionary = recipe.get("environment", {})
    var second := int(env.get("bounces", 1)) == 2
    _occlusion = Color(env.get("sky_occlusion", 0.), env.get("occlusion_radius", 48.),
        float(second), float(env.get("shelter","wind") == "fixed"))
    if recipe.has("interaction"):
        _surface = Surface.new(recipe.interaction, recipe.surfaces)
    _restore_environment()
    _cache = _light_cache(self, second)
    _camera = Camera3D.new()
    _camera.name = "PixelCamera"
    _camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    _camera.size = _canvas.y
    _camera.keep_aspect = Camera3D.KEEP_HEIGHT
    _camera.near = 0.1
    _camera.far = 65536.0
    _camera.rotation.x = -atan(0.5)
    _camera.position = Vector3(_canvas.x * 0.5, 0.0, _canvas.y * 0.5 / S) + Vector3(0, S, C) * 24576.0
    add_child(_camera)
    _camera.current = true
    for i: int in recipe.surfaces.size():
        var spec: Dictionary = recipe.surfaces[i]
        var flat: bool = spec.kind == "floor" or spec.kind == "top"
        if spec.has("fabric") or spec.has("wind") or spec.has("drape"):
            _response[spec.name] = Fabric.new(spec, int(recipe.cycle_ms))
        if spec.kind == "top":
            var bits := Marshalls.base64_to_raw(spec.shelter) if spec.has("shelter") else PackedByteArray()
            _roofs.append({"spec":spec, "mask":bits})
        var face := MeshInstance3D.new()
        face.name = spec.name
        var quad := QuadMesh.new()
        quad.size = Vector2(spec.span[0], float(spec.span[1]) / (S if flat else C))
        face.mesh = quad
        if flat:
            face.rotation.x = -PI * 0.5
        var mat := _material(Lit)
        mat.set_shader_parameter("radiance_map", _cache.get_texture())
        mat.set_shader_parameter("face_id", i)
        if spec.has("snow_catch"):
            mat.set_shader_parameter("snow_shed", 1.-float(spec.snow_catch))
        if _surface and recipe.interaction.surface == spec.name:
            _surface.bind(mat)
        face.material_override = mat
        face.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        _faces.append(face)
        add_child(face)
    wet_pixels_seek(0)


func _material(shader: Shader) -> ShaderMaterial:
    var mat := ShaderMaterial.new()
    mat.shader = shader
    mat.set_shader_parameter("art", paint)
    mat.set_shader_parameter("slope_map", slope)
    mat.set_shader_parameter("surface_map", response)
    mat.set_shader_parameter("world_table", _world)
    return mat


func _process(delta: float) -> void:
    if playing:
        advance(delta)
    else:
        _update(roundi(_ms))


## Advance live time, including contacts. Disable process to drive this from a game tick.
func advance(seconds: float) -> void:
    if not is_finite(seconds) or seconds < 0.: return
    _ms += seconds * 1000.
    if _fast_day:
        _manual_hour = fposmod(_manual_hour + seconds, 24.)
    if _surface:
        _remainder += seconds
        while _remainder + 1.e-9 >= Surface.DT:
            _remainder -= Surface.DT
            var tick := roundi(_ms - _remainder*1000.)
            var weather := climate(tick)
            if _has_plants:
                for actor: Pose in _actors.values():
                    _resolve_actor(actor, tick, weather)
                    if actor.spec.has("footsteps"): _surface.plant(actor, weather)
            _surface.advance(weather)
    _update(roundi(_ms))


## Sample the authored clock. Redraws and scrubbing never cause physical impacts.
func wet_pixels_seek(ms: int) -> void:
    _ms = ms
    _update(ms)


func _active(spec: Dictionary) -> String:
    if _actions.has(spec.name):
        return _actions[spec.name].clip
    return spec.get("initial", "")


func _age(spec: Dictionary, ms: int) -> int:
    var now := ms if _freeze_at < 0 or spec.has("wind") else _freeze_at
    if _actions.has(spec.name):
        return _overrides.get(spec.name, maxi(0, now - int(_actions[spec.name].start)))
    return int(_overrides.get(spec.name, now)) + int(spec.offset_ms)


func _frame_index(clip: Dictionary, ms: int) -> int:
    var first := 0
    var end: int = clip.frames.size()
    var total := 0
    var repeats: bool = clip.loop
    if clip.has("wind"):
        first = _response[clip.name].first
        end = first + int(clip.wind.phases)
        total = int(clip.wind.period_ms)
    elif clip.has("clips"):
        var action: Dictionary = clip.clips[_active(clip)]
        first = int(action.first)
        end = first + int(action.count)
        total = int(action.ms)
        repeats = action.loop
    elif end > 1:
        for f: Dictionary in clip.frames:
            total += int(f.ms)
    if end == first + 1:
        return first
    var local := posmod(ms, total) if repeats else clampi(ms, 0, total - 1)
    for i: int in range(first, end):
        local -= int(clip.frames[i].ms)
        if local < 0:
            return i
    return end - 1


# Trace the pivot upwind through the same horizontal tiles as the rain shader.
# This gives the garment one continuous history as an actor goes under a roof.
func _covered(pos: Vector3, breeze: float) -> bool:
    if _occlusion.a > .5: breeze = 0.
    for roof in _roofs:
        var top: Dictionary = roof.spec
        if top.lift <= pos.z: continue
        var u := floori(pos.x - breeze * .48 * (top.lift-pos.z) - top.left)
        var v := floori(pos.y - top.depth + top.span[1])
        if u < 0 or u >= top.span[0] or v < 0 or v >= top.span[1]: continue
        var bits: PackedByteArray = roof.mask
        if bits.is_empty(): return true
        var width := int(top.cell[0])
        u = posmod(u, width)
        v = posmod(v, int(top.cell[1]))
        var index := v * ((width + 7) >> 3) + (u >> 3)
        if bits[index] & (128 >> (u & 7)): return true
    return false


func _rain_at(ms: int, contact: Vector3) -> float:
    var weather := climate(ms)
    return 0. if _covered(contact, weather.wind) else float(weather.rain)


func _anchor(mount: Dictionary) -> Vector3:
    var parent: Pose = _actors[mount.actor]
    var socket := parent.point(parent.frame.sockets[mount.socket])
    # Equal changes to depth and lift keep the same pixel on screen.
    return socket + Vector3(0., mount.depth, mount.depth)


func _mounted(spec: Dictionary, flipped: bool) -> Vector3:
    var px: int = spec.cell[0]-spec.pivot[0] if flipped else spec.pivot[0]
    return _anchor(spec.attach) + Vector3(-px*spec.scale, 0., spec.pivot[1]*spec.scale-spec.span[1])


func _resolve_actor(actor: Pose, ms: int, weather: Dictionary) -> void:
    var spec := actor.spec
    var pos: Vector3 = _actor_overrides.get(spec.name, Vector3(spec.left, spec.depth, spec.lift))
    if spec.has("drift"):
        pos += _surface.loose[spec.name].offset()
    var flipped: bool = _facing.get(spec.name, spec.flip)
    var response_state: Fabric = _response.get(spec.name)
    var contact := Vector3.ZERO
    var moved := false
    if spec.has("attach"):
        var parent: Pose = _actors[spec.attach.actor]
        contact = parent.shelter_point
        moved = parent.moved
        if spec.attach.get("follow_flip", false) and parent.flipped != parent.spec.flip:
            flipped = not flipped
    else:
        var px: int = spec.cell[0] - spec.pivot[0] if spec.flip else spec.pivot[0]
        contact = pos + Vector3(px*spec.scale, 0., spec.span[1]-spec.pivot[1]*spec.scale)
        moved = _actor_overrides.has(spec.name) or spec.has("drift")
    if response_state:
        var covered := false
        var live := Callable()
        if response_state.has_fabric() and not _roofs.is_empty():
            covered = _covered(contact, weather.wind)
            var manual := _weather.has("rain") or _weather.has("wind")
            if moved or (manual and spec.has("rain_shadow")): live = _rain_at
        response_state.update(ms, weather, _weather, covered, contact, live, flipped)
        if response_state.reversed: flipped = not flipped
        if actor.panel:
            actor.panel.bend(ms+int(spec.offset_ms), response_state.breeze, response_state.water.x)
    if spec.has("attach"):
        pos = _mounted(spec, flipped)
    elif flipped != spec.flip:
        pos.x += (2. * float(spec.pivot[0]) - float(spec.cell[0])) * float(spec.scale) * (1. if flipped else -1.)
    var index := _frame_index(spec, _age(spec, ms))
    if spec.has("drift") and _surface.loose[spec.name].settled:
        index = spec.drift.rest_frame
    actor.resolve(_active(spec), index, pos, flipped, contact, moved)


func _light_point(bulb: Dictionary, ms: int) -> Vector3:
    if bulb.has("attach"): return _anchor(bulb.attach)
    if _lamp_overrides.has(bulb.name): return _lamp_overrides[bulb.name]
    var phase := TAU * (float(posmod(ms, int(bulb.period_ms))) / float(bulb.period_ms) + float(bulb.phase))
    var path: Array = bulb.orbit
    return Vector3(bulb.at[0] + path[0] * sin(phase), bulb.at[1] + path[1] * cos(phase),
        maxf(0.0, bulb.height + path[2] * sin(2.0 * phase + 1.0)))


func _update(ms: int) -> void:
    if _surface: _surface.upload()
    var sample_index := PATCH_START
    var weather := climate(ms)
    var daylight := smoothstep(-.19,.33,sin((weather.hour-6.)*TAU/24.))
    for i: int in recipe.surfaces.size():
        var spec: Dictionary = recipe.surfaces[i]
        var face := _faces[i]
        var kind := TYPES.find(spec.kind)
        var flat := kind == 1 or kind == 3
        var span := Vector2(spec.span[0], spec.span[1])
        var pos := Vector3(spec.left, spec.depth, spec.lift)
        var flipped := false
        var frame: Dictionary = spec.frames[0]
        var response_state: Fabric = _response.get(spec.name)
        var casting := float(spec.casts)
        if kind == 4:
            var actor: Pose = _actors[spec.name]
            _resolve_actor(actor, ms, weather)
            pos = actor.pos
            flipped = actor.flipped
            frame = actor.frame
            if actor.panel:
                # The sign retains the shadow flag. Magnitudes above one
                # address the panel's strip after the fixed light records.
                casting = actor.panel.first * (1. if spec.casts else -1.)
                actor.panel.upload(_table)
            if spec.has("fabric"):
                var water := response_state.water
                _table.set_pixel(3, i, Color(water.x, water.y, water.z, float(spec.fabric.strength > 0.)))
        var changed: bool = flipped != spec.flip
        face.position = Vector3(pos.x + span.x * 0.5, (pos.z + (0.0 if flat else span.y * 0.5)) / C,
            (pos.y - (span.y * 0.5 if flat else 0.0)) / S)
        # At coincident contacts later ink wins. Bias along the camera axis only.
        face.position += Vector3(0., S, C) * (float(i) * .0078125)
        _table.set_pixel(0, i, Color(pos.x, pos.y, pos.z, kind))
        _table.set_pixel(1, i, Color(span.x, span.y, -spec.scale if flipped else spec.scale, casting))
        _table.set_pixel(2, i, Color(frame.uv[0], frame.uv[1], spec.cell[0], spec.cell[1]))
        _table.set_pixel(4, i, _surface_light.get(spec.name, Color.WHITE))
        if spec.has("day"):
            _table.set_pixel(3, i, Color(spec.day.uv[0]-frame.uv[0],spec.day.uv[1]-frame.uv[1],daylight,1.))
        if bounce > 0.0 and not spec.get("distant", false):
            for j: int in frame.patches.size():
                var patch: Array = frame.patches[j]
                if spec.has("day"):
                    patch = patch.duplicate()
                    for channel in range(3, 9):
                        patch[channel] = lerpf(patch[channel], spec.day.patches[j][channel], daylight)
                elif frame.has("fabric_loss"):
                    patch = response_state.patch(patch, frame.fabric_loss[j])
                var patch_x: float = span.x - patch[0] if changed else patch[0]
                if spec.has("drape"):
                    var panel: Pose.Drape = _actors[spec.name].panel
                    patch_x += panel.shift(floori(patch[1]/spec.scale))*spec.scale
                _table.set_pixel(0, sample_index, Color(patch_x, patch[1], patch[2] / (S if flat else C), i))
                _table.set_pixel(1, sample_index, Color(patch[3],patch[4],patch[5],float(flat)))
                _table.set_pixel(2, sample_index, Color(patch[6],patch[7],patch[8],kind))
                sample_index += 1
    for i: int in recipe.lights.size():
        var bulb: Dictionary = _lamp_settings.get(recipe.lights[i].name, recipe.lights[i])
        var p := _light_point(bulb, ms)
        var rgb: Array = bulb.color
        var light := Vector3(rgb[0], rgb[1], rgb[2]) / 255.0
        var emission: Vector3 = light * light * float(bulb.power)
        _table.set_pixel(0, MAX_FACES + i, Color(p.x, p.z / C, p.y / S, bulb.range))
        _table.set_pixel(1, MAX_FACES + i, Color(emission.x, emission.y, emission.z, bulb.glow))
    _table.set_pixel(0, CONFIG, Color(_canvas.x, _canvas.y, recipe.surfaces.size(), recipe.lights.size()))
    _table.set_pixel(1, CONFIG, Color(VIEWS.find(view), float(shadows), float(reflections), bounce))
    _table.set_pixel(2, CONFIG, Color(float(ms) * 0.001, weather.hour, weather.wind, weather.mist))
    _table.set_pixel(3, CONFIG, Color(weather.rain, weather.snow, weather.wet, weather.cover))
    var distant := float(recipe.surfaces[0].get("distant", false))
    _table.set_pixel(0, CONFIG + 1, Color(sample_index - PATCH_START, recipe.horizon, distant, 0))
    _table.set_pixel(1, CONFIG + 1, _environment)
    _table.set_pixel(2, CONFIG + 1, _occlusion)
    if not _response.is_empty() and sample_index < PANEL_START:
        _table.fill_rect(Rect2i(0, sample_index, 5, PANEL_START-sample_index), Color(0,0,0,0))
    _world.update(_table)

## Sample the entire climate from absolute time. A 23:00 to 01:00 transition goes through midnight.
func climate(ms: int) -> Dictionary:
    var result := {"hour":hour, "rain":rain, "snow":snow, "wind":wind, "wet":wet, "cover":cover, "mist":mist}
    if recipe.cycle_ms > 0:
        var t := posmod(ms, int(recipe.cycle_ms))
        var previous: Dictionary = recipe.keys[0]
        var following := previous
        var end: int = recipe.cycle_ms
        for key: Dictionary in recipe.keys:
            if key.ms > t:
                following = key
                end = key.ms
                break
            previous = key
        var u := float(t - int(previous.ms)) / float(end - int(previous.ms))
        for channel: String in result:
            var delta := float(following[channel]) - float(previous[channel])
            if channel == "hour" and absf(delta) > 12.0:
                delta -= signf(delta) * 24.0
            result[channel] = float(previous[channel]) + u * delta
    result.hour = _manual_hour if _manual_hour >= 0. else fposmod(result.hour, 24.)
    for k: String in _weather:
        var change: Dictionary = _weather[k]
        var blend := 1. if change.span <= 0. else clampf((ms-change.start)/change.span, 0., 1.)
        var u := smoothstep(0., 1. if k in ["wet","cover"] else 0.48, blend)
        result[k] = lerpf(change.initial, change.target, u)
    return result


func _refresh() -> void:
    if not defer_updates:
        _update(roundi(_ms))


func set_hour(value: float) -> void:
    _manual_hour = fposmod(value, 24.)
    _fast_day = false
    _refresh()


func follow_sun() -> void:
    _manual_hour = -1.
    _fast_day = false
    _refresh()


## Linear energy scales. Do not change the direction of the sun, the sky
## painting, the clock, the state of a lamp or a self-luminous ink.
func set_environment_light(sun_energy: float, sky_energy: Vector3) -> void:
    var sky := sky_energy.clamp(Vector3.ZERO, Vector3.ONE * 4.)
    _environment = Color(sky.x, sky.y, sky.z, clampf(sun_energy, 0., 4.))
    _refresh()


func _restore_environment() -> void:
    var env: Dictionary = recipe.get("environment", {})
    var sky: Array = env.get("sky_energy", [1., 1., 1.])
    _environment = Color(sky[0], sky[1], sky[2], env.get("sun_energy", 1.))


func restore_environment_light() -> void:
    _restore_environment()
    _refresh()


## Adjust emission, local lamp reception and the two directions of diffuse
## transport independently. A distant painted sky can give light to the set
## while receiving neither the foreground lamps nor their reflections.
func set_surface_light(id: String, emission: float, lamps := 1., outgoing := 1., incoming := 1.) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id:
            _surface_light[id] = Color(clampf(emission, 0., 4.), clampf(lamps, 0., 1.),
                clampf(outgoing, 0., 1.), clampf(incoming, 0., 1.))
            _refresh()
            return true
    return false


func restore_surface_light(id: String) -> void:
    _surface_light.erase(id)
    _refresh()


## Pin both layers of fabric for art direction. A negative value returns to live rain.
func set_fabric_wetness(id: String, amount: float) -> bool:
    var state: Fabric = _response.get(id)
    if not state or not state.has_fabric(): return false
    state.forced = -1. if amount < 0. else minf(amount,1.)
    _refresh()
    return true


## Current wetness of the outer fibers and inner folds, after material strength.
func fabric_wetness(id: String) -> Vector2:
    var state: Fabric = _response.get(id)
    if not state: return Vector2.ZERO
    return Vector2(state.water.x, state.water.y)


## Add local airflow to a pose bank or hanging panel as the wearer moves.
func set_relative_wind(id: String, amount: float) -> bool:
    var state: Fabric = _response.get(id)
    if not state or not state.has_wind(): return false
    state.impulse = clampf(amount,-1.,1.)
    _refresh()
    return true


## Each override has its own clock. An empty dictionary releases all weather to the plan.
func set_weather(values: Dictionary, seconds := 0.0) -> void:
    for key: String in values:
        if key not in ["rain", "snow", "wet", "cover", "wind", "mist"]:
            push_error("Unknown weather setting: " + key)
            return
    if values.is_empty():
        _weather.clear()
    for state: Fabric in _response.values():
        if values.is_empty(): state.remember("rain")
        for key: String in values:
            state.remember(key)
    var before := climate(roundi(_ms))
    for key: String in values:
        _weather[key] = {"initial":before[key], "start":_ms, "span":seconds * 1000.,
            "target":clampf(values[key], -1. if key == "wind" else 0., 1.)}
    _refresh()


## Snapshot of the last resolved cel. Points use (x, depth, lift), boxes use screen pixels.
func actor_pose(id: String) -> Dictionary:
    var actor: Pose = _actors.get(id)
    if not actor: return {}
    return actor.snapshot()


## Surface positions are unlifted (x, depth). A missed query returns an empty dictionary.
func surface_at(at: Vector2) -> Dictionary:
    if not _surface: return {}
    return _surface.sample(at, climate(roundi(_ms)))


func footstep(at: Vector2, strength := 1., facing := 1, size := 1.) -> bool:
    if not _surface: return false
    var hit := _surface.step(at, strength, facing, size, climate(roundi(_ms)))
    if hit and not defer_updates: _surface.upload()
    return hit


## Sweep between two world marks. Only a low segment reaches the surface.
func sweep_surface(a: Vector3, b: Vector3, strength := 1.) -> bool:
    if not _surface: return false
    var hit := _surface.sweep(a, b, strength, climate(roundi(_ms)))
    if hit and not defer_updates: _surface.upload()
    return hit


func reset_interactions() -> void:
    if not _surface: return
    _surface.reset()
    _sweeping = false
    _remainder = 0.
    _refresh()


## Place a named sprite by its registered pivot, including the blank pixels in its sheet.
func place_actor(id: String, contact: Vector2i, lift := 0) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id and spec.kind == "actor":
            if spec.has("attach") or spec.has("drift"): return false
            var px: int = spec.cell[0] - spec.pivot[0] if spec.flip else spec.pivot[0]
            _actor_overrides[id] = Vector3(contact.x - px * int(spec.scale), contact.y,
                lift + int(spec.pivot[1]) * int(spec.scale) - int(spec.span[1]))
            _refresh()
            return true
    return false


## Flip the drawing, normal map and diffuse transfer about the same foot contact.
func flip_actor(id: String, flipped: bool) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id and spec.kind == "actor":
            _facing[id] = flipped
            _refresh()
            return true
    return false


## Return false for a missing actor or action. Calling this every tick will not restart the action.
func play_actor(id: String, clip: String, restart := false) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name != id or not spec.has("clips") or not spec.clips.has(clip):
            continue
        if restart or _active(spec) != clip:
            _actions[id] = {"clip":clip, "start":roundi(_ms) if _freeze_at < 0 else _freeze_at}
        _overrides.erase(id)
        _refresh()
        return true
    return false


## A non-looping action holds its last cel until the game requests the next action.
func actor_finished(id: String) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id and spec.has("clips"):
            var action: Dictionary = spec.clips[_active(spec)]
            return not action.loop and _age(spec, roundi(_ms)) >= int(action.ms)
    return false


## A negative time releases this actor back to the shared clock.
func pose_actor(id: String, ms: int) -> void:
    if ms < 0:
        _overrides.erase(id)
    else:
        _overrides[id] = ms
    _refresh()


## Move a free lamp. To move a mounted one, move the actor carrying it.
func move_light(id: String, foot: Vector2, height: float) -> bool:
    if not foot.is_finite() or not is_finite(height): return false
    for bulb: Dictionary in recipe.lights:
        if bulb.name != id: continue
        if bulb.has("attach"): return false
        _lamp_overrides[id] = Vector3(foot.x, foot.y, maxf(0.,height))
        _refresh()
        return true
    return false


## Tune a light without disturbing its path. A zero power extinguishes its contribution.
func set_light(id: String, color: Color, power: float, radius: float, glow := 1.) -> bool:
    for bulb: Dictionary in recipe.lights:
        if bulb.name == id:
            var data := bulb.duplicate()
            data.color = [color.r8, color.g8, color.b8]
            data.power = clampf(power, 0., 48.)
            data.range = clampf(radius, 1., 16384.)
            data.glow = clampf(glow, 0., 5.)
            _lamp_settings[id] = data
            _refresh()
            return true
    return false


func restore_light(id: String) -> void:
    _lamp_settings.erase(id)
    release_light(id)


func release_light(id: String) -> void:
    _lamp_overrides.erase(id)
    _refresh()


func _grab_light(pointer: Vector2) -> void:
    _drag = -1
    var radius := clampf(minf(_canvas.x, _canvas.y) * .07, 5., 12.)
    var best := radius * radius
    for i: int in recipe.lights.size():
        var p := _table.get_pixel(0, MAX_FACES+i)
        var offset := Vector2(p.r, p.b*S-p.g*C) - pointer
        var d := offset.length_squared()
        if d > best: continue
        best = d
        var bulb: Dictionary = recipe.lights[i]
        _drag = i if not bulb.has("attach") and bulb.get("draggable",true) else -1
        _drag_offset = offset
        _drag_depth = p.b*S
    if _drag >= 0: _drag_to(pointer)


func _drag_to(pointer: Vector2) -> void:
    var center := pointer + _drag_offset
    var z := maxf(center.y + .5, _drag_depth)
    move_light(recipe.lights[_drag].name, Vector2(center.x,z), z-center.y)


func _unhandled_input(event: InputEvent) -> void:
    if not interactive:
        return
    if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
        _drag = -1
        _sweeping = false
        if _surface and event.pressed and event.shift_pressed:
            _stroke = Vector3(event.position.x,event.position.y+_surface.lift,_surface.lift)
            _sweeping = true
            footstep(Vector2(_stroke.x,_stroke.y))
            return
        if event.pressed: _grab_light(event.position)
    elif event is InputEventMouseMotion and _sweeping:
        var tip := Vector3(event.position.x,event.position.y+_surface.lift,_surface.lift)
        sweep_surface(_stroke,tip)
        _stroke = tip
    elif event is InputEventMouseMotion and _drag >= 0:
        _drag_to(event.position)
    elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_RIGHT:
        _lamp_overrides.clear()
        _drag = -1
    elif event is InputEventKey and event.pressed and not event.echo:
        var span := 2.4 if playing else 0.
        match event.keycode:
            KEY_SPACE: playing = not playing
            KEY_A: _freeze_at = roundi(_ms) if _freeze_at < 0 else -1
            KEY_T:
                _manual_hour = climate(roundi(_ms)).hour
                _fast_day = not _fast_day
            KEY_D: set_hour(12.)
            KEY_N: set_hour(0.)
            KEY_BRACKETLEFT: set_hour(climate(roundi(_ms)).hour - 1.)
            KEY_BRACKETRIGHT: set_hour(climate(roundi(_ms)).hour + 1.)
            KEY_R: set_weather({"rain":.92,"snow":0.,"wet":1.,"cover":0.,"wind":.26,"mist":.26},span)
            KEY_S: set_weather({"rain":0.,"snow":.9,"wet":.13,"cover":.86,"wind":-.32,"mist":.32},span)
            KEY_C: set_weather({"rain":0.,"snow":0.,"wet":0.,"cover":0.,"wind":0.,"mist":.05},span)
            KEY_B:
                var gusts := [0., -.75, .75]
                set_weather({"wind":gusts[_wind_preset]}, .8 if playing else 0.)
                _wind_preset = (_wind_preset + 1) % gusts.size()
            KEY_W:
                for state: Fabric in _response.values(): state.dry_preview = not state.dry_preview
                _refresh()
            KEY_G: bounce = 0. if bounce > 0. else maxf(.01,_default_bounce)
            KEY_V: view = VIEWS[(VIEWS.find(view) + 1) % VIEWS.size()]
            KEY_0:
                _drag = -1
                if _surface:
                    _surface.reset()
                    _remainder = 0.
                    _sweeping = false
                _manual_hour = -1.
                _fast_day = false
                _weather.clear()
                _wind_preset = 0
                for state: Fabric in _response.values(): state.reset()
                _lamp_overrides.clear()
                _lamp_settings.clear()
                _restore_environment()
                _surface_light.clear()
                _facing.clear()
                _actions.clear()
                _actor_overrides.clear()
                _overrides.clear()
                _freeze_at = -1
                view = "lit"
                bounce = _default_bounce
                wet_pixels_seek(0)
