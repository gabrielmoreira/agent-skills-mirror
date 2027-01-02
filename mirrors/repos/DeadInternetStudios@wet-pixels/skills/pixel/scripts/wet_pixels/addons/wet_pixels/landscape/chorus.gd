## A group of fireflies. The local timing and answering delays have been
## solved in the bank. Current wind transports each flight around its bank.
extends Node2D
const Glimmer = preload("chorus.gdshader")
const QUAD := [Vector2.ZERO,Vector2.RIGHT,Vector2.ONE,Vector2.DOWN]
var stage
var lights: Array
var pulses: Image
var rate: float
var paint: ShaderMaterial
var close: bool
var uv := PackedVector2Array(QUAD)
var bounds: Rect2

func setup(parent, guide: Texture2D, layered: bool) -> Error:
    stage = parent
    close = layered
    var set_up: Dictionary = parent.book.scene.get("special",{}).get("chorus",{})
    if set_up.is_empty():
        return OK
    lights = set_up.embers
    rate = set_up.rate
    if not parent.book.plates.has("chorus") or rate <= 0.:
        return ERR_INVALID_DATA
    pulses = parent.book.plates.chorus.get_image()
    if pulses.get_height() != lights.size() or pulses.get_width() < 2:
        return ERR_INVALID_DATA
    paint = ShaderMaterial.new()
    paint.shader = Glimmer
    paint.set_shader_parameter("layered",close)
    paint.set_shader_parameter("matter",guide)
    paint.set_shader_parameter("terrain",parent.book.plates.surface)
    material = paint
    bounds = Rect2(Vector2(-25,-25),Vector2(parent.size)+Vector2(50,50))
    return OK

func cast() -> void:
    if paint:
        paint.set_shader_parameter("eye",stage.camera.round())
        paint.set_shader_parameter("time",stage.seconds)
        paint.set_shader_parameter("waterline",stage.level-stage.camera.y if close else 0.)
        paint.set_shader_parameter("haze",stage.air.z)
        queue_redraw()

func mote(at: Vector2, height: float, z: float, tint: float, power: float) -> void:
    if not bounds.has_point(at):return
    var u := at-Vector2(23.,23.)
    var c := Color(height/128.,z,tint/8.,power)
    var points := PackedVector2Array([u,u+Vector2(47.,0.),u+Vector2(47.,47.),u+Vector2(0.,47.)])
    draw_colored_polygon(points,c,uv)

func _draw() -> void:
    if lights.is_empty() or stage.study != 0:return
    var wet: Vector4 = stage.weather.wet
    var season: Vector4 = stage.weather.season
    var elevation := sin((stage.hour-6.)*TAU/24.)
    var dusk := 1.-smoothstep(-.19,.084,elevation)
    var warmth := .67*season.x + season.y + .46*season.z
    var active := dusk*warmth*(1.-smoothstep(.043,.58,wet.x+wet.y))
    if active < .015:return
    var t: float = stage.seconds
    var phi := fposmod(t*rate,pulses.get_width())
    var i := floori(phi)
    var j := (i+1)%pulses.get_width()
    for n in lights.size():
        var q: Array = lights[n]
        var p := lerpf(pulses.get_pixel(i,n).r,pulses.get_pixel(j,n).r,phi-i)
        var energy := clampf(active*q[4]*p,0.,1.)
        if energy < .019:continue
        var z: float = q[6]
        var a: float = q[5]
        var u := t*(1.+.23*cos(a*3.))
        var drift: float = stage.weather.drift*.56
        var x := 12.*sin(.75*u+a)+6.*cos(u*1.6+drift+3.*a)+2.*cos(u*3.21+2.*a)
        var y := 10.*cos(.526*u+1.5*a)+2.*sin(1.47*u+.52*a)
        var h := roundf(maxf(3.,q[2]+7.*sin(.924*u+5.*a)+2.*sin(u*2.35+a)))
        var center: Vector2 = (Vector2(q[0]+x,q[1]+y)-stage.camera*Vector2(z,1.)).round()
        mote(center-Vector2(0.,h),h,z,q[3],energy)
        if not close or (z>.54 and z<.91):
            mote(center+Vector2(0.,round(h*.84)),h,z,q[3]+4.,energy)
