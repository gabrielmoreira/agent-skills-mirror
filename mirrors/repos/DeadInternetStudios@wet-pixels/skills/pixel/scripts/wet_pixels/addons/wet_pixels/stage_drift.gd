## A light loose sprite keeps its own momentum and moisture between impacts.
## Position and velocity use (x, projected depth, lift), in stage pixels.
extends RefCounted

var at: Vector3
var velocity := Vector3.ZERO
var settled := false
var moisture := 0.
var _origin: Vector3
var _floor: float
var _seed: float
var _clock := 0.
var _held := 0.
var _fall: float
var _gain: float


func _init(spec: Dictionary, height: float) -> void:
    var px: int = spec.cell[0]-spec.pivot[0] if spec.flip else spec.pivot[0]
    _origin = Vector3(spec.left+px*spec.scale, spec.depth,
        spec.lift+spec.span[1]-spec.pivot[1]*spec.scale)
    _floor = height
    _seed = float(posmod(String(spec.name).hash(), 701)) * .037
    _fall = spec.drift.fall_speed
    _gain = spec.drift.wind_gain
    reset()


func reset() -> void:
    at = _origin
    settled = at.z <= _floor
    velocity = Vector3.ZERO
    moisture = 0.
    _clock = 0.
    _held = 0.


func offset() -> Vector3:
    return Vector3(floorf(at.x), floorf(at.y), roundf(at.z)) - _origin


func toss(origin: Vector3, dir: Vector2, strength: float) -> bool:
    var d := at-origin
    var distance := Vector3(d.x,d.y*2.,d.z).length()
    if distance >= 10. or strength <= 0.: return false
    var force := sqrt(minf(2.,strength))*(1.-smoothstep(1.,10.,distance))*(1.-.52*moisture)
    if force < .04: return false
    var outward := Vector2(d.x, d.y).normalized()
    velocity.x = clampf(velocity.x+force*(dir.x*42.+outward.x*26.), -108., 108.)
    velocity.y = clampf(velocity.y+force*(dir.y*16.+outward.y*12.), -30., 30.)
    velocity.z = maxf(velocity.z, force*54.)
    settled = false
    _held = 0.
    return true


func advance(dt: float, surface, weather: Dictionary) -> void:
    _clock += dt
    var ground: Dictionary = surface.sample(Vector2(at.x,at.y), weather)
    var rain := 0. if ground.covered else float(weather.rain)
    var afloat := float(ground.water) if settled else 0.
    var target := maxf(rain, minf(1.,afloat*2.))
    moisture = lerpf(moisture, target, 1.-exp(-dt*(3.4 if target > moisture else .38)))
    var phase := _seed + _clock*(3.2+.013*_fall)
    var breeze := float(weather.wind)*_gain*(.83+.24*sin(.71*phase)+.15*sin(1.47*phase))
    if settled:
        _held += dt
        var grip := .64+.75*moisture+.8*float(weather.cover)
        if _held > .4 and absf(breeze) > grip and afloat < .15:
            velocity.z = minf(32., 12.+absf(breeze)*13.)
            settled = false
        else:
            var water_velocity: Vector2 = ground.velocity
            var drift := water_velocity*.82 + Vector2(6.*breeze, .55*sin(phase))
            var flow := drift*minf(1.,afloat*2.)*(1.-float(weather.cover))
            var drag := 5. if afloat > .08 else 17.
            velocity.x = lerpf(velocity.x, flow.x, 1.-exp(-dt*drag))
            velocity.y = lerpf(velocity.y, flow.y, 1.-exp(-dt*drag))
    if not settled:
        var broadside := absf(cos(phase))
        var terminal := _fall*(1.38-.38*broadside+.36*moisture)
        var carry := breeze*(30.+10.*broadside) + 10.*sin(phase)
        velocity.x = lerpf(velocity.x, carry, 1.-exp(-dt*(2.+broadside)))
        velocity.y = lerpf(velocity.y, 3.*sin(phase*.71), 1.-exp(-dt*2.))
        velocity.z = lerpf(velocity.z, -terminal, 1.-exp(-dt*3.1))
        at.z += velocity.z*dt
        if at.z <= _floor:
            at.z = _floor
            settled = true
            _held = 0.
            surface.land(Vector2(at.x,at.y), minf(.25,absf(velocity.z)*.005), weather)
            velocity *= .32
            velocity.z = 0.
    # Trace the move one cell at a time. A bank or a cutout stops a loose
    # sprite without teleporting it to a new source or deleting it on landing.
    var steps := maxi(1, ceili(maxf(absf(velocity.x), absf(velocity.y))*dt))
    for k in steps:
        var x := at.x + velocity.x*dt/steps
        if surface.solid(Vector2(x,at.y)): at.x = x
        else: velocity.x *= -.18
        var z := at.y + velocity.y*dt/steps
        if surface.solid(Vector2(at.x,z)): at.y = z
        else: velocity.y *= -.18


func snapshot() -> Dictionary:
    return {"at":at, "velocity":velocity, "settled":settled, "moisture":moisture,
        "clock":_clock, "held":_held}


func restore(data: Dictionary) -> void:
    at = data.at
    velocity = data.velocity
    settled = data.settled
    moisture = data.moisture
    _clock = data.clock
    _held = data.held
