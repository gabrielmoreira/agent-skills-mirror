## Screen-space drawing of world-space particles with deterministic impact sites.
extends Node2D

var stage
var seconds := 0.0
var eye := Vector2.ZERO
var size := Vector2(960, 540)
var wind := 0.0
var daylight := 0.0
var tile := Vector2.ZERO
var streams: Array[Vector2] = []
var drips: Array = []


func setup(source) -> void:
    stage = source
    size = Vector2(stage.size)
    tile = size + Vector2(160, 160)
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    var random := RandomNumberGenerator.new()
    random.seed = 29403
    for i in 2000:
        streams.append(Vector2(random.randf(), random.randf()))
    for fx in stage.book.scene.effects:
        if fx.k == "drips":
            drips.append([Vector2(fx.x,fx.y), Vector2(fx.end[0],fx.end[1])])


func circle(at: Vector2, width: float, light: Color) -> void:
    var r := roundf(width)
    var h := roundf(maxf(1.0, width * 0.36))
    var p := at.round()
    var c := Vector2(r, 0)
    var b := Vector2(roundf(r * 0.54), -h)
    var a := Vector2(-b.x, -h)
    draw_line(p - c, p + a, light, 1)
    draw_line(p + a, p + b, light, 1)
    draw_line(p + b, p + c, light, 1)
    light.a *= 0.62
    draw_line(p + c, p - a, light, 1)
    draw_line(p - a, p - b, light, 1)
    draw_line(p - b, p - c, light, 1)


func splash(p: Vector2, age: float, water: bool, hail: float, scale: float) -> void:
    var c := Color(0.78,0.93,1.0, (1.0 - age) * (0.25 + 0.5 * daylight) * scale)
    if water:
        circle(p, 1.0 + age * 10.0, c)
    if not water or age < 0.42:
        var dx := 1.0 + age * 3.0
        var dy := age * (1.0 - age) * (12.0 + hail * 65.0)
        var q := Vector2(dx,-dy).round()
        draw_rect(Rect2(p + q, Vector2(1.0 + hail, 1.0 + hail)), c)
        if hail < 0.1:
            draw_line(p + Vector2(-dx,-dy).round(), p + Vector2(-dx+1.0,1.0-dy).round(), c, 1.0)


func rain(density: float, hail: float) -> void:
    var amount := roundi(density * 1290.0)
    var brightness := 0.65 + 0.35 * daylight
    var aperture := Rect2(-20,-20,size.x+40,size.y+40)
    for i in amount:
        var seed1 := streams[i]
        var seed2 := streams[(i * 13 + 525) % streams.size()]
        var rate := (0.84 + 0.49 * seed1.y)
        var stamp := seconds * rate + seed1.x
        var clock := floori(stamp)
        var age := stamp - clock
        var loc := streams[posmod(clock * 77 + i * 19,streams.size())]
        var hit := (loc * tile - eye + Vector2(67.0,0.0)).posmodv(tile) - Vector2(67.0,0.0)
        var alpha := seed2.x * 0.36 + 0.12
        if age >= 0.73:
            if not aperture.has_point(hit) or hit.y + eye.y < 180.0:
                continue
            if stage.sheltered(hit + eye):
                continue
            splash(hit.round(),(age - 0.73) / 0.27,stage.is_water(hit + eye),hail,0.45 + seed2.y)
            continue
        var distance := (0.73 - age) * (920.0 + seed2.y * 250.0)
        var dx := 0.28 * wind + seed1.y * 0.021
        var start := hit - Vector2(dx,1.0) * distance
        if not aperture.has_point(start):
            start += Vector2(0, tile.y)
        if not aperture.has_point(start):
            continue
        if seed1.x < 0.54 and stage.sheltered(start + eye):
            continue
        var length := 3.0 + 10.0 * seed2.x + 3.0 * seed1.y
        var tint := Color(0.76, 0.90, 1.0, alpha * brightness)
        if hail > 0.25 and seed2.x < hail * 0.68:
            tint.a = 0.82
            draw_rect(Rect2(start.round(), Vector2(2,2)),tint)
        else:
            draw_line(start.round(), (start + Vector2(dx,1.0) * length).round(), tint, 1.0)
    for eave in drips:
        var line_start: Vector2 = eave[0]
        var line_end: Vector2 = eave[1]
        if not aperture.has_point(line_start - eye):
            continue
        for j in ceili((line_end.x-line_start.x) * density * 0.15):
            var t := fposmod(seconds * (1.1 + (j % 4) * 0.23) + j * 0.724,1.0)
            var xy := line_start.lerp(line_end,streams[j].x) - eye
            var point := xy + Vector2(t * 3.0 * wind, 63.0 * t * t)
            if t < 0.9:
                draw_line(point.round(), (point + Vector2(0, 1.0 + 6.0*t)).round(), Color(0.75,0.89,1,0.65),1.0)
            else:
                splash(point.round(),(t-0.9)*10.0,false,0.0,0.7)


func snow(density: float) -> void:
    var amount := roundi(density * 732.0)
    for i in amount:
        var seed1 := streams[i]
        var seed2 := streams[(i * 3 + 157) % streams.size()]
        var depth := seed2.x
        var phase := seconds * (1.08 + seed2.y * 0.94) + i * 1.3
        var x := seed1.x * tile.x + float(stage.weather.drift) * (36.0 + 51.0 * depth) + sin(phase) * 8.0
        var y := seed1.y * tile.y + seconds * (25.0 + 36.0 * depth) + cos(phase + 2.3) * 3.0
        var origin := ((Vector2(x,y) - eye).posmodv(tile) - Vector2(25.0,25.0)).round()
        if origin.x >= size.x or origin.y >= size.y:
            continue
        var a := (0.43 + depth * 0.52) * (0.85 + 0.15 * sin(phase))
        if depth < 0.58 and stage.sheltered(origin + eye):
            continue
        var tint := Color(0.96,0.99,1.0,a)
        var edge := 2.0 if depth > 0.35 else 1.0
        draw_rect(Rect2(origin, Vector2(edge,edge)), tint)
        if depth > 0.93:
            tint.a *= 0.51
            draw_rect(Rect2(origin - Vector2(0,1),Vector2(2,4)), tint)
            draw_rect(Rect2(origin - Vector2(1,0),Vector2(4,2)), tint)


func _draw() -> void:
    if not stage.ready_to_draw or stage.study != 0:
        return
    eye = stage.camera
    seconds = stage.seconds
    wind = stage.air.x
    daylight = smoothstep(-0.15,0.21,sin((stage.hour - 6.0) * TAU / 24.0))
    if stage.wet.x > 0.035:
        rain(stage.wet.x, stage.weather.other.x)
    if stage.wet.y > 0.035:
        snow(stage.wet.y)
    for ripple in stage.ripples:
        var age: float = seconds - ripple.z
        if age >= 0.0 and age < 1.22:
            var point := Vector2(ripple.x, ripple.y) - eye
            circle(point, 1.0 + sqrt(age) * 20.0, Color(0.87,1.0,0.91,0.76*(1.0-age/1.22)))
