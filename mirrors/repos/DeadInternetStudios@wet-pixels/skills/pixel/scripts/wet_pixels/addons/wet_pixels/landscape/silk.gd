## Wet Pixels. Lay a registered strip of indexed cloth over a moving centreline.
## The two projections share a mesh. Wind is evaluated at increasing time lags
## along the bias, so a change of heading travels through the hem.
extends RefCounted

var count: int
var pinned: bool
var weight: float
var response: float
var phase: float
var flutter: float
var depth: float
var indices := PackedInt32Array()
var ink := PackedColorArray()
var points := PackedVector2Array()
var uv := PackedVector2Array()
var tangents := PackedVector2Array()
var stations := PackedVector2Array()
var last_uv := Rect2()
var last_page := -1

func _init(spec: Dictionary, plane: float) -> void:
    count = clampi(int(spec.get("sections",16)),2,128)
    pinned = spec.get("pinned",false)
    weight = maxf(.01,float(spec.weight))
    response = spec.bend
    phase = spec.phase
    flutter = spec.get("flutter",1.)
    depth = plane
    ink.resize(2*(count+1))
    points.resize(ink.size())
    uv.resize(ink.size())
    tangents.resize(count+1)
    stations.resize(count+1)
    for i in count:
        var a := i*2
        indices.append_array(PackedInt32Array([a,a+1,a+2,a+1,a+3,a+2]))


func map(c, texture_size: Vector2) -> void:
    if last_page == c.page and last_uv == c.source:
        return
    last_uv = c.source
    last_page = c.page
    for i in count+1:
        var u := float(i)/count
        for edge in 2:
            var basis := Vector2(edge,u) if pinned else Vector2(u,edge)
            uv[2*i+edge] = (last_uv.position+basis*last_uv.size)/texture_size


func pose(c, texture_size: Vector2, seconds: float, drift: float, breeze: float, wet: float) -> void:
    map(c,texture_size)
    var length: float = last_uv.size.y if pinned else last_uv.size.x
    var width: float = last_uv.size.x if pinned else last_uv.size.y
    var inset: float = c.pivot.y if pinned else c.pivot.x
    var shift: float = c.pivot.x if pinned else c.pivot.y
    var speed := absf(breeze)
    var pressure := speed/(speed+weight)
    var scale_time := (seconds*3.23+drift*.51)*flutter
    var pull := weight*(1.+.62*wet)
    var gust := phase-drift*.86
    var a := 0.
    # Limit curvature by the local width of the drawing. An inner selvage
    # should never turn back over a preceding edge on a reversal.
    var step := length/count
    var radius := .78*step/maxf(1.,maxf(shift,width-shift))
    for i in count+1:
        var u := float(i)/count
        var miss := u*response
        var wind := breeze*(.94+.23*sin(gust+seconds*.91-miss*1.8))+.039*sin(gust*2.7+seconds*1.89-miss*3.8)
        var v := scale_time-6.1*u+phase*.6
        var crest := sin(v)+.37*sin(v*1.88+1.3)+.21*cos(v*2.53+u*1.6)
        var oscillation := response*(.45+.84*pressure)*(.27+u*u*.82)
        var bend := atan2(pull,wind)+oscillation*crest
        if pinned:
            bend = PI*.5+u*.88*(bend-PI*.5)
        if i > 0:
            a += clampf(bend-a,-radius,radius)
        else:
            a = bend
        tangents[i] = Vector2.from_angle(a)
        if i==0:
            stations[i] = -tangents[0]*inset
        else:
            var direction := (tangents[i-1]+tangents[i]).normalized()
            stations[i] = stations[i-1]+direction*step
        var across := Vector2(-tangents[i].y,tangents[i].x)
        if pinned:
            across = -across
        var tuck := .076*(1.+cos(v*1.8))*u*(.24+pressure)
        across *= 1.-tuck
        var lighting := .5+.27*cos(v+.39)*(.45+.55*u)+.14*sin(v*2.61)
        for edge in 2:
            points[2*i+edge] = stations[i]+across*(edge*width-shift)
            ink[2*i+edge] = Color(depth,.79,lighting+.065*float(edge),1.)


func weave(canvas: RID, texture: Texture2D) -> void:
    RenderingServer.canvas_item_add_triangle_array(canvas,indices,points,ink,uv,
        PackedInt32Array(),PackedFloat32Array(),texture.get_rid())
