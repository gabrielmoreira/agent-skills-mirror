## Reconstruct each exhaust parcel at its own emission time. A braking vehicle
## cannot pull older smoke backwards, and a time jump needs no particle warm-up.
extends Node2D

const Carrier = preload("carrier.gd")
const Book = preload("book.gd")
const Drift = preload("drift.gdshader")

var stage
var streams: Array = []
var bounds: Rect2
var daylight := 0.0
var afterglow := 0.0

func setup(source) -> void:
    stage = source
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    var shader_ink := ShaderMaterial.new()
    shader_ink.shader = Drift
    material = shader_ink
    bounds = Rect2(Vector2(-48,-50), Vector2(source.size) + Vector2(96, 100))
    for fx in stage.book.scene.effects:
        if not fx.has("puffs"):
            continue
        var clips: Array[Book.Strip] = []
        for key in fx.puffs:
            clips.append(stage.book.clips[key])
        var item: Dictionary = fx.duplicate()
        item.bank = clips
        item.start = Vector2(fx.x, fx.y)
        streams.append(item)


func air_travel(p: Vector2, birth: float, age: float) -> float:
    var phase := birth * 1.59 - p.x * 0.018 - p.y * 0.007
    var wave := 0.37 * (cos(phase) - cos(phase + age * 1.59))
    return stage.air.x * (age * (0.50 + age * 0.22) + wave) * 50.0


func trail(item: Dictionary, seconds: float) -> void:
    var on_track: bool = item.has("lane")
    var rail: Carrier = stage.carriers[int(item.lane)] if on_track else null
    var low: bool = item.k == "vent"
    var water: bool = item.k == "mist"
    var small: bool = item.k == "steam"
    var pressure := float(item.get("pressure", 1.0))
    var step := 0.053 if on_track else (0.09 if water else 0.224)
    var life := (1.25 if low else 2.45) if on_track else (1.6 if water else 3.2)
    if small:
        life = 1.42
    var seed := fposmod(item.start.x * 0.357, 1.0)
    var start := floori((seconds - life) / step - seed)
    var finish := floori(seconds / step - seed)
    var hue := Color(0.39,0.51,0.75).lerp(Color(1.0,1.0,1.0), daylight)
    hue += Color(0.16,0.033,0.0,0.0) * afterglow
    if water:
        hue *= Color(0.69,1.0,1.08)
    var density := 0.33 if water else 0.42
    if small:
        density = 0.22
    for i in range(start, finish + 1):
        var birth := (i + seed) * step
        var age := seconds - birth
        var t := age / life
        if t < 0.0 or t >= 1.0:
            continue
        var anchor: Vector2 = item.start
        var gain := pressure
        var speed := 0.0
        var origin := anchor
        var opacity := density
        var zoom := 0.68 + pressure * 0.15
        if on_track:
            var sample := rail.at(birth)
            anchor += rail.axis * sample.x
            if anchor.x < item.reveal or anchor.x > rail.upper:
                continue
            origin = anchor
            speed = sample.y
            var power := clampf(absf(speed) / 180.0, 0.0, 1.0)
            var intake := 0.63 + 0.37 * cos(sample.x * 0.1053 + seed)
            if low:
                var depart := fposmod(birth + rail.phase, rail.period)
                var hiss := smoothstep(0.0,0.23,depart - float(item.get("open", 0.0))) * (1.0 - smoothstep(0.44,1.43,depart - float(item.get("open", 0.0))))
                if power > 0.23:
                    hiss = maxf(hiss, 0.43 * intake)
                if hiss < 0.02 or (power < 0.4 and posmod(i, 2) != 0):
                    continue
                opacity = 0.42 * hiss
                gain = 0.44
                zoom *= 0.70
                anchor.x += (1.0 - exp(-age * 3.3)) * 35.0
            else:
                if power < 0.3 and posmod(i, 3) != 0:
                    continue
                if power < 0.7 and power >= 0.3 and posmod(i, 2) != 0:
                    continue
                gain = pressure * (0.52 + power * (0.25 + 0.24 * intake))
                opacity = 0.46 + intake * power * 0.27
                zoom *= 1.0 + power * intake * 0.33
            anchor += rail.axis * speed * (0.148 * (1.0 - exp(-age / 0.148)))
        var rnd := float(posmod(hash(Vector2i(i,int(origin.y))), 193)) / 192.0
        if water:
            anchor.x += rnd * 68.0 - 34.0
            gain *= 0.52
            zoom *= 0.81
        if small:
            gain *= 0.41
            zoom *= 0.41
        anchor.y -= (age * (27.0 + rnd * 6.1) + 10.0 * (1.0 - exp(-age * 6.0))) * gain
        anchor.x += air_travel(origin, birth, age)
        anchor.x += (rnd * 9.0 - 4.5 + 6.1 * sin(birth * 4.57 + age * 6.34)) * minf(age,1.0)
        var at: Vector2 = anchor - stage.camera
        if not bounds.has_point(at):
            continue
        var strip: Book.Strip = item.bank[posmod(i + floori(seed * 7.0), item.bank.size())]
        var cel := strip.frames[floori(t * strip.frames.size())]
        var tint := hue
        tint.a = opacity * (1.0 - smoothstep(0.27,0.94,t))
        if not low:
            tint.a *= smoothstep(0.0,0.05,age)
        tint.a *= 0.90 + rnd * 0.16
        zoom *= 0.81 + rnd * 0.32
        var box := Rect2((at - cel.pivot * zoom).round(), (cel.source.size * zoom).round())
        if box.size.x < 1. or box.size.y < 1.:
            continue
        var proportion := box.size/cel.source.size
        draw_set_transform_matrix(Transform2D(Vector2.RIGHT*proportion.x, Vector2.DOWN*proportion.y, box.position))
        draw_texture_rect_region(stage.book.pigments[cel.page], Rect2(Vector2.ZERO,cel.source.size),cel.source,tint)
    draw_set_transform_matrix(Transform2D.IDENTITY)


func _draw() -> void:
    if stage.study != 0:
        return
    var h := sin((float(stage.hour) - 6.0) * TAU / 24.0)
    daylight = smoothstep(-0.15,0.39,h) * (1.0 - stage.air.y * 0.23)
    afterglow = exp(-pow((h - 0.09) * 4.5, 2.0)) * (1.0 - stage.air.y)
    for puff in streams:
        if not puff.has("lane") and not bounds.grow(281.0).has_point(puff.start - stage.camera):
            continue
        trail(puff, stage.seconds)
