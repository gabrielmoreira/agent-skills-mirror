## Two rectangular angular maps per local light, in the unused margin of
## the receiver buffer. Casters share the observer's registration and frame.
extends Node2D
const Pose = preload("blocking.gd")
const Book = preload("book.gd")
const Shade = preload("fan.gdshader")
const SLOT := Vector2(160,112)
const COLUMNS := 16
const LIMIT := 48
var atlas: Book
var width := 0
var lamps: Array[Vector4] = []
var cards: Array = []
var covered: Array[Dictionary] = []
var eye: Vector2

# Reserve transform rows only for visible tilting cards. The card's alpha
# byte is free in the angular pass, it indexes the inverse transform.
const TILTS := 96
var tilt_rows := {}
var crop := PackedVector4Array()
var rotors := PackedVector2Array()

func initialize(pages: Book, receiver: int) -> void:
    crop.resize(TILTS)
    rotors.resize(TILTS)
    atlas = pages
    width = receiver
    var style := ShaderMaterial.new()
    style.shader = Shade
    style.set_shader_parameter("slot",SLOT)
    style.set_shader_parameter("edge",float(width))
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    material = style

static func extent(resolution: Vector2i) -> Vector2i:
    var height := ceili(float(2 * LIMIT) / COLUMNS) * int(SLOT.y)
    return Vector2i(resolution.x + int(SLOT.x)*COLUMNS, maxi(resolution.y,height))

func begin(poses: Array, camera: Vector2) -> void:
    eye = camera
    cards = poses.duplicate()
    cards.sort_custom(func(a: Pose,b: Pose) -> bool: return a.point.y < b.point.y)
    tilt_rows.clear()
    for actor: Pose in cards:
        if actor.roll==0. or actor.casts<.04 or actor.submerged:
            continue
        if tilt_rows.size() == TILTS:
            break
        var k := tilt_rows.size()
        var area := actor.cel.source
        var edge_y := area.position.y + minf(area.size.y,actor.cel.pivot.y+actor.lift)
        crop[k] = Vector4(area.position.x,area.position.y,area.end.x,edge_y)
        rotors[k] = Vector2(cos(actor.roll),sin(actor.roll))
        tilt_rows[actor.number]=k
    if not tilt_rows.is_empty():
        material.set_shader_parameter("crop",crop)
        material.set_shader_parameter("rotors",rotors)
    lamps.clear()
    queue_redraw()

func assign(socket: Vector2, height: float, power: float) -> int:
    if lamps.size() == LIMIT:
        return -1
    lamps.append(Vector4(socket.x,socket.y,height,power))
    return lamps.size()-1

func _draw() -> void:
    # Far-to-near on each side so alpha testing alone selects the first hit.
    for index in lamps.size():
        var lamp := lamps[index]
        var origins: Array[Vector2] = []
        for j in 2:
            var i := index*2+j
            origins.append(Vector2(width,0)+SLOT*Vector2(i % COLUMNS,floori(float(i)/COLUMNS)))
        for j in 2:
            var origin := origins[j]
            for i in cards.size():
                var actor: Pose = cards[i if j==0 else cards.size()-1-i]
                var dy := (lamp.y - (actor.point.y-eye.y)) * (1.0 if j==0 else -1.0)
                if dy < 0.5:
                    break
                if dy > minf(lamp.w,254.) or actor.casts < .04 or actor.carrying or actor.submerged:
                    continue
                if index<covered.size() and covered[index].has(actor.number):
                    continue
                var c := actor.cel
                var tex: Texture2D = atlas.pigments[c.page]
                var start := Vector2(actor.point.x-eye.x-lamp.x,lamp.z-actor.lift)
                var w := c.source.size.x
                var h := minf(c.source.size.y,c.pivot.y+actor.lift)
                if h<=0.:
                    continue
                var local := Vector2(c.pivot.x-w if actor.mirror else -c.pivot.x,-c.pivot.y)
                var lower := start + local
                var upper := lower + Vector2(w,h)
                var row := int(tilt_rows.get(actor.number,-1))
                if row>=0:
                    var v := rotors[row]
                    var basis := Transform2D(v,Vector2(-v.y,v.x),Vector2.ZERO)
                    # Rotate before taking the angular bounds. Inverse rotation
                    # in the fragment leaves the projected corners transparent.
                    var half := Vector2(w,h)*.5
                    var centre := start + basis*(local+half)
                    var radius := v.abs()*half.x+Vector2(absf(v.y),absf(v.x))*half.y
                    lower=centre-radius
                    upper=centre+radius
                    start=start*basis
                if lower.x>lamp.w or upper.x < -lamp.w or upper.y < -lamp.w or lower.y>lamp.w:
                    continue
                var z := roundf(dy)
                var p := origin + SLOT*(Vector2(.5,.5)+Vector2(atan2(lower.x,z),atan2(lower.y,z))/PI)
                var q := origin + SLOT*(Vector2(.5,.5)+Vector2(atan2(upper.x,z),atan2(upper.y,z))/PI)
                if q.x-p.x < .13 or q.y-p.y < .13:
                    continue
                var bounds := PackedVector2Array([p,Vector2(q.x,p.y),q,Vector2(p.x,q.y)])
                var key := Color(z/255.,clampf(actor.casts,0.,1.),float(actor.mirror),float(254-row)/255.)
                if actor.mirror:
                    start.x=-start.x
                var uv := (c.source.position+c.pivot-start)/tex.get_size()
                draw_primitive(bounds,PackedColorArray([key,key,key,key]),PackedVector2Array([uv,uv,uv,uv]),tex)
