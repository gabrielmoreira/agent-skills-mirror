## A group of distant fliers between cloud, rock and treeline. The sky
## takes a strip in the receiver buffer. Interpolate travel, hold the ink.
extends Node2D
const DEPTH := 152
var owner_stage
var info: Dictionary
var trace: Image
var sheet: Texture2D
var rects: Array[Rect2] = []
var pin: Vector2
var film_pitch := 0.
var span := 0.
var enabled := false

func setup(parent) -> Error:
    owner_stage = parent
    info = parent.book.scene.get("special",{}).get("starlings",{})
    if info.is_empty(): return OK
    var paint: Dictionary = parent.book.plates
    if not paint.has("starlings") or not paint.has("traces"):
        return ERR_INVALID_DATA
    trace = paint.traces.get_image()
    sheet = paint.starlings
    var n := int(info.columns)
    var width := int(info.cell)
    if n < 1 or width < 1 or float(info.period)<=0. or trace.get_width()<2:
        return ERR_INVALID_DATA
    if n*width != sheet.get_width() or sheet.get_height()%width != 0:
        return ERR_INVALID_DATA
    var cells := floori(float(sheet.get_height())/width)*n
    for i in cells:
        var p := Vector2(i%n, floori(float(i)/n))*width
        rects.append(Rect2(p,Vector2(width,width)))
    pin = Vector2(width,width)*.5
    film_pitch = trace.get_width()/float(info.period)
    span = float(info.repeat)
    for group in info.spans:
        if group[0]<0 or group[1]<=0 or group[0]+group[1]>trace.get_height():
            return ERR_INVALID_DATA
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    enabled = true
    return OK

func _draw() -> void:
    if not enabled or owner_stage.camera.y > DEPTH:
        return
    var raw: float = owner_stage.seconds*film_pitch
    var a := posmod(floori(raw),trace.get_width())
    var b := (a+1)%trace.get_width()
    var u := raw-floorf(raw)
    var viewport: Vector2 = owner_stage.size
    var drift: float = owner_stage.weather.drift
    for group in info.spans:
        var focus := roundf(owner_stage.camera.x*group[2])
        for i in range(group[0],group[0]+group[1]):
            var p := trace.get_pixel(a,i)
            var q := trace.get_pixel(b,i)
            var frame := (p.a8 if u<.5 else q.a8)-1
            if frame < 0 or frame>=rects.size(): continue
            var start := (p.r8 + p.g8*256)*.125
            var stop := (q.r8 + q.g8*256)*.125
            var travel := wrapf(stop-start,-span*.5,span*.5)
            var x: float = start + u*travel - focus
            x = wrapf(x+1.84*sin(.19*drift+.27*i),-pin.x,span-pin.x)
            var y: float = lerpf(p.b8,q.b8,u)*.5-owner_stage.camera.y
            if x>viewport.x+pin.x or y< -pin.y:
                continue
            var pos := Vector2(x,y).round()-pin
            var rect := rects[frame]
            if pos.y<0:
                rect.position.y-=pos.y
                rect.size.y+=pos.y
                pos.y=0
            if rect.size.y<=.1: continue
            pos.y += viewport.y
            draw_texture_rect_region(sheet,Rect2(pos,rect.size),rect,Color(1.,1.,1.,group[3]))
