## Integrate a painted, luminous stroke once at bank load. Measure the warm
## swatch in linear light, with the artist's emission times coverage as area.
## The light follows the registered pixels even after a trim, a re-pack or
## an in-place retake. A black or extinguished cel is a legal dark interval.
extends RefCounted

var offset := Vector2.ZERO
var power := 0.
var color := Vector3.ZERO
var spread := 0.


static func filament_allowed(inst:Dictionary) -> bool:
    var path=inst.get("filament")
    var score=inst.get("score")
    if inst.get("mode")!="score" or not path is Array or not score is Array:
        return false
    if path.is_empty() or score.size()!=path.size():
        return false
    for other in ["wick","pins","reflector","castoff"]:
        if inst.has(other):
            return false
    for i in path.size():
        var point=path[i]
        var cue=score[i]
        if not point is Array or not cue is Array or point.size()!=2 or cue.size()!=8:
            return false
        for axis in 2:
            var x=point[axis]
            var peg=cue[6+axis]
            if not (x is int or x is float) or not is_finite(x):
                return false
            if not (peg is int or peg is float) or not is_finite(peg) or roundf(peg)!=peg:
                return false
            if absf(x-peg)>1.:
                return false
    return true

static func allowed(inst: Dictionary) -> bool:
    var row = inst.wick
    if not row is Array or row.size()!=4:
        return false
    for v in row:
        if not (v is int or v is float) or not is_finite(v):
            return false
    if row[0]<=0. or row[0]>512. or row[1]<=0. or row[1]>32.:
        return false
    if row[2]<0. or row[2]>1. or absf(row[3])>512.:
        return false
    if inst.get("liquid",false) or inst.get("submerged",false):
        return false
    for key in ["pins","reflector","months","variants","route"]:
        if inst.has(key):
            return false
    if inst.get("mode","")=="score":
        for cue in inst.get("score",[]):
            if not cue is Array or cue.size()!=6:
                return false
    return true


func integrate(src: Image, table: Image, rect: Rect2i, pivot: Vector2) -> Error:
    power = 0.
    color = Vector3.ZERO
    offset = Vector2.ZERO
    spread = 0.
    if not rect.has_area() or not Rect2i(Vector2i.ZERO,src.get_size()).encloses(rect):
        return ERR_INVALID_DATA
    if table.get_width() != 1024:
        return ERR_INVALID_DATA
    var energy := 0.
    var first := Vector2.ZERO
    var second := 0.
    var light := Vector3.ZERO
    for y in rect.size.y:
        for x in rect.size.x:
            var ink := src.get_pixel(x+rect.position.x,y+rect.position.y)
            if ink.a8==0:
                continue
            if ink.g8>=table.get_height():
                return ERR_INVALID_DATA
            var weight := table.get_pixel(768+ink.r8,ink.g8).r * ink.a
            if weight<=.0:
                continue
            var c := table.get_pixel(256+ink.r8,ink.g8).srgb_to_linear()
            var rgb := weight*Vector3(c.r,c.g,c.b)
            var lum := rgb.dot(Vector3(.2126,.7152,.0722))
            var at := Vector2(x+.5,y+.5)
            first += lum*at
            second += lum*at.length_squared()
            energy += lum
            light += rgb
    if energy > .0:
        var centroid := first/energy
        offset = centroid-pivot
        # The second radial moment of the unit pixel is 1/6.
        spread = sqrt(maxf(.0,second/energy-centroid.length_squared())+1./6.)
        power = maxf(light.x,maxf(light.y,light.z))
        color = light/power
    return OK


func at(foot: Vector2, lift: float, mirror: bool, roll: float, stretch: float) -> Vector2:
    var point := Vector2(-offset.x if mirror else offset.x,offset.y)
    return foot.round()-Vector2(0.,roundf(lift))+point.rotated(roll)*stretch
