## Release a small painting from an actual, wind-bent socket. A free
## particle retains its initial conditions through later changes of season.
extends RefCounted

const Pose = preload("blocking.gd")
const Water = preload("water.gd")
const PITCH := .411
const RISE := .911635343764161
var branch: Pose
var particle: Pose
var tips: Dictionary
var beat: float
var period: float
var slot: int
var impulse: Vector3
var gravity: float
var drag: float
var weight: float
var born := -INF
var span := .0
var origin := Vector2.ZERO
var speed := Vector2.ZERO
var air := Vector2.ZERO
var height := .0
var up := .0
var landing := Vector2.ZERO
var anchor := Vector2.ZERO
var index := 0


func _init(site: Pose, row: Array, ordinal: int) -> void:
    branch = site
    tips = site.record.shed.tips
    period = float(site.record.shed.period)
    beat = float(row[1])
    slot = int(row[2]) * 2
    impulse = Vector3(row[3],row[4],row[5])
    gravity = float(row[6])
    drag = float(row[7])
    weight = float(row[8])
    var binding := {"k":row[0],"x":site.root.x,"y":site.root.y,"foot":0.,"cast":.16,"reflect":.58}
    particle = Pose.new(binding,site.bag,ordinal)


func socket(time: float, gust: Callable) -> Vector2:
    var direction := -1. if branch.mirror else 1.
    var breeze: float = gust.call(branch.root,time+branch.phase)
    var at := branch.wind_index(time,breeze)
    var pair: Array = tips[branch.chosen][at]
    # The anchor names a texel, not an edge. A reflected pixel covers
    # [-x-1,-x], with its top-left corner one pixel to the left of -x.
    return Vector2(pair[slot]*direction-(1. if branch.mirror else 0.),pair[slot+1])


func displacement(t: float) -> Vector2:
    if drag < .00001:
        return speed*t
    return air*t + (speed-air)*((1.-exp(-drag*t))/drag)


func release(time: float, gust: Callable, wind: float) -> void:
    born = time
    var u := socket(time,gust)
    # A short secant suppresses quarter-pixel jitter introduced by cel
    # selection. The position itself uses the very same cel as the parent.
    var swing := (u-socket(time-.060,gust))/.060
    swing = swing.limit_length(141.)
    anchor = branch.root + u
    height = -u.y + branch.lift
    origin = branch.root + Vector2(u.x,0)
    speed = Vector2(impulse.x+.64*swing.x,impulse.y*PITCH)
    up = impulse.z*RISE-.54*swing.y
    air = Vector2(54.*wind,0.)
    var g := gravity*RISE
    span = (up+sqrt(maxf(.0,up*up+2.*g*height)))/g
    landing = origin + displacement(span)


func sample(seconds: float, gust: Callable, wind: float, reset: bool) -> bool:
    var start := floorf((seconds-beat+.0000001)/period)*period+beat
    var age := maxf(.0,seconds-start)
    if reset or start != born:
        release(start,gust,wind)
    if age >= span:
        return false
    particle.point = (origin+displacement(age)).round()
    particle.lift = maxf(.0,height+(up-.5*gravity*RISE*age)*age)
    particle.depth = particle.point.y+.45
    var frames := particle.strip.frames
    index = mini(frames.size()-1,floori(age*frames.size()/span))
    particle.cel = frames[index]
    # The painted catchlight keeps its orientation even in a headwind.
    particle.mirror = false
    return true


func contact(seconds: float, water: Water) -> void:
    var elapsed := seconds-(born+span)
    if elapsed >= -.0000001 and elapsed < Water.STEP-.0000001 and weight != 0.:
        water.impulse(landing,weight)
