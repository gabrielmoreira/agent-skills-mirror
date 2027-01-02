## Response of one actor to the stage's rain and wind. Durations are in ms.
## The two water stores represent exposed fibers and slower sheltered folds.
extends RefCounted

const LOSS := Vector3(.74, .69, .60)
# Values cross the single-precision Vector3 boundary. At an exact half
# step, choose the higher drawing just as the portable layout does.
const WIND_EPSILON := 1.0e-7
var water := Vector3.ZERO
var breeze := 0.
var reversed := false
var first := 0
var forced := -1.
var dry_preview := false
var impulse := 0.
var _fabric: Dictionary
var _wind: Dictionary
var _track: Array
var _period: int
var _raw := Vector3.ZERO
var _anchor := Vector3.ZERO
var _previous := 0
var _contact := Vector3.ZERO
var _entry := Vector3.ZERO
var _entry_ms := 0
var _checkpoint := Vector3.ZERO
var _cursor := -1


func _init(spec: Dictionary, period: int) -> void:
    _fabric = spec.get("fabric", {})
    _wind = spec.get("wind", spec.get("drape", {}))
    _track = spec.get("weather_track", [])
    _period = period


func has_fabric() -> bool:
    return not _fabric.is_empty()


func has_wind() -> bool:
    return not _wind.is_empty()


func remember(channel: String) -> void:
    if channel == "rain":
        _anchor.x = _raw.x
        _anchor.y = _raw.y
    elif channel == "wind":
        _anchor.z = _raw.z
    if channel == "rain" or channel == "wind":
        _cursor = -1


func reset() -> void:
    _cursor = -1
    forced = -1.
    dry_preview = false
    impulse = 0.


func _step(v: Vector3, rain: float, wind: float, dt: float) -> Vector3:
    if not _fabric.is_empty():
        var soak := 3. * rain / float(_fabric.soak_ms)
        var dry := 3. * (1.-rain) / float(_fabric.dry_ms)
        var slow := .44*soak + .50*dry
        v.x = lerpf(v.x, soak/(soak+dry), 1.-exp(-(soak+dry)*dt))
        v.y = lerpf(v.y, .44*soak/slow, 1.-exp(-slow*dt))
    if not _wind.is_empty():
        var lag := float(_wind.response_ms)
        v.z = lerpf(v.z, wind, 1.-exp(-dt/lag)) if lag > 0. else wind
    return v


func _plan(ms: int, rain: float, wind: float) -> Vector3:
    if _track.is_empty():
        return _step(Vector3(0., 0., wind), rain, wind, maxf(0., ms))
    var t := posmod(ms, _period)
    var lo := 0
    var hi := _track.size()
    while hi - lo > 1:
        var k := (lo + hi) >> 1
        if _track[k][0] <= t: lo = k
        else: hi = k
    var sample: Array = _track[lo]
    return _step(Vector3(sample[3], sample[4], sample[5]), sample[1], sample[2], t-sample[0])


# Re-evaluate the override from its start. Identical times always agree whether
# they were reached by one long step, a hundred short ones, or a backward seek.
func _override(change: Dictionary, ms: int, is_rain: bool) -> Vector3:
    var elapsed := maxf(0., float(ms)-change.start)
    var ramp := .48 * float(change.span)
    var v := _anchor
    var count := 16
    if ramp > 0.:
        var step := ramp / count
        for i in count:
            var dt := clampf(elapsed-i*step,0.,step)
            if dt <= 0.: break
            var u := smoothstep(0.,1.,(i+.5)/count)
            var a := lerpf(change.initial,change.target,u)
            v = _step(v, a if is_rain else 0., 0. if is_rain else a, dt)
    if elapsed > ramp:
        var last: float = change.target
        v = _step(v, last if is_rain else 0., 0. if is_rain else last, elapsed-ramp)
    return v


# Live contact and weather edits have no authored exposure track. Integrate
# the actual upwind ray on a fixed grid from the edit. Keep the last complete
# interval for ordinary playback, so partial frames never feed into the next.
func _live(ms: int, point: Vector3, rain_at: Callable) -> Vector3:
    if _cursor < 0 or point != _contact:
        _entry = _raw
        _entry_ms = _previous
        _contact = point
        _cursor = -1
    if _cursor < 0 or ms < _cursor:
        _checkpoint = _entry
        _cursor = _entry_ms
    var dt := ms - _cursor
    if dt <= 0: return _checkpoint
    # Bound one exceptionally long jump. After 14 response times even the
    # slowest water store has forgotten the previous contact.
    var memory := 14 * maxi(_fabric.dry_ms, _fabric.soak_ms)
    if dt > memory:
        dt = memory
        _cursor = ms - dt
        _checkpoint = Vector3.ZERO
    var step := maxi(8, ceili(float(dt)/2048.))
    while _cursor + step <= ms:
        var rain: float = rain_at.call(_cursor + (step >> 1), point)
        _checkpoint = _step(_checkpoint, rain, 0., step)
        _cursor += step
    if _cursor == ms: return _checkpoint
    var tail: float = rain_at.call(_cursor + ((ms-_cursor) >> 1), point)
    return _step(_checkpoint, tail, 0., ms-_cursor)


func filtered_wind(ms: int, base: float, overrides: Dictionary) -> float:
    if _wind.response_ms == 0: return base
    if overrides.has("wind"): return _override(overrides.wind,ms,false).z
    return _plan(ms,0.,base).z if not _track.is_empty() else base


func signed_row(air: float, flipped: bool, saturation := 0.) -> int:
    var strength: float = minf(1.,absf(air)*_wind.gain)*(1.-_wind.wet_weight*saturation)
    var center := int(_wind.groups) >> 1
    var delta := floori(.5 + (strength+WIND_EPSILON)*center)
    var left := (air < 0.) != flipped
    return (center - delta if left else center + delta) * int(_wind.phases)


func update(ms: int, weather: Dictionary, overrides: Dictionary, covered: bool,
        point: Vector3, rain_at: Callable, flipped := false, bend := NAN) -> void:
    var v := _plan(ms, 0. if covered else weather.rain, weather.wind)
    if not _wind.is_empty() and overrides.has("wind"):
        v.z = _override(overrides.wind, ms, false).z
    if not _wind.is_empty() and _wind.response_ms == 0:
        v.z = weather.wind
    if not _fabric.is_empty():
        if rain_at.is_valid():
            var site := _live(ms, point, rain_at)
            v.x = site.x
            v.y = site.y
        else:
            _cursor = -1
            if overrides.has("rain"):
                var changed := _override(overrides.rain, ms, true)
                v.x = changed.x
                v.y = changed.y
        var drops := 0. if covered else smoothstep(.015,.70,weather.rain)
        water = Vector3(smoothstep(.08,.88,v.x), smoothstep(.20,.93,v.y), drops)
        if dry_preview: water = Vector3.ZERO
        elif forced >= 0.: water = Vector3.ONE * forced
        water *= float(_fabric.strength)
    if not _wind.is_empty():
        breeze = v.z + impulse if is_nan(bend) else bend
    if _wind.has("groups"):
        if _wind.get("signed",false):
            first = signed_row(breeze,flipped,water.x)
            reversed = false
        else:
            var strength: float = minf(1., absf(breeze)*_wind.gain)*(1.-_wind.wet_weight*water.x)
            first = floori(.5 + (strength+WIND_EPSILON)*(_wind.groups-1))*int(_wind.phases)
            reversed = breeze*_wind.direction < -WIND_EPSILON
    _raw = v
    _previous = ms


func patch(source: Array, loss: Array) -> Array:
    var result := source.duplicate()
    for c in 6:
        var k := c if c < 3 else c + 3
        var amount: float = LOSS[c % 3]*(water.x*loss[k]+water.y*loss[k+3])
        result[c+3] = maxf(0.,source[c+3]-amount)
    return result


## _entry and _checkpoint retain the partial exposure history underneath a moving roof.
func snapshot() -> Dictionary:
    return {"forced":forced, "dry":dry_preview, "impulse":impulse, "raw":_raw, "anchor":_anchor,
        "previous":_previous, "contact":_contact, "entry":_entry, "entry_ms":_entry_ms,
        "checkpoint":_checkpoint, "cursor":_cursor}


func restore(data: Dictionary) -> void:
    forced = data.forced
    dry_preview = data.dry
    impulse = data.impulse
    _raw = data.raw
    _anchor = data.anchor
    _previous = data.previous
    _contact = data.contact
    _entry = data.entry
    _entry_ms = data.entry_ms
    _checkpoint = data.checkpoint
    _cursor = data.cursor
