## Independent, plain-data checkpoints. Validate every part before changing the stage.
extends RefCounted

const SCHEMA := 1
const DT := 1. / 60.


static func fingerprint(stage) -> String:
    var hash_input := HashingContext.new()
    hash_input.start(HashingContext.HASH_SHA256)
    var size := PackedInt32Array(stage.recipe.size)
    if stage._surface:
        size.append_array(PackedInt32Array(stage.recipe.interaction.area))
        size.append(int(stage._surface.lift))
    hash_input.update(size.to_byte_array())
    if stage._surface: hash_input.update(stage._surface._bed)
    return hash_input.finish().hex_encode()


const CONTROLS := [
    "hour","rain","snow","wind","wet","cover","mist","bounce","shadows","reflections",
    "ramp_light","view","probe_lamp","interactive","playing","defer_updates","_manual_hour",
    "_fast_day","_wind_preset","_freeze_at","_environment","_environment_override"
]
const MAPS := {
    "weather":{"initial":0., "target":0., "start":0., "span":0.},
    "actor_overrides":Vector3.ZERO, "facing":false, "overrides":0, "actions":{"clip":"", "start":0},
    "lamp_overrides":Vector3.ZERO, "surface_light":Color.WHITE,
}
const LAMP := {"color":[0,0,0], "power":0., "range":0., "glow":0.}
const GUST := {"id":0, "at_ms":0, "from_x":0., "speed":0., "gain":0., "slant":0., "shape":0}


static func controls(stage) -> Dictionary:
    var values := {}
    for key in CONTROLS: values[key] = stage.get(key)
    return values


static func save(stage) -> Dictionary:
    var surface = stage._surface
    var edits := {"controls":controls(stage), "separate":stage._separate.duplicate(), "lamp_settings":{}}
    for key in MAPS: edits[key] = stage.get("_"+key).duplicate(true)
    if stage._vfx: edits.vfx = stage._vfx.changes.duplicate(true)
    for id: String in stage._lamp_settings:
        # Keep the host edit independent of the recipe's attachment and orbit data.
        var bulb: Dictionary = stage._lamp_settings[id]
        edits.lamp_settings[id] = {"color":bulb.color.duplicate(), "power":bulb.power,
            "range":bulb.range, "glow":bulb.glow}
    var cloth := {}
    for id: String in stage._response: cloth[id] = stage._response[id].snapshot()
    var loose := {}
    if surface:
        for id: String in surface.loose: loose[id] = surface.loose[id].snapshot()
    return {"schema":SCHEMA, "fingerprint":fingerprint(stage), "ms":stage._ms,
        "remainder":stage._remainder, "water":surface._field.save_water() if surface else {},
        "plants":surface._plants.duplicate(true) if surface else {}, "loose":loose, "cloth":cloth,
        "overrides":edits, "gusts":stage._field.live.duplicate(true) if stage._field else []}


static func _matches(value, example) -> bool:
    if typeof(value) != typeof(example): return false
    match typeof(value):
        TYPE_DICTIONARY:
            if value.size() != example.size(): return false
            for key in example:
                if not _matches(value.get(key),example[key]): return false
        TYPE_ARRAY:
            if value.size() != example.size(): return false
            for i: int in example.size():
                if not _matches(value[i],example[i]): return false
        TYPE_FLOAT: return is_finite(value)
        TYPE_VECTOR3: return value.is_finite()
        TYPE_COLOR:
            for i in 4:
                if not is_finite(value[i]): return false
    return true


static func _edits_ok(stage, edits: Dictionary) -> bool:
    if not _matches(edits.get("controls"),controls(stage)): return false
    if edits.controls.view not in stage.VIEWS or edits.controls.probe_lamp not in range(8): return false
    if not edits.get("lamp_settings") is Dictionary or not edits.get("separate") is Array: return false
    if stage._vfx:
        if not edits.get("vfx") is Dictionary: return false
        for id in edits.vfx:
            var change = edits.vfx[id]
            if not id is String or not _matches(change, stage._vfx.LOCKED): return false
            if change.ms < 0 or not stage._vfx.accepts(id, change.at): return false
    elif edits.has("vfx"):
        return false
    var bulbs := {}
    for light: Dictionary in stage.recipe.lights: bulbs[light.name] = light
    for id in edits.lamp_settings:
        if not id is String or not bulbs.has(id) or not _matches(edits.lamp_settings[id],LAMP):
            return false
    for key in MAPS:
        if not edits.get(key) is Dictionary: return false
        for id in edits[key]:
            if not id is String or not _matches(edits[key][id],MAPS[key]): return false
            match key:
                "weather":
                    if id not in ["rain","snow","wet","cover","wind","mist"]: return false
                "lamp_overrides":
                    if not bulbs.has(id) or bulbs[id].has("attach"): return false
                "surface_light":
                    if not stage.recipe.surfaces.any(func(face): return face.name == id): return false
                "actions":
                    if not stage._actors.has(id): return false
                    var clips: Dictionary = stage._actors[id].spec.get("clips",{})
                    if not clips.has(edits.actions[id].clip): return false
                "actor_overrides","facing":
                    if not stage._actors.has(id): return false
    if edits.separate.size() > stage.recipe.get("spares",[]).size(): return false
    var members := {}
    for face: Dictionary in stage.recipe.get("faces",[]):
        for index in face.get("members",[]): members[stage.recipe.surfaces[index].name] = true
    for id in edits.separate:
        if not id is String or not members.erase(id): return false
    for id in members:
        if edits.actor_overrides.has(id) or edits.facing.has(id) or edits.surface_light.has(id):
            return false
    return true


static func _surface_ok(stage, data: Dictionary) -> bool:
    var surface = stage._surface
    if not surface:
        return data.water.is_empty() and data.loose.is_empty() and data.plants.is_empty()
    if not surface._field.accepts(data.water) or data.loose.size() != surface.loose.size(): return false
    for id: String in surface.loose:
        var body = data.loose.get(id)
        if not _matches(body,surface.loose[id].snapshot()): return false
        if not surface.solid(Vector2(body.at.x,body.at.y)) or body.at.z < surface.lift: return false
    for id in data.plants:
        if not id is String or not stage._actors.has(id) or not data.plants[id] is Dictionary:
            return false
        var feet = stage._actors[id].spec.get("footsteps")
        if not feet is Array: return false
        for foot in data.plants[id]:
            if not foot is String or foot not in feet or not data.plants[id][foot] is bool: return false
    return true


static func accepts(stage, data: Dictionary) -> bool:
    if not data.get("schema") is int or data.schema != SCHEMA: return false
    if not data.get("fingerprint") is String or data.fingerprint != fingerprint(stage): return false
    if not data.get("ms") is float or not is_finite(data.ms): return false
    if not data.get("remainder") is float or not is_finite(data.remainder): return false
    if data.remainder < -1.e-9 or data.remainder >= DT: return false
    for key in ["water","plants","loose","cloth","overrides"]:
        if not data.get(key) is Dictionary: return false
    if not _surface_ok(stage,data) or not _edits_ok(stage,data.overrides): return false
    if data.cloth.size() != stage._response.size(): return false
    for id: String in stage._response:
        if not _matches(data.cloth.get(id),stage._response[id].snapshot()): return false
    if not data.get("gusts") is Array: return false
    for i: int in data.gusts.size():
        var gust = data.gusts[i]
        if not stage._field or not _matches(gust,GUST): return false
        if gust.id != i+1 or gust.at_ms < 0 or gust.speed == 0.: return false
        if gust.shape < 0 or gust.shape >= stage._field.data.shapes.size(): return false
    return true


static func restore(stage, data: Dictionary) -> bool:
    if not accepts(stage,data): return false
    stage._ms = data.ms
    stage._remainder = data.remainder
    if stage._surface:
        stage._surface.load_water(data.water)
        stage._surface._plants = data.plants.duplicate(true)
        for id: String in data.loose: stage._surface.loose[id].restore(data.loose[id])
    var edits: Dictionary = data.overrides
    for key in CONTROLS: stage.set(key,edits.controls[key])
    for key in MAPS: stage.set("_"+key,edits[key].duplicate(true))
    if stage._vfx: stage._vfx.changes = edits.vfx.duplicate(true)
    stage._lamp_settings.clear()
    for bulb: Dictionary in stage.recipe.lights:
        if edits.lamp_settings.has(bulb.name):
            var changed := bulb.duplicate()
            changed.merge(edits.lamp_settings[bulb.name].duplicate(true),true)
            stage._lamp_settings[bulb.name] = changed
    if stage._field:
        stage._field.live = data.gusts.duplicate(true)
        stage._field.next_id = data.gusts.size()+1
        stage._field.held.clear()
    stage._drag = -1
    stage._sweeping = false
    for id: String in data.cloth: stage._response[id].restore(data.cloth[id])
    if stage._separate != edits.separate:
        stage._separate.assign(edits.separate)
        stage._configure(stage.recipe,false)
    else:
        for bank in stage._fixed_banks.values():
            bank.last_wind = INF
            bank.last_bend = INF
        stage._update(roundi(stage._ms))
    # A redraw may have evaluated a deferred weather edit or touched a held wind bank.
    # Preserve the integration cursor at exactly the point in the host's call sequence.
    for id: String in data.cloth: stage._response[id].restore(data.cloth[id])
    return true


# Ticks locate checkpoints. Keep the sub-tick start time and original duration as well:
# a contact or host override can occur between successive 60 Hz simulation steps.
const INTERVAL := 120
const EPS_MS := .000001
var events: Array[Dictionary] = []
var checkpoints: Array[Dictionary] = []
var replaying := false
var _start := 0.
var _end := 0.
var _cursor := -1
var _last := {}


func _tick(ms: float) -> int:
    return floori((ms-_start+EPS_MS)*.060)


func _mark(stage) -> void:
    checkpoints.append({"tick":_tick(stage._ms), "at":stage._ms, "index":events.size(),
        "state":save(stage)})


func begin(stage) -> void:
    events.clear()
    checkpoints.clear()
    _start = stage._ms
    _end = _start
    _cursor = -1
    _last = controls(stage)
    _mark(stage)


func _append(stage, method: StringName, args: Array) -> void:
    events.append({"tick":_tick(stage._ms), "at":stage._ms, "method":method, "args":args})


func _prepare(stage) -> void:
    if _cursor >= 0:
        # The first edit after a rewind starts a new future at the exact requested time.
        events.resize(_cursor)
        while checkpoints.size() > 1 and checkpoints.back().at >= stage._ms-EPS_MS:
            checkpoints.pop_back()
        if not events.is_empty():
            var previous: Dictionary = events.back()
            if previous.method == &"advance" and previous.at+previous.args[0]*1000. > stage._ms+EPS_MS:
                previous.args[0] = (stage._ms-previous.at)*.001
        _cursor = -1
        _end = stage._ms
        _mark(stage)
    var current := controls(stage)
    if current != _last:
        var changed := {}
        for key in CONTROLS:
            if current[key] != _last[key]: changed[key] = current[key]
        _append(stage,&"controls",[changed])
        _last = current


func record(stage, method: StringName, args: Array) -> void:
    if replaying: return
    _prepare(stage)
    _append(stage,method,args.duplicate(true))


func advance(stage, seconds: float) -> void:
    _prepare(stage)
    while true:
        @warning_ignore("integer_division")
        var next := (_tick(stage._ms) / INTERVAL + 1) * INTERVAL
        var span := seconds
        var final_tick := _tick(stage._ms + seconds * 1000.)
        # Keep the host's exact delta when it ends inside the checkpoint tick.
        # Large calls are bounded so a single long advance cannot skip checkpoints.
        if final_tick > next:
            span = maxf(0., (_start+next*(1000./60.)-stage._ms)*.001)
        _append(stage,&"advance",[span])
        stage._advance(span)
        _end = stage._ms
        if _tick(_end) >= next: _mark(stage)
        if span >= seconds: break
        seconds -= span
    _last = controls(stage)


func seek(stage, ms: float) -> bool:
    if not is_finite(ms) or ms < _start-EPS_MS or ms > _end+EPS_MS: return false
    var i := checkpoints.size()-1
    while i > 0 and checkpoints[i].at > ms+EPS_MS: i -= 1
    var point: Dictionary = checkpoints[i]
    replaying = true
    if not restore(stage,point.state):
        replaying = false
        return false
    var index := int(point.index)
    while index < events.size():
        var event: Dictionary = events[index]
        if event.at > ms+EPS_MS: break
        var args: Array = event.args
        if event.method == &"advance":
            if event.at + args[0]*1000. > ms+EPS_MS:
                if ms > event.at+EPS_MS:
                    stage._advance((ms-event.at)*.001)
                    index += 1
                break
            stage._advance(args[0])
        elif event.method == &"controls":
            for key in args[0]: stage.set(key,args[0][key])
        else:
            # Only events recorded internally from the public methods reach this path.
            # No callable names or arguments come from a loaded save file.
            stage.callv(event.method,args)
        index += 1
    replaying = false
    _cursor = index if ms < _end-EPS_MS else -1
    _last = controls(stage)
    return true
