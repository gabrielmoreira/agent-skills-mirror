## Resolve clocks and mounts only after the stage has resolved all actor poses.
## The paint, shadow and reflection passes see the same lights and the same cels.
extends RefCounted

const Pose = preload("stage_pose.gd")
const EXTRAS := 4
const MASK_EDGE := 1
const MASK_WAKE := 2
const MASK_ICE := 3
const MASK_FIRE := 4
const PRECIPITATION := 5
const LOCKED := {"playing":true, "ms":0, "pinned":false, "at":Vector3.ZERO}

var start: int
var cues: Dictionary = {}
var clips: Array
var changes: Dictionary = {}
var poses: Dictionary = {}
var masks: Dictionary = {}
var slots: Dictionary = {}


func _init(recipe: Dictionary, row: int, prior) -> void:
    masks = recipe.vfx_bank.get("masks", {})
    for id: String in masks: slots[id] = row + slots.size()
    start = row + slots.size()
    clips = recipe.vfx_bank.clips
    for cue: Dictionary in recipe.vfx:
        cues[cue.name] = cue
        if prior and prior.changes.has(cue.name):
            changes[cue.name] = prior.changes[cue.name].duplicate()


func accepts(id: String, at: Variant = null) -> bool:
    return cues.has(id) and (at == null or (at is Vector3 and at.is_finite()
            and at.length_squared() <= 4294967296.))


func edit(id: String, ms: int, playing: bool, at: Variant = null) -> void:
    changes[id] = {"playing":playing, "ms":ms, "pinned":at != null,
        "at":at if at != null else Vector3.ZERO}


func _time(cue: Dictionary, ms: int, change: Dictionary) -> int:
    if not change.get("playing", cue.autoplay): return -1
    var t := ms - int(change.get("ms", cue.start_ms))
    var duration := int(cue.duration_ms)
    if t < 0 or (t >= duration and not cue.loop): return -1
    @warning_ignore("integer_division")
    return (t % duration) * int(cue.count) / duration


func _anchor(stage, cue: Dictionary, change: Dictionary) -> Dictionary:
    var p: Vector3
    var flip: bool = cue.flip
    var plane := -1
    if change.get("pinned", false):
        p = change.at
    elif cue.has("attach"):
        var ref: Dictionary = cue.attach
        var actor: Pose = stage._actors[ref.actor]
        var socket: Array = actor.frame.sockets[ref.socket] if ref.has("socket") else actor.spec.pivot
        p = actor.point(socket) + Vector3(0., ref.depth, ref.depth)
        if ref.follow_flip and actor.flipped: flip = not flip
        plane = stage._logical.find(stage._actor_ids[ref.actor])
        if plane < 0:
            # A snapped lighting rank changes depth, never screen registration.
            plane = slots.get(ref.actor, -1)
            for face: Dictionary in stage._planes:
                if stage._actor_ids[ref.actor] in face.get("members", []):
                    var delta := float(face.depth)-actor.pos.y
                    p += Vector3(0., delta, delta)
                    break
    else:
        p = Vector3(cue.at[0], cue.at[1], cue.lift)
    p += Vector3(-cue.offset[0] if flip else cue.offset[0], 0., -cue.offset[1])
    return {"at":p.round(), "flipped":flip, "plane":plane}


func _mode(cue: Dictionary, plane: int, front: bool) -> int:
    if cue.kind in ["rain", "snow"]: return PRECIPITATION
    if plane < 0: return 0
    if not front: return MASK_WAKE if cue.kind == "movement" else 0
    if cue.kind == "fire": return MASK_FIRE
    if cue.variant == "freeze": return MASK_ICE
    if cue.kind in ["power-up", "heal"] or cue.variant in ["crackle", "aura"]: return MASK_EDGE
    return 0


func _surface(a: Dictionary, b: Dictionary) -> bool:
    if a.depth == b.depth: return a.order < b.order
    return a.depth < b.depth


func _brighter(a: Dictionary, b: Dictionary) -> bool:
    if a.power == b.power: return a.order < b.order
    return a.power > b.power


func submit(stage, ms: int, table: Image, shelter_end: int) -> int:
    var layers: Array[Dictionary] = []
    var lights: Array[Dictionary] = []
    poses.clear()
    for id: String in slots:
        var actor: Pose = stage._actors[id]
        var spec := actor.spec
        var pos := actor.pos
        var box: Array = masks[id][spec.score.pose[actor.cel]]
        var row: int = slots[id]
        table.set_pixel(0, row, Color(pos.x, pos.y, pos.z, 5.))
        table.set_pixel(1, row, Color(spec.span[0], spec.span[1],
            -spec.scale if actor.flipped else spec.scale, 0.))
        table.set_pixel(2, row, Color(box[0], box[1], box[2], box[3]))
    for id: String in cues:
        var c: Dictionary = cues[id]
        var change: Dictionary = changes.get(id, {})
        var index := _time(c, ms, change)
        if index < 0: continue
        var pose := _anchor(stage, c, change)
        pose.frame = index
        poses[id] = pose
        var point: Vector3 = pose.at
        var facing := -1. if pose.flipped else 1.
        var frame: Dictionary = clips[int(c.clip)][index]
        var drift := float(c.get("drift", 0.))
        if drift != 0.:
            drift *= stage.wind_at(Vector2(point.x, point.y), ms)-float(c.wind)
        var shade: Array = c.palette[3]
        var tint := Color(shade[0]/255., shade[1]/255., shade[2]/255., c.scale)
        for side in ["back", "front"]:
            var front: bool = side == "front"
            var mode := _mode(c, pose.plane, front)
            if not frame.has(side) and mode == 0: continue
            var tile: Array = frame.get(side, [0,0,0,0,0,0])
            var x: float = point.x + (tile[4] if facing > 0 else -tile[4]-tile[2])
            var y: float = point.y-point.z+tile[5]
            var z := point.y + (.25 if front else -.25)
            layers.append({"order":layers.size(), "depth":z,
                "rect":Color(x, y, tile[2], tile[3]), "source":Color(tile[0], tile[1], z, facing),
                "style":Color(mode, pose.plane, (index+.5)/float(c.count), c.intensity),
                "tint":tint, "motion":Color(drift, point.y-point.z, point.y, 0.)})
        if frame.has("lamp"):
            var lamp: Array = frame.lamp
            var x: float = point.x + facing*lamp[0]
            var z := point.y+2.
            var lift := maxf(1., point.z-lamp[1]+2.)
            var rgb := Vector3(lamp[4], lamp[5], lamp[6])/255.
            var emission: Vector3 = rgb*rgb*float(lamp[3])
            lights.append({"order":lights.size(), "power":lamp[3],
                "at":Color(x,lift/stage.C,z/stage.S,lamp[2]),
                "energy":Color(emission.x,emission.y,emission.z,0.)})
    layers.sort_custom(_surface)
    for i: int in layers.size():
        var layer := layers[i]
        table.set_pixel(0, start+i, layer.rect)
        table.set_pixel(1, start+i, layer.source)
        table.set_pixel(2, start+i, layer.style)
        table.set_pixel(3, start+i, layer.tint)
        table.set_pixel(4, start+i, layer.motion)
    table.set_pixel(3, stage.CONFIG+1, Color(shelter_end, start, layers.size(), 0.))
    var count: int = stage.recipe.lights.size()
    lights.sort_custom(_brighter)
    for i: int in mini(EXTRAS, lights.size()):
        # Use the spare columns on the same lamp rows for overflow.
        # CONFIG, patch and fabric addresses stay fixed for existing scenes.
        var column := 2 if count >= stage.MAX_LIGHTS else 0
        var row: int = stage.MAX_FACES + count % stage.MAX_LIGHTS
        table.set_pixel(column, row, lights[i].at)
        table.set_pixel(column+1, row, lights[i].energy)
        count += 1
    return count
