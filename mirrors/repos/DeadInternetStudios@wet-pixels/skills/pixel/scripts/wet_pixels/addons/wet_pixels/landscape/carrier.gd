## An absolute distance track shared by coupled wheels, bodies, lights and vapour.
## Keys are [seconds, signed distance in pixels, pixels per second].
extends RefCounted

var origin: Vector2
var axis: Vector2
var phase: float
var period: float
var keys: Array
var lower: float
var upper: float
var distance := 0.0
var velocity := 0.0
var offset := Vector2.ZERO

func configure(spec: Dictionary) -> Error:
    phase = spec.get("phase", 0.0)
    axis = Vector2.from_angle(deg_to_rad(spec.get("angle", 0.0)))
    lower = spec.get("left", -INF)
    upper = spec.get("right", INF)
    keys = spec.get("keys", [])
    if keys.size() < 2:
        return ERR_INVALID_DATA
    var prev := -1.0
    for key in keys:
        if not key is Array or key.size() != 3 or key[0] <= prev:
            return ERR_INVALID_DATA
        prev = key[0]
    period = prev
    if keys[0][0] != 0.0 or period <= 0.0 or lower >= upper:
        return ERR_INVALID_DATA
    return OK


func at(seconds: float) -> Vector2:
    var cursor := fposmod(seconds + phase, period)
    for i in range(1, keys.size()):
        var b: Array = keys[i]
        if cursor >= b[0]:
            continue
        var a: Array = keys[i - 1]
        var dt: float = b[0] - a[0]
        var t: float = (cursor - a[0]) / dt
        var d: float = b[1] - a[1]
        var u: float = a[2] * dt
        var v: float = b[2] * dt
        var m := 3.0 * d - 2.0 * u - v
        var n := u + v - 2.0 * d
        var x: float = a[1] + t * (u + t * (m + t * n))
        var speed := (u + t * (2.0 * m + t * 3.0 * n)) / dt
        return Vector2(x, speed)
    return Vector2.ZERO


func advance(seconds: float, still := false) -> void:
    var pair := Vector2.ZERO if still else at(seconds)
    distance = pair.x
    velocity = pair.y
    offset = (axis * distance).round()


func contains(x: float) -> bool:
    return x >= lower and x < upper


func tick(total: int, circumference: float) -> int:
    return posmod(roundi(distance * total / circumference), total)
