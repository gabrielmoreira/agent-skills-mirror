## One horizontal, bounded patch. The weather selects which material is
## visible. Impressions stay in the patch until the caller explicitly resets it.
extends RefCounted

const Shallows = preload("stage_shallows.gd")
const Drift = preload("stage_drift.gd")
const DT := 1. / 60.
var bounds: Rect2i
var lift: float
var texture: ImageTexture
var loose := {}
var _bed: PackedByteArray
var _field: Shallows
var _image: Image
var _snow: bool
var _dirty := true
var _plants := {}


func _init(spec: Dictionary, faces: Array) -> void:
    var area: Array = spec.area
    bounds = Rect2i(area[0], area[1], area[2], area[3])
    lift = spec.lift
    _snow = spec.snow
    _bed = Marshalls.base64_to_raw(spec.bed)
    _field = Shallows.new(bounds.size, _bed)
    _image = Image.create_empty(bounds.size.x+2, bounds.size.y+2, false, Image.FORMAT_RGBAF)
    texture = ImageTexture.create_from_image(_image)
    for face: Dictionary in faces:
        if face.has("drift"):
            loose[face.name] = Drift.new(face, lift)


func bind(mat: ShaderMaterial) -> void:
    mat.set_shader_parameter("interaction_map", texture)
    mat.set_shader_parameter("interaction_area", Vector4(bounds.position.x, bounds.position.y,
        bounds.size.x, bounds.size.y))


func reset() -> void:
    _field.clear_water()
    _field.ink.fill(0.)
    _plants.clear()
    for item: Drift in loose.values(): item.reset()
    _dirty = true


func upload() -> void:
    if not _dirty: return
    _image.set_data(bounds.size.x+2, bounds.size.y+2, false, Image.FORMAT_RGBAF, _field.ink.to_byte_array())
    texture.update(_image)
    _dirty = false


func _flag(p: Vector2i) -> int:
    if not bounds.has_point(p): return 0
    var u := p-bounds.position
    return _bed[(u.x+u.y*bounds.size.x)*2]


func solid(at: Vector2) -> bool:
    return _flag(Vector2i(at.floor())) != 0


func _cell(p: Vector2i) -> Vector2i:
    return p - bounds.position + Vector2i.ONE


func _index(p: Vector2i) -> int:
    var cell := _cell(p)
    return cell.x + cell.y * _field.stride


func sample(at: Vector2, weather: Dictionary) -> Dictionary:
    if not at.is_finite() or not solid(at): return {}
    var p := Vector2i(at.floor())
    var i := _index(p)
    var amount := float(weather.wet)*(1.-float(weather.cover))
    return {"lift":lift, "covered":_flag(p)==1,
        "water":maxf(0.,_field.wet[i]+_field.ink[4*i])*amount,
        "velocity":_field.velocity(i)*amount,
        "pressure":_field.ink[4*i+2], "bank":_field.ink[4*i+3]}


func _bank(p: Vector2i, amount: float) -> void:
    if amount <= 0. or _flag(p) != 3: return
    var i := 4*_index(p)
    _field.ink[i+3] = minf(1.,_field.ink[i+3] + amount*(1.-_field.ink[i+2]))


func _press(p: Vector2i, load_value: float, direction: Vector2i, reach: int, weather: Dictionary) -> float:
    if load_value <= 0. or _flag(p) != 3: return 0.
    var i := _index(p)
    var cover := float(weather.cover)
    var push := float(weather.wet)*(1.-cover)*load_value
    if push > .001 and _field.wet[i] > 0.:
        _field.displace(_cell(p), push, direction, reach)
        _dirty = true
    if not _snow or cover < .01: return 0.
    var j := 4*i+2
    var pressure := minf(1., load_value)
    var before := _field.ink[j]
    var moved := maxf(0.,pressure-before) + pressure*_field.ink[j+1]
    _field.ink[j] = maxf(before, pressure)
    _field.ink[j+1] *= 1.-pressure
    _dirty = true
    return moved


func land(at: Vector2, strength: float, weather: Dictionary) -> void:
    _press(Vector2i(at.floor()), strength, Vector2i.RIGHT, 1, weather)


func step(at: Vector2, strength: float, facing: int, size: float, weather: Dictionary) -> bool:
    if not at.is_finite() or not is_finite(strength) or not is_finite(size): return false
    if strength <= 0. or size <= 0. or not solid(at): return false
    var origin := Vector2i(at.floor())
    var side := -1 if facing < 0 else 1
    var force := minf(2., strength)
    var scale := clampf(size, .5, 4.)
    for item: Drift in loose.values():
        item.toss(Vector3(at.x,at.y,lift), Vector2(side,0), force)
    if _flag(origin) != 3: return true
    # Heel and forefoot are separate pressure lobes. Compact the sole first,
    # then pile part of the displaced powder past the edges of the print.
    var radius := ceili(1.5*scale)
    var moved := 0.
    var heel_end := floori(2.*scale)+1
    var toe_end := floori(3.*scale)+1
    for u in range(1-heel_end, toe_end):
        var x := float(u)/scale
        var heel := exp(-.72*(x+1.35)*(x+1.35))
        var toe := exp(-.37*(x-1.94)*(x-1.94))
        var weight := force*minf(1.,.11+.95*maxf(heel,toe))
        var column := origin+Vector2i(u*side,0)
        var direction := Vector2i(side if u >= 0 else -side,0)
        var reach := maxi(2,toe_end-u if u >= 0 else heel_end+u)
        var spread := 0.
        for v in range(1-radius,radius):
            var width := maxf(0.,1.-(.37+.05*absf(x-1.))*v*v/(scale*scale))
            spread += _press(column+Vector2i(0,v), weight*width, direction, reach, weather)
        moved += spread
        _bank(column+Vector2i(0,radius), spread*.165)
        _bank(column-Vector2i(0,radius), spread*.128)
    _bank(origin+Vector2i(toe_end*side,0), moved*.05)
    _bank(origin-Vector2i(heel_end*side,0), moved*.022)
    return true


func plant(actor, weather: Dictionary) -> void:
    var marks: Dictionary = actor.frame.get("contacts", {})
    var held: Dictionary = _plants.get(actor.spec.name, {})
    for name: String in actor.spec.footsteps:
        if not marks.has(name):
            held.erase(name)
            continue
        var p: Vector3 = actor.point(marks[name])
        if absf(p.z-lift) > 1.:
            held.erase(name)
        elif not held.has(name):
            step(Vector2(p.x,p.y), 1., -1 if actor.flipped else 1, actor.spec.scale, weather)
            held[name] = true
    _plants[actor.spec.name] = held


func sweep(a: Vector3, b: Vector3, strength: float, weather: Dictionary) -> bool:
    if not a.is_finite() or not b.is_finite() or not is_finite(strength) or strength <= 0.: return false
    var delta := b-a
    if not is_finite(delta.length_squared()) or delta.length_squared() < .0001: return false
    var force := minf(2.,strength)
    var axis := Vector2(delta.x,delta.y).normalized()
    var touched := false
    for item: Drift in loose.values():
        var near := Geometry3D.get_closest_point_to_segment(item.at,a,b)
        if item.toss(near, axis, force): touched = true
    # Clip the stroke in all three dimensions before rasterizing it. A fast
    # swing can cross the entire patch between samples. A high guard misses.
    var low := Vector3(bounds.position.x,bounds.position.y,lift-1.)
    var high := Vector3(bounds.end.x,bounds.end.y,lift+4.)
    var start := 0.
    var end := 1.
    for k in 3:
        if absf(delta[k]) < .00001:
            if a[k] < low[k] or a[k] >= high[k]: return touched
            continue
        var u := (low[k]-a[k])/delta[k]
        var v := (high[k]-a[k])/delta[k]
        start = maxf(start,minf(u,v))
        end = minf(end,maxf(u,v))
        if end < start: return touched
    var steps := maxi(1,ceili((end-start)*maxf(absf(delta.x),absf(delta.y))))
    # Visit a cell from its lowest end. A plunging tip can travel through
    # the whole film without changing its projected column or depth row.
    if delta.z < 0.:
        var saved := start
        start = end
        end = saved
    var across := Vector2i.DOWN if absf(delta.x) >= absf(delta.y) else Vector2i.RIGHT
    var previous := Vector2i.MAX
    for n in steps+1:
        var p := a+delta*lerpf(start,end,float(n)/steps)
        var cell := Vector2i(floori(p.x),floori(p.y))
        if cell == previous or _flag(cell) != 3: continue
        previous = cell
        var power := force*(1.-.24*maxf(0.,p.z-lift))
        var moved := _press(cell,power,across,0,weather)
        _bank(cell+across, moved*.31)
        _bank(cell-across, moved*.21)
        touched = true
    return touched


func advance(weather: Dictionary) -> void:
    if _field.integrate(): _dirty = true
    for item: Drift in loose.values():
        item.advance(DT,self,weather)


func load_water(water: Dictionary) -> void:
    _field.load_water(water)
    _dirty = true
