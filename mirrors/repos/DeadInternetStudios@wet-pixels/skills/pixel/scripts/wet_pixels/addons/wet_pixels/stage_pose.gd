## One resolved actor. Attachments, ground contact and game queries share this transform.
extends RefCounted

const Drape = preload("stage_drape.gd")
var panel: Drape

var spec: Dictionary
var frame: Dictionary
var cel := 0
var clip := ""
var pos := Vector3.ZERO
var flipped := false
var shelter_point := Vector3.ZERO
var moved := false


func _init(actor: Dictionary, slot: int) -> void:
    spec = actor
    if spec.has("drape"): panel = Drape.new(spec, slot)


func resolve(action: String, index: int, origin: Vector3, reverse: bool, root: Vector3, moving: bool) -> void:
    clip = action
    cel = index
    frame = spec.frames[spec.score.pose[index] if spec.has("score") else index]
    pos = origin
    flipped = reverse
    shelter_point = root
    moved = moving


# Registered points lie on pixel boundaries. Reflect about width, never width - 1.
func point(xy: Array) -> Vector3:
    var x: int = spec.cell[0] - xy[0] if flipped else xy[0]
    if panel: x += panel.shift(int(xy[1])-1)
    return pos + Vector3(x * spec.scale, 0., spec.span[1] - xy[1] * spec.scale)


func snapshot() -> Dictionary:
    var first := int(spec.clips[clip].first) if spec.has("clips") else 0
    var result := {"clip":clip, "frame":cel - first, "ms":int(frame.ms), "flipped":flipped,
        "pivot":point(spec.pivot), "sockets":{}, "contacts":{}, "boxes":{},
        "events":frame.get("events", []).duplicate()}
    for kind: String in ["sockets", "contacts"]:
        if frame.has(kind):
            for key: String in frame[kind]:
                result[kind][key] = point(frame[kind][key])
    for key: String in frame.get("boxes", {}):
        var box: Array = frame.boxes[key]
        var corner := point(box)
        var span := Vector2(box[2], box[3]) * float(spec.scale)
        var left := corner.x - span.x if flipped else corner.x
        if panel:
            var top := int(box[1])
            var edge := panel.shift(top-1)
            var lo := panel.shift(top)
            var hi := lo
            for y in range(maxi(0,top), mini(spec.cell[1],top+box[3])):
                lo = mini(lo,panel.shift(y))
                hi = maxi(hi,panel.shift(y))
            left += float(lo-edge) * spec.scale
            span.x += float(hi-lo) * spec.scale
        result.boxes[key] = Rect2(Vector2(left, corner.y - corner.z), span)
    return result
