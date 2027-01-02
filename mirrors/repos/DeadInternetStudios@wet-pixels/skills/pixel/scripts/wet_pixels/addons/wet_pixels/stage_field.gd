## Evaluate precomputed gust responses at a world contact, independent of seek order.
extends RefCounted

const STEP_MS := 1000. / 30.
var data: Dictionary
var cycle: int
var horizon: int
var live: Array = []
var next_id := 1
var held := {}
var reads := 0
const RING_MS := 800
var sources: Array[Dictionary] = []
var rings: Array = []


func _init(recipe: Dictionary) -> void:
    data = recipe.field
    cycle = recipe.cycle_ms
    horizon = recipe.horizon
    for spec: Dictionary in recipe.surfaces:
        if spec.has("drip"): sources.append(spec)


func add(at_ms: int, from_x: float, speed: float, gain: float, shape: int) -> int:
    if at_ms < 0 or speed == 0. or shape < 0 or shape >= data.shapes.size(): return -1
    if not is_finite(from_x) or not is_finite(speed) or not is_finite(gain): return -1
    var id := next_id
    next_id += 1
    held.clear()
    live.append({"id":id,"at_ms":at_ms,"from_x":from_x,"speed":speed,"gain":gain,
        "slant":0.,"shape":shape})
    return id


static func clock(spec: Dictionary, ms: int) -> int:
    var t := ms + int(spec.offset_ms)
    var bend: Dictionary = spec.wind.bend
    if bend.has("hold_ms"): return t - posmod(t,int(bend.hold_ms))
    var local := posmod(t,int(spec.wind.period_ms))
    var starts: Array = bend.starts
    return t - local + int(starts[starts.bsearch(local,false)-1])


static func _curve(states: Array, ms: float) -> float:
    if ms <= 0. or ms >= states.size()*STEP_MS: return 0.
    var value := ms / STEP_MS
    var i := floori(value)
    if i >= states.size(): return 0.
    var t := value - i
    var x := 0. if i == 0 else float(states[i-1][0])
    var v := 0. if i == 0 else float(states[i-1][1])
    var y := float(states[i][0])
    var u := float(states[i][1])
    return x + t*t*(3.-2.*t)*(y-x) + t*(1.-t)*((1.-t)*v-t*u)/30.


func _gust(gust: Dictionary, point: Vector2, ms: int, bend: Dictionary, repeat: bool) -> float:
    var speed := float(gust.speed)
    var delay := (point.x-float(gust.from_x))/speed + float(gust.slant)*(point.y-horizon)/absf(speed)
    if delay < 0.: return 0.
    var age := float(ms)-float(gust.at_ms)-1000.*delay
    if not is_finite(age): return 0.
    if repeat and cycle > 0: age = fposmod(age,cycle)
    if age <= 0.: return 0.
    var index := int(gust.shape)
    if not bend.is_empty():
        return float(gust.gain) * _curve(data.curves[bend.curves[index]],age)
    var shape: Array = data.shapes[index]
    var until := float(shape[0]+shape[1]+shape[2])-age
    return float(gust.gain) * clampf(minf(age/shape[0],until/shape[2]),0.,1.)


func sample(point: Vector2, ms: int, base: float, bend: Dictionary = {}) -> float:
    if not bend.is_empty(): reads += 1
    var q := base
    for gust: Dictionary in data.gusts:
        q += _gust(gust,point,ms,bend,true)
    for gust: Dictionary in live:
        q += _gust(gust,point,ms,bend,false)
    return clampf(q,-1.,1.)


## One search per actor. At the seam the last release in the previous cycle may still be airborne.
func _releases(timer: Dictionary, after: float, through: float) -> Array[int]:
    var times: Array = timer.release_ms
    var result: Array[int] = []
    if not cycle:
        var first := int(times[0])
        var period := int(timer.interval_ms)
        var t := floori(through)
        t -= posmod(t-first,period)
        while t >= first and t > after:
            result.append(t)
            t -= period
        return result
    var base := floori(through/cycle)*cycle
    var i := times.bsearch(floori(through)-base,false)
    while true:
        if not i:
            base -= cycle
            i = times.size()
        i -= 1
        var t := base + int(times[i])
        if t <= after: break
        result.append(t)
    return result


func _flights(stage, spec: Dictionary, after: float, through: float) -> Array:
    var timer: Dictionary = spec.drip
    var scale := int(spec.scale)
    var pos: Vector3 = stage._actor_overrides.get(spec.name,Vector3(spec.left,spec.depth,spec.lift))
    var flipped: bool = stage._facing.get(spec.name,spec.flip)
    var width := int(spec.cell[0])
    var pivot := int(spec.pivot[0])
    var left := int(pos.x)
    if flipped != spec.flip: left += (2*pivot-width)*scale*(1 if flipped else -1)
    var top := int(pos.z)+int(spec.span[1])
    var limit := int(timer.max_fall_ms)
    if pos.z != spec.lift: limit = ceili(sqrt(maxf(top,0.)/150.)*1000.)
    var result := []
    for t: int in _releases(timer,after-limit,through):
        var socket: Array = stage._drop_socket(spec,t,left,int(pos.y),flipped)
        var x := clampi(int(socket[0])-int(flipped),0,width-1)
        var height := top - int(socket[1])*scale
        if height <= 0: continue
        var landing := t + 1000.*sqrt(height/150.)
        if landing <= after: continue
        var at := Vector2(left+(width-1-x if flipped else x)*scale,pos.y)
        var cell := Vector2i(x,socket[1])
        result.append({"t":t,"landing":landing,"at":at,"cell":cell,"size":timer.size,"id":spec.name})
    return result


func impacts(stage, after: float, through: float) -> Array:
    var result := []
    for spec: Dictionary in sources:
        for fall: Dictionary in _flights(stage,spec,after,through):
            if fall.landing <= through: result.append(fall)
    result.sort_custom(func(a,b): return a.landing < b.landing)
    return result


func submit(stage, ms: int, table: Image) -> int:
    rings.clear()
    for spec: Dictionary in sources:
        var points := []
        for fall: Dictionary in _flights(stage,spec,ms-RING_MS,ms):
            var age: float = ms-fall.landing
            if age < 0.:
                var seconds: float = (ms-fall.t)/1000.
                points.append(fall.cell+Vector2i(0,floori(150.*seconds*seconds/spec.scale)))
            else:
                rings.append([fall.at.x,fall.at.y,age,fall.size])
        stage._composer.stamp(stage._actor_ids[spec.name],points)
    rings.sort_custom(func(a,b): return a[2] < b[2])
    if rings.size() > 8: rings.resize(8)
    for i: int in rings.size():
        var ring: Array = rings[i]
        table.set_pixel(i%4,table.get_height()-2+(i>>2),Color(ring[0],ring[1],ring[2],ring[3]))
    return rings.size()
