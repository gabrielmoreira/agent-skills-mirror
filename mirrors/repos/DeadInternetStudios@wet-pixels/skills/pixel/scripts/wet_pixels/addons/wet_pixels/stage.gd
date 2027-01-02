## Fixed orthographic artwork. All public placements use [x, ground y] and a separate lift.
extends Node3D

## Live playback only. Neither authored seeks nor journal replay send this signal.
signal drop_landed(actor: String, at: Vector2, volume: float)

const Lit = preload("stage.gdshader")
const Transfer = preload("stage_transfer.gdshader")
const Effects = preload("stage_vfx.gd")
const Fabric = preload("stage_fabric.gd")
const Field = preload("stage_field.gd")
const Journal = preload("stage_journal.gd")
const Pose = preload("stage_pose.gd")
const Compose = preload("stage_compose.gd")
const Surface = preload("stage_surface.gd")
const C = 0.894427190999916
const S = 0.447213595499958
const MAX_FACES = 32
const MAX_LIGHTS = 8
const CONFIG = MAX_FACES + MAX_LIGHTS
const PATCH_START = CONFIG + 2
const MAX_PATCHES = 42 + (MAX_FACES - 2) * 4
const NO_LANDINGS := []
const PANEL_START = PATCH_START + MAX_PATCHES
const TYPES = ["wall", "floor", "front", "top", "actor"]
const VIEWS = ["lit", "paint", "normals", "shadow", "bounce", "reflection", "weather", "depth",
    "sky", "sun", "lamp", "secondary", "step", "blocker", "key", "energy"]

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
@export var ramp_light := true:
    set(value):
        ramp_light = value
        for mesh: MeshInstance3D in _faces: _bind_tone(mesh.material_override)
@export_enum("lit","paint","normals","shadow","bounce","reflection","weather","depth",
    "sky","sun","lamp","secondary","step","blocker","key","energy") var view: String = "lit"
@export_range(0,7) var probe_lamp := 0:
    set(value):
        if probe_lamp == value: return
        probe_lamp = value
        for mesh: MeshInstance3D in _faces:
            mesh.material_override.set_shader_parameter("probe_lamp",probe_lamp)
@export var interactive := true
@export_group("Sources")
@export var paint: Texture2D
@export var slope: Texture2D
@export var response: Texture2D
@export var ident: Texture2D
@export var tone: Texture2D
@export var ramps: Texture2D
@export var vfx: Texture2D
@export var recipe: Dictionary

## Batch several actor and light edits. In this mode either a regular _process
## tick or a call to wet_pixels_seek() submits all changes in a single upload.
var defer_updates := false
var playing := true
var _journal: Journal
var _vfx: Effects
## Opt in for a development recording. Disabling releases its memory.
var journal := false:
    set(value):
        if value == journal: return
        journal = value
        _journal = Journal.new() if value else null
        if _journal and is_node_ready(): _journal.begin(self)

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
var _planes := []
var _logical := PackedInt32Array()
var _actor_ids := {}
var _fixed_banks := {}
var _separate: Array[String] = []
var _warned_spares := false
var _table: Image
var _pick_paint: Image
var _world: ImageTexture
var _cache: SubViewport
var _environment := Color.WHITE
var _environment_override := false
var _occlusion := Color(0., 48., 0., 0.)
var _surface_light := {}
var _response := {}
var _roofs: Array[Dictionary] = []
var _actors := {}
var _composer: Compose
var _field: Field
var _drips := false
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


## A signed bank in a rank has a fixed pivot and no drape, attachment or fabric.
## Sample its original absolute clock without rebuilding a transform on every tick.
class FixedBank:
    var index: int
    var actor: Pose
    var state: Fabric
    var period: int
    var offset: int
    var hold: int
    var sequence: Array
    var frames: Array
    var varying: bool
    var bends: bool
    var last_wind := INF
    var last_impulse := INF
    var last_bend := INF

    func _init(id: int, pose: Pose, response: Fabric) -> void:
        var spec := pose.spec
        index = id
        actor = pose
        state = response
        period = int(spec.wind.period_ms)
        offset = int(spec.offset_ms)
        hold = int(spec.score.hold_ms)
        sequence = spec.score.pose
        frames = spec.frames
        varying = spec.has("weather_track")
        bends = spec.wind.has("bend")
        actor.pos = Vector3(spec.left,spec.depth,spec.lift)
        actor.flipped = spec.flip
        actor.shelter_point = actor.point(spec.pivot)

    func sample(ms: int, age: int, weather: Dictionary, overrides: Dictionary, bend := NAN) -> int:
        var dynamic := varying or overrides.has("wind")
        var changed: bool = dynamic or last_wind != weather.wind or last_impulse != state.impulse
        if (bends and last_bend != bend) or (not bends and changed):
            state.update(ms,weather,overrides,false,actor.shelter_point,Callable(),actor.flipped,bend)
            last_bend = bend
            last_wind = INF if dynamic else weather.wind
            last_impulse = state.impulse
        @warning_ignore("integer_division")
        actor.cel = state.first + posmod(age+offset,period) / hold
        var arrangement := int(sequence[actor.cel])
        actor.frame = frames[arrangement]
        return arrangement


func _light_cache(parent: Node, second: bool) -> SubViewport:
    # A nested viewport finishes before its parent in the same frame. There is
    # no feedback texture, temporal smoothing or warm-up on an arbitrary seek.
    var cache := SubViewport.new()
    cache.name = "Interreflection" if second else "Irradiance"
    # SubViewport clamps its height to two. Only row zero feeds radiance().
    cache.size = Vector2i(MAX_PATCHES, 2)
    cache.disable_3d = true
    cache.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    parent.add_child(cache)
    var strip := ColorRect.new()
    strip.size = Vector2(MAX_PATCHES, 1)
    strip.material = _material(Transfer)
    if second:
        var first := _light_cache(cache, false)
        strip.material.set_shader_parameter("scatter", true)
        strip.material.set_shader_parameter("radiance_map", first.get_texture())
    cache.add_child(strip)
    return cache


func _ready() -> void:
    for spec: Dictionary in recipe.surfaces:
        if not spec.has("score"): continue
        if spec.score.get("schema", 0) != 1 or not recipe.has("pages") or not ident:
            push_error("Unsupported score for %s. Rebuild with schema 1 and ident.png." % spec.name)
            set_process(false)
            set_process_unhandled_input(false)
            return
    _configure({},true)
    if _journal: _journal.begin(self)


## Install another compiled recipe. The live bench validates the maps before swapping them.
func reload(next: Dictionary) -> bool:
    if not next.has_all(["surfaces","lights","size","keys","cycle_ms","horizon"]): return false
    if next.has("vfx") != next.has("vfx_bank") or (next.has("vfx") and not vfx): return false
    if next.get("schema",1) != 1 or next.surfaces.is_empty(): return false
    for i: int in next.surfaces.size():
        var spec: Dictionary = next.surfaces[i]
        if spec.has("score") and (spec.score.get("schema") != 1 or not next.has("pages") or not ident):
            return false
    var previous := recipe
    recipe = next
    for channel: String in ["hour","rain","snow","wet","cover","wind","mist","shadows","reflections"]:
        if next.has(channel): set(channel, next[channel])
    if next.has("bounce"):
        if bounce == _default_bounce: bounce = next.bounce
        _default_bounce = next.bounce
    _configure(previous,false)
    if _journal: _journal.begin(self)
    return true


func _prune_overrides() -> void:
    for edits: Dictionary in [_overrides,_actor_overrides,_actions,_facing]:
        for id: String in edits.keys():
            if not _actors.has(id): edits.erase(id)
    for id: String in _actions.keys():
        if not _actors[id].spec.get("clips",{}).has(_actions[id].clip): _actions.erase(id)
    for id: String in _actor_overrides.keys():
        var spec: Dictionary = _actors[id].spec
        if spec.has("attach") or spec.has("drift"): _actor_overrides.erase(id)
    for id: String in _surface_light.keys():
        if not recipe.surfaces.any(func(f): return f.name == id): _surface_light.erase(id)
    for edits: Dictionary in [_lamp_overrides,_lamp_settings]:
        for id: String in edits.keys():
            if not recipe.lights.any(func(lamp): return lamp.name == id): edits.erase(id)
    _drag = -1


## Keep logical actors in plan order. Only lighting planes have meshes and world-table rows.
func _lighting_faces() -> Array:
    var planes := []
    _logical.clear()
    if not recipe.has("faces"):
        for i in recipe.surfaces.size(): _logical.append(i)
        return recipe.surfaces
    for data: Dictionary in recipe.faces:
        var index := int(data.get("source",-1))
        _logical.append(index)
        planes.append(recipe.surfaces[index] if index >= 0 else data)
    return planes


func _configure(previous: Dictionary, rebuild: bool) -> void:
    var old_planes := _planes
    var separated := _separate
    _separate = []
    _warned_spares = false
    _planes = _lighting_faces()
    rebuild = rebuild or old_planes.size() != _planes.size()
    if not rebuild:
        for i: int in _planes.size():
            if old_planes[i].kind != _planes[i].kind: rebuild = true
    _pick_paint = null
    _composer = Compose.new(recipe, ident.get_image()) if recipe.has("pages") else null
    var old_field := _field
    _field = Field.new(recipe) if recipe.has("field") else null
    _drips = _field != null and not _field.sources.is_empty()
    if old_field and _field and old_field.data.shapes == _field.data.shapes:
        _field.live = old_field.live
        _field.next_id = old_field.next_id
    if previous.is_empty(): _default_bounce = bounce
    _canvas = Vector2(recipe.size[0], recipe.size[1])
    var rows := PANEL_START
    var old_actors := _actors
    var old_response := _response
    _actors = {}
    _response = {}
    _roofs.clear()
    _has_plants = false
    _actor_ids.clear()
    _fixed_banks.clear()
    for i: int in recipe.surfaces.size():
        var spec: Dictionary = recipe.surfaces[i]
        if spec.kind != "actor": continue
        _actor_ids[spec.name] = i
        var actor := Pose.new(spec, rows)
        _actors[spec.name] = actor
        if spec.has("footsteps"): _has_plants = true
        if actor.panel: rows += actor.panel.count
        if spec.has("fabric") or spec.has("wind") or spec.has("drape"):
            var state := Fabric.new(spec, int(recipe.cycle_ms))
            var prior: Fabric = old_response.get(spec.name)
            if prior:
                var old: Dictionary = old_actors[spec.name].spec
                var same: bool = previous.cycle_ms == recipe.cycle_ms
                for key in ["fabric","wind","drape","weather_track"]:
                    if spec.get(key) != old.get(key): same = false
                if same:
                    state = prior
                else:
                    state.forced = prior.forced
                    state.dry_preview = prior.dry_preview
                    state.impulse = prior.impulse
            _response[spec.name] = state
            if _composer and _composer.is_member(i) and spec.get("wind",{}).get("signed",false) \
                    and spec.score.has("hold_ms"):
                _fixed_banks[spec.name] = FixedBank.new(i,actor,state)
    if not previous.is_empty(): _prune_overrides()
    _vfx = Effects.new(recipe, rows, _vfx) if recipe.has("vfx_bank") else null
    if _vfx: rows = _vfx.start + 2*recipe.vfx.size()
    if _drips: rows += 2
    _table = Image.create_empty(5, rows, false, Image.FORMAT_RGBAF)
    if _world:
        _world.set_image(_table)
    else:
        _world = ImageTexture.create_from_image(_table)
    var env: Dictionary = recipe.get("environment", {})
    var second := int(env.get("bounces", 1)) == 2
    _occlusion = Color(env.get("sky_occlusion", 0.), env.get("occlusion_radius", 48.),
        float(second), float(env.get("shelter","wind") == "fixed"))
    if previous.get("interaction") != recipe.get("interaction"):
        _surface = Surface.new(recipe.interaction,recipe.surfaces) if recipe.has("interaction") else null
        _sweeping = false
        _remainder = 0.
    elif _surface:
        var loose := {}
        for spec: Dictionary in recipe.surfaces:
            if not spec.has("drift"): continue
            if _surface.loose.has(spec.name) and old_actors[spec.name].spec.drift == spec.drift:
                loose[spec.name] = _surface.loose[spec.name]
            else:
                loose[spec.name] = Surface.Drift.new(spec,_surface.lift)
        _surface.loose = loose
    if not _environment_override: _restore_environment()
    if _cache and int(previous.get("environment",{}).get("bounces",1)) != int(env.get("bounces",1)):
        _cache.free()
    if not is_instance_valid(_cache):
        _cache = _light_cache(self, second)
    else:
        _bind_cache(_cache)
    if not _camera:
        _camera = Camera3D.new()
        _camera.name = "PixelCamera"
        _camera.projection = Camera3D.PROJECTION_ORTHOGONAL
        _camera.keep_aspect = Camera3D.KEEP_HEIGHT
        _camera.near = 0.1
        _camera.far = 65536.0
        _camera.rotation.x = -atan(0.5)
        add_child(_camera)
        _camera.current = true
    _camera.size = _canvas.y
    _camera.position = Vector3(_canvas.x * 0.5, 0.0, _canvas.y * 0.5 / S) + Vector3(0, S, C) * 24576.0
    if rebuild:
        for old: MeshInstance3D in _faces: old.free()
        _faces.clear()
    for i: int in _planes.size():
        var spec: Dictionary = _planes[i]
        if spec.kind == "top":
            var bits := Marshalls.base64_to_raw(spec.shelter) if spec.has("shelter") else PackedByteArray()
            _roofs.append({"spec":spec, "mask":bits})
        _bind_face(i,rebuild)
    # Reapply overrides by name, including when a previously separate actor now joins a rank.
    for id: String in _actor_ids:
        if id in separated: continue
        if _actor_overrides.has(id) or _facing.has(id) or _surface_light.has(id): separated.append(id)
    for id: String in separated:
        if not _actor_ids.has(id) or _release_member(id): continue
        _actor_overrides.erase(id)
        _facing.erase(id)
        _surface_light.erase(id)
    _update(roundi(_ms))


func _bind_face(i: int, create: bool) -> void:
    var spec: Dictionary = _planes[i]
    var flat: bool = spec.kind == "floor" or spec.kind == "top"
    var face := MeshInstance3D.new() if create else _faces[i]
    face.name = spec.name
    if create:
        face.mesh = QuadMesh.new()
        if flat: face.rotation.x = -PI * 0.5
        face.material_override = _material(Lit)
        face.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        _faces.append(face)
        add_child(face)
    face.mesh.size = Vector2(spec.span[0], float(spec.span[1]) / (S if flat else C))
    var mat: ShaderMaterial = face.material_override
    if not create: _bind_maps(mat)
    mat.set_shader_parameter("vfx_map", vfx)
    mat.set_shader_parameter("radiance_map", _cache.get_texture())
    mat.set_shader_parameter("face_id", i)
    mat.set_shader_parameter("probe_lamp", probe_lamp)
    _bind_tone(mat)
    mat.set_shader_parameter("snow_shed", 1.-float(spec.get("snow_catch",1.)))
    if _surface and recipe.interaction.surface == spec.name:
        _surface.bind(mat)
    elif not create:
        mat.set_shader_parameter("interaction_map",null)
        mat.set_shader_parameter("interaction_area",Vector4.ZERO)


func _release_member(id: String) -> bool:
    var logical := int(_actor_ids.get(id,-1))
    if not _composer or not _composer.is_member(logical): return true
    if _separate.size() >= recipe.spares.size():
        if not _warned_spares:
            push_warning('No spare surface for %s. Use "rank": false for movable actors.' % id)
            _warned_spares = true
        return false
    var page: Dictionary = recipe.spares[_separate.size()]
    var spec: Dictionary = recipe.surfaces[logical].duplicate()
    spec.score = spec.score.duplicate()
    spec.score.page = page
    var rank := _composer.detach(logical,spec,page)
    _fixed_banks.erase(id)
    _separate.append(id)
    _rebin(rank)
    _logical.append(logical)
    _planes.append(spec)
    _bind_face(_planes.size()-1,true)
    return true


## Rebuild only when a member leaves. Its new surface already supplies its own light.
## Reuse the remaining members' rest samples and keep the original column budget.
func _rebin(index: int) -> void:
    var plane: Dictionary = recipe.faces[index]
    var bins := {}
    var columns := int(plane.columns)
    for j in plane.members.size():
        var id := int(plane.members[j])
        if not _composer.is_member(id): continue
        var spec: Dictionary = recipe.surfaces[id]
        var score: Dictionary = spec.score
        var rest := int(score.pose[int(score.levels*score.phases)])
        var at: Array = plane.origins[j]
        for sample: Array in spec.frames[rest].patches:
            var p := sample.duplicate()
            p[0] += at[0]*plane.scale
            p[1] += at[1]*plane.scale
            var key := 2*floori(p[0]*columns/float(plane.span[0])) + int(2*p[1] >= plane.span[1])
            if not bins.has(key):
                bins[key] = p
                continue
            var combined: Array = bins[key]
            combined[2] += p[2]
            var weight: float = p[2]/float(combined[2])
            for k in p.size():
                if k != 2: combined[k] = lerpf(combined[k],p[k],weight)
    var updated := plane.duplicate()
    updated.frames = [{"ms":1, "patches":bins.values()}]
    _planes[index] = updated


func _bind_cache(cache: SubViewport) -> void:
    for child in cache.get_children():
        if child is SubViewport: _bind_cache(child)
        if child is ColorRect: _bind_maps(child.material)


func _material(shader: Shader) -> ShaderMaterial:
    var mat := ShaderMaterial.new()
    mat.shader = shader
    _bind_maps(mat)
    return mat


func _bind_tone(mat: ShaderMaterial) -> void:
    var mode := Vector3.ZERO
    if ramp_light and tone and ramps and recipe.has("tone"):
        mode = Vector3(1.,recipe.tone.tint,recipe.tone.gain_steps)
    mat.set_shader_parameter("tone_mode",mode)
    mat.set_shader_parameter("tone_map",tone)
    mat.set_shader_parameter("ramp_table",ramps)


func _bind_maps(mat: ShaderMaterial) -> void:
    mat.set_shader_parameter("art", paint)
    mat.set_shader_parameter("slope_map", slope)
    mat.set_shader_parameter("surface_map", response)
    mat.set_shader_parameter("world_table", _world)
    mat.set_shader_parameter("pose_pages", _composer.texture if _composer else null)


func _process(delta: float) -> void:
    if playing:
        advance(delta)
    else:
        _update(roundi(_ms))


## Advance live time, including contacts. Disable process to drive this from a game tick.
func advance(seconds: float) -> void:
    if not is_finite(seconds) or seconds < 0.: return
    if _journal: _journal.advance(self,seconds)
    else: _advance(seconds)


func _advance(seconds: float) -> void:
    var before := _ms
    _ms += seconds * 1000.
    var landings := _field.impacts(self,before,_ms) if _drips and seconds > 0. else NO_LANDINGS
    var move_water: bool = _drips and _field.data.drops_move_water and _surface != null
    var n := 0
    if _fast_day:
        _manual_hour = fposmod(_manual_hour + seconds, 24.)
    if _surface:
        _remainder += seconds
        while _remainder + 1.e-9 >= Surface.DT:
            _remainder -= Surface.DT
            var tick := roundi(_ms - _remainder*1000.)
            var weather := climate(tick)
            if move_water:
                while n < landings.size() and landings[n].landing <= _ms - _remainder*1000.:
                    _surface.land(landings[n].at,.08*landings[n].size,weather)
                    n += 1
            if _has_plants:
                for actor: Pose in _actors.values():
                    _resolve_actor(actor, tick, weather)
                    if actor.spec.has("footsteps"): _surface.plant(actor, weather)
            _surface.advance(weather)
        if move_water:
            while n < landings.size():
                _surface.land(landings[n].at,.08*landings[n].size,climate(roundi(landings[n].landing)))
                n += 1
    _update(roundi(_ms))
    if _drips and (not _journal or not _journal.replaying):
        for fall: Dictionary in landings: drop_landed.emit(fall.id,fall.at,fall.size)


## A plain snapshot for var_to_bytes(). Loading never shares arrays with the caller.
func save_state() -> Dictionary:
    return Journal.save(self)


func load_state(data: Dictionary) -> bool:
    if not Journal.restore(self,data): return false
    if _journal: _journal.begin(self)
    return true


## Restore the last checkpoint and replay game calls up to this time in the recording.
func seek_live(ms: float) -> bool:
    return _journal != null and _journal.seek(self,ms)


## Sample the authored clock. Redraws and scrubbing never cause physical impacts.
func wet_pixels_seek(ms: int) -> void:
    var jumped := _ms != ms
    _ms = ms
    _update(ms)
    if _journal:
        if jumped: _journal.begin(self)
        else: _journal.record(self,&"_update",[ms])


func _active(spec: Dictionary) -> String:
    if _actions.has(spec.name):
        return _actions[spec.name].clip
    return spec.get("initial", "")


func _age(spec: Dictionary, ms: int) -> int:
    var now := ms if _freeze_at < 0 or spec.has("wind") else _freeze_at
    if _actions.has(spec.name):
        return _overrides.get(spec.name, maxi(0, now - int(_actions[spec.name].start)))
    return int(_overrides.get(spec.name, now)) + int(spec.offset_ms)


func _frame_index(clip: Dictionary, ms: int, wind_first := -1) -> int:
    var first := 0
    var end: int = clip.frames.size()
    var total := 0
    var repeats: bool = clip.loop
    if clip.has("wind"):
        first = wind_first if wind_first >= 0 else _response[clip.name].first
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
    if clip.has("score") and clip.score.has("hold_ms"):
        @warning_ignore("integer_division")
        return first + local / int(clip.score.hold_ms)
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
        var bend := NAN
        if _field and spec.has("wind") and spec.wind.has("bend"):
            var foot := _anchor(spec.attach) if spec.has("attach") else contact
            bend = _bend(spec,response_state,ms,foot)
        response_state.update(ms, weather, _weather, covered, contact, live, flipped, bend)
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


# Index current shadow casters by their horizontal reach. Each bit stands for one of faces 2..31.
# Use the spare fourth column of the first 32 patch rows, never the drape records below them.
func _shadow_bounds() -> void:
    var start := PackedInt32Array()
    var finish := PackedInt32Array()
    start.resize(32)
    finish.resize(32)
    var bins := 32. / _canvas.x
    for i in range(2, _planes.size()):
        var span := _table.get_pixel(1,i)
        if span.a < .5: continue
        var left := _table.get_pixel(0,i).r
        var bit := 1 << (i-2)
        # Expand by half a pixel for roundoff. Outliers stay in the end bins.
        start[clampi(floori((left-.5)*bins),0,31)] |= bit
        finish[clampi(floori((left+span.r+.5)*bins),0,31)] |= bit
    for i in range(1,32):
        start[i] |= start[i-1]
        finish[31-i] |= finish[32-i]
    for i in 32:
        var a := start[i]
        var b := finish[i]
        _table.set_pixel(3,PATCH_START+i,Color(a & 32767,a >> 15,b & 32767,b >> 15))


func _update(ms: int) -> void:
    if _surface: _surface.upload()
    var sample_index := PATCH_START
    var shelter_end := 2
    var weather := climate(ms)
    var daylight := smoothstep(-.19,.33,sin((weather.hour-6.)*TAU/24.))
    for id: String in _actors:
        var fixed: FixedBank = _fixed_banks.get(id)
        if fixed:
            var bend := NAN
            if fixed.bends:
                bend = _bend(fixed.actor.spec,fixed.state,ms,fixed.actor.shelter_point)
            _composer.pose(fixed.index,fixed.sample(ms,_overrides.get(id,ms),weather,_weather,bend))
            continue
        var resolved: Pose = _actors[id]
        _resolve_actor(resolved, ms, weather)
        if resolved.spec.has("score"):
            if resolved.spec.has("wind") and not resolved.spec.wind.get("signed",false):
                _composer.face_direction(_actor_ids[id],resolved.flipped,resolved.spec.pivot[0])
            _composer.pose(_actor_ids[id], resolved.spec.score.pose[resolved.cel])
    for i: int in _planes.size():
        var spec: Dictionary = _planes[i]
        var face := _faces[i]
        var kind := TYPES.find(spec.kind)
        var flat := kind == 1 or kind == 3
        if flat: shelter_end = i + 1
        var span := Vector2(spec.span[0], spec.span[1])
        var pos := Vector3(spec.left, spec.depth, spec.lift)
        var flipped := false
        var frame: Dictionary = spec.frames[0]
        var response_state: Fabric = _response.get(spec.name)
        var casting := float(spec.casts)
        if kind == 4 and _logical[i] >= 0:
            var actor: Pose = _actors[spec.name]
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
        if spec.has("score"):
            var page: Dictionary = spec.score.page
            var tag := 8192 * (int(page.layer) + 1) + int(page.at[0])
            _table.set_pixel(2, i, Color(tag, page.at[1], spec.cell[0], spec.cell[1]))
        else:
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
                # Cache the operands of to_world(). The patch loop can read them in parallel
                # with the area and emitter, without a dependent face-table lookup per pixel.
                _table.set_pixel(4, sample_index, Color(pos.x+patch_x,pos.z,pos.y,span.y-patch[1]))
                sample_index += 1
    for i: int in recipe.lights.size():
        var bulb: Dictionary = _lamp_settings.get(recipe.lights[i].name, recipe.lights[i])
        var p := _light_point(bulb, ms)
        var rgb: Array = bulb.color
        var light := Vector3(rgb[0], rgb[1], rgb[2]) / 255.0
        var emission: Vector3 = light * light * float(bulb.power)
        _table.set_pixel(0, MAX_FACES + i, Color(p.x, p.z / C, p.y / S, bulb.range))
        _table.set_pixel(1, MAX_FACES + i, Color(emission.x, emission.y, emission.z, bulb.glow))
    _table.set_pixel(1, CONFIG, Color(VIEWS.find(view), float(shadows), float(reflections), bounce))
    _table.set_pixel(2, CONFIG, Color(float(ms) * 0.001, weather.hour, weather.wind, weather.mist))
    _table.set_pixel(3, CONFIG, Color(weather.rain, weather.snow, weather.wet, weather.cover))
    var distant := float(_planes[0].get("distant", false))
    var rings := _field.submit(self,ms,_table) if _drips else 0
    _table.set_pixel(0, CONFIG + 1, Color(sample_index - PATCH_START, recipe.horizon, distant, rings))
    _table.set_pixel(1, CONFIG + 1, _environment)
    _table.set_pixel(2, CONFIG + 1, _occlusion)
    var lamps: int = recipe.lights.size()
    if _vfx:
        lamps = _vfx.submit(self, ms, _table, shelter_end)
    else:
        _table.set_pixel(3, CONFIG + 1, Color(shelter_end, 0, 0, 0))
    _table.set_pixel(0, CONFIG, Color(_canvas.x, _canvas.y, _planes.size(), lamps))
    if not _response.is_empty() and sample_index < PANEL_START:
        _table.fill_rect(Rect2i(0, sample_index, 5, PANEL_START-sample_index), Color(0,0,0,0))
    if _planes.size() > 8: _shadow_bounds()
    if _composer: _composer.flush()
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
    if _journal: _journal.record(self,&"set_hour",[value])
    _manual_hour = fposmod(value, 24.)
    _fast_day = false
    _refresh()


func follow_sun() -> void:
    if _journal: _journal.record(self,&"follow_sun",[])
    _manual_hour = -1.
    _fast_day = false
    _refresh()


## Linear energy scales. Do not change the direction of the sun, the sky
## painting, the clock, the state of a lamp or a self-luminous ink.
func set_environment_light(sun_energy: float, sky_energy: Vector3) -> void:
    if _journal: _journal.record(self,&"set_environment_light",[sun_energy,sky_energy])
    var sky := sky_energy.clamp(Vector3.ZERO, Vector3.ONE * 4.)
    _environment_override = true
    _environment = Color(sky.x, sky.y, sky.z, clampf(sun_energy, 0., 4.))
    _refresh()


func _restore_environment() -> void:
    _environment_override = false
    var env: Dictionary = recipe.get("environment", {})
    var sky: Array = env.get("sky_energy", [1., 1., 1.])
    _environment = Color(sky[0], sky[1], sky[2], env.get("sun_energy", 1.))


func restore_environment_light() -> void:
    if _journal: _journal.record(self,&"restore_environment_light",[])
    _restore_environment()
    _refresh()


## Adjust emission, local lamp reception and the two directions of diffuse
## transport independently. A distant painted sky can give light to the set
## while receiving neither the foreground lamps nor their reflections.
func set_surface_light(id: String, emission: float, lamps := 1., outgoing := 1., incoming := 1.) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id:
            if _journal: _journal.record(self,&"set_surface_light",[id,emission,lamps,outgoing,incoming])
            if not _release_member(id): return false
            _surface_light[id] = Color(clampf(emission, 0., 4.), clampf(lamps, 0., 1.),
                clampf(outgoing, 0., 1.), clampf(incoming, 0., 1.))
            _refresh()
            return true
    return false


func restore_surface_light(id: String) -> void:
    if _journal: _journal.record(self,&"restore_surface_light",[id])
    _surface_light.erase(id)
    _refresh()


## Pin both layers of fabric for art direction. A negative value returns to live rain.
func set_fabric_wetness(id: String, amount: float) -> bool:
    var state: Fabric = _response.get(id)
    if not state or not state.has_fabric(): return false
    if _journal: _journal.record(self,&"set_fabric_wetness",[id,amount])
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
    if _journal: _journal.record(self,&"set_relative_wind",[id,amount])
    state.impulse = clampf(amount,-1.,1.)
    _refresh()
    return true


## A live gust runs once. Shape zero is the first shape in the compiled plan.
func add_gust(at_ms: int, from_x: float, speed: float, gain: float, shape := 0) -> int:
    if not _field: return -1
    if _journal: _journal.record(self,&"add_gust",[at_ms,from_x,speed,gain,shape])
    var id := _field.add(at_ms,from_x,speed,gain,shape)
    if id >= 0: _refresh()
    return id


## Raw air speed, before the response of any particular wind bank.
func wind_at(plan: Vector2, ms := -1) -> float:
    if ms < 0: ms = roundi(_ms)
    var base := float(climate(ms).wind)
    return _field.sample(plan,ms,base) if _field else base


func _bend(spec: Dictionary, state: Fabric, ms: int, foot: Vector3) -> float:
    var t := Field.clock(spec,ms)
    var prior: Array = _field.held.get(spec.name,[])
    if not prior.is_empty() and prior[0] == t and prior[1] == foot \
            and prior[2] == state.impulse and prior[3] == wind:
        return prior[4]
    var base := state.filtered_wind(t,climate(t).wind,_weather) + state.impulse
    var value := _field.sample(Vector2(foot.x,foot.y),t,base,spec.wind.bend)
    _field.held[spec.name] = [t,foot,state.impulse,wind,value]
    return value


## Evaluate a past pose without moving the current actor or disturbing its hold cache.
func _drop_socket(spec: Dictionary, ms: int, left: int, depth: int, flipped: bool) -> Array:
    var row := -1
    if spec.has("wind"):
        var state: Fabric = _response[spec.name]
        var spring: Dictionary = spec.wind.get("bend",{})
        var t := Field.clock(spec,ms) if not spring.is_empty() else ms
        var air := state.filtered_wind(t,climate(t).wind,_weather) + state.impulse
        if not spring.is_empty():
            var x := int(spec.cell[0]-spec.pivot[0] if flipped else spec.pivot[0])
            air = _field.sample(Vector2(left+x*spec.scale,depth),t,air,spring)
        row = state.signed_row(air,flipped)
    var pose := _frame_index(spec,_age(spec,ms),row)
    return spec.frames[spec.score.pose[pose]].sockets[spec.drip.socket]


## Sample the held response at the current contact without seeking the world.
func bend_of(id: String, ms := -1) -> float:
    var actor: Pose = _actors.get(id)
    if not actor or not actor.spec.has("wind"): return 0.
    if ms < 0: ms = roundi(_ms)
    var state: Fabric = _response[id]
    if not actor.spec.wind.has("bend"):
        return state.filtered_wind(ms,climate(ms).wind,_weather) + state.impulse
    var foot := _anchor(actor.spec.attach) if actor.spec.has("attach") else actor.shelter_point
    return _bend(actor.spec,state,ms,foot)


## Each override has its own clock. An empty dictionary releases all weather to the plan.
func set_weather(values: Dictionary, seconds := 0.0) -> void:
    for key: String in values:
        if key not in ["rain", "snow", "wet", "cover", "wind", "mist"]:
            push_error("Unknown weather setting: " + key)
            return
    if _journal: _journal.record(self,&"set_weather",[values,seconds])
    if values.is_empty():
        _weather.clear()
    if _field: _field.held.clear()
    for state: Fabric in _response.values():
        if values.is_empty(): state.remember("rain")
        for key: String in values:
            state.remember(key)
    var before := climate(roundi(_ms))
    for key: String in values:
        _weather[key] = {"initial":before[key], "start":_ms, "span":seconds * 1000.,
            "target":clampf(values[key], -1. if key == "wind" else 0., 1.)}
    _refresh()


## Sample the last resolved clock and mount. Inactive effects have no pose.
func vfx_pose(id: String) -> Dictionary:
    return _vfx.poses.get(id, {}).duplicate() if _vfx else {}


## Restart a named effect here, or follow its authored actor/socket when at is omitted.
func play_vfx(id: String, at: Variant = null) -> bool:
    if not _vfx or not _vfx.accepts(id, at): return false
    if _journal: _journal.record(self,&"play_vfx",[id,at])
    _vfx.edit(id, roundi(_ms) if _freeze_at < 0 else _freeze_at, true, at)
    _refresh()
    return true


func stop_vfx(id: String) -> bool:
    if not _vfx or not _vfx.accepts(id): return false
    if _journal: _journal.record(self,&"stop_vfx",[id])
    _vfx.edit(id, 0, false)
    _refresh()
    return true


## Resume the original clock and attachment, including any authored start delay.
func restore_vfx(id: String) -> bool:
    if not _vfx or not _vfx.accepts(id): return false
    if _journal: _journal.record(self,&"restore_vfx",[id])
    _vfx.changes.erase(id)
    _refresh()
    return true


## Snapshot of the last resolved cel. Points use (x, depth, lift), boxes use screen pixels.
func actor_pose(id: String) -> Dictionary:
    var actor: Pose = _actors.get(id)
    if not actor: return {}
    return actor.snapshot()


## Trace a native screen pixel against the last submitted frame, including mirrored actors.
func explain(at: Vector2) -> Dictionary:
    if not _table or not Rect2(Vector2.ZERO, _canvas).has_point(at): return {}
    var xy := Vector2i(at.floor())
    var best := -INF
    var result := {}
    for i: int in _planes.size():
        var face: Dictionary = _planes[i]
        var pos := _table.get_pixel(0,i)
        var span := _table.get_pixel(1,i)
        var box := _table.get_pixel(2,i)
        var flat: bool = face.kind == "top" or face.kind == "floor"
        var depth := xy.y + .5 + pos.b if flat else pos.g
        if depth < best: continue
        var local := xy - Vector2i(pos.r, pos.g - pos.b - span.g)
        if not Rect2i(0,0,int(span.r),int(span.g)).has_point(local): continue
        var cell := (local / int(absf(span.b))) % Vector2i(box.b,box.a)
        var actor: Pose = _actors.get(face.name)
        if actor and actor.panel:
            cell.x -= actor.panel.shift(cell.y)
            if cell.x < 0 or cell.x >= box.b: continue
        if span.b < 0.: cell.x = int(box.b) - 1 - cell.x
        var hit := {}
        var logical := _logical[i]
        if logical < 0:
            hit = _composer.pick_rank(i,cell)
            if hit.is_empty(): continue
            logical = hit.member
            face = recipe.surfaces[logical]
            cell = hit.cell
            actor = _actors[face.name]
            hit.arrangement = int(face.score.pose[actor.cel])
        elif face.has("score"):
            hit = _composer.owner_at(logical,cell)
            if hit.is_empty(): continue
            hit.arrangement = int(face.score.pose[actor.cel])
        else:
            if not _pick_paint: _pick_paint = paint.get_image()
            var address := Vector2i(box.r,box.g) + cell
            if _pick_paint.get_pixelv(address).a8 < 128: continue
            hit = {"address":address, "source":cell}
        best = depth
        result = hit
        result.actor = face.name
        result.face = logical
        result.cell = [cell.x,cell.y]
        result.address = [hit.address.x,hit.address.y]
        result.source = [hit.source.x,hit.source.y]
        result.pose = actor.cel if actor else 0
        result.flipped = actor.flipped if actor else false
    return result


## Surface positions are unlifted (x, depth). A missed query returns an empty dictionary.
func surface_at(at: Vector2) -> Dictionary:
    if not _surface: return {}
    return _surface.sample(at, climate(roundi(_ms)))


func footstep(at: Vector2, strength := 1., facing := 1, size := 1.) -> bool:
    if not _surface: return false
    if _journal: _journal.record(self,&"footstep",[at,strength,facing,size])
    var hit := _surface.step(at, strength, facing, size, climate(roundi(_ms)))
    if hit and not defer_updates: _surface.upload()
    return hit


## Sweep between two world marks. Only a low segment reaches the surface.
func sweep_surface(a: Vector3, b: Vector3, strength := 1.) -> bool:
    if not _surface: return false
    if _journal: _journal.record(self,&"sweep_surface",[a,b,strength])
    var hit := _surface.sweep(a, b, strength, climate(roundi(_ms)))
    if hit and not defer_updates: _surface.upload()
    return hit


func reset_interactions() -> void:
    if not _surface: return
    if _journal: _journal.record(self,&"reset_interactions",[])
    _surface.reset()
    _sweeping = false
    _remainder = 0.
    _refresh()


## Place a named sprite by its registered pivot, including the blank pixels in its sheet.
func place_actor(id: String, contact: Vector2i, lift := 0) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id and spec.kind == "actor":
            if spec.has("attach") or spec.has("drift"): return false
            var bottom := lift + int(spec.pivot[1]) * int(spec.scale) - int(spec.span[1])
            # A falling stamp needs a complete page down to the ground. Keep its rank on failure.
            if spec.has("drip") and bottom > 0: return false
            if _journal: _journal.record(self,&"place_actor",[id,contact,lift])
            if not _release_member(id): return false
            var px: int = spec.cell[0] - spec.pivot[0] if spec.flip else spec.pivot[0]
            _actor_overrides[id] = Vector3(contact.x - px * int(spec.scale), contact.y,bottom)
            _refresh()
            return true
    return false


## Flip the drawing, normal map and diffuse transfer about the same foot contact.
func flip_actor(id: String, flipped: bool) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name == id and spec.kind == "actor":
            if _journal: _journal.record(self,&"flip_actor",[id,flipped])
            if not _release_member(id): return false
            _facing[id] = flipped
            _refresh()
            return true
    return false


## Return false for a missing actor or action. Calling this every tick will not restart the action.
func play_actor(id: String, clip: String, restart := false) -> bool:
    for spec: Dictionary in recipe.surfaces:
        if spec.name != id or not spec.has("clips") or not spec.clips.has(clip):
            continue
        if _journal: _journal.record(self,&"play_actor",[id,clip,restart])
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
    if _journal: _journal.record(self,&"pose_actor",[id,ms])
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
        if _journal: _journal.record(self,&"move_light",[id,foot,height])
        _lamp_overrides[id] = Vector3(foot.x, foot.y, maxf(0.,height))
        _refresh()
        return true
    return false


## Tune a light without disturbing its path. A zero power extinguishes its contribution.
func set_light(id: String, color: Color, power: float, radius: float, glow := 1.) -> bool:
    for bulb: Dictionary in recipe.lights:
        if bulb.name == id:
            if _journal: _journal.record(self,&"set_light",[id,color,power,radius,glow])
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
    if _journal: _journal.record(self,&"restore_light",[id])
    _lamp_settings.erase(id)
    _lamp_overrides.erase(id)
    _refresh()


func release_light(id: String) -> void:
    if _journal: _journal.record(self,&"release_light",[id])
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


func _release_lights() -> void:
    if _journal: _journal.record(self,&"_release_lights",[])
    _lamp_overrides.clear()
    _drag = -1


func _toggle_dry() -> void:
    if _journal: _journal.record(self,&"_toggle_dry",[])
    for state: Fabric in _response.values(): state.dry_preview = not state.dry_preview
    _refresh()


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
        _release_lights()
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
            KEY_W: _toggle_dry()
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
                if _field:
                    _field.held.clear()
                    _field.live.clear()
                    _field.next_id = 1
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
                if _vfx: _vfx.changes.clear()
                _freeze_at = -1
                view = "lit"
                bounce = _default_bounce
                _ms = 0.
                _update(0)
                if _journal: _journal.begin(self)
