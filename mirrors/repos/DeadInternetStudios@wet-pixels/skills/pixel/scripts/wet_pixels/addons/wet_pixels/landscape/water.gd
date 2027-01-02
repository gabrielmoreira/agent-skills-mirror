## Damped height waves on a fixed world grid. Wet nodes reflect off dry neighbours.
## The host can impulsively displace the surface or sample its slope for a float.
extends RefCounted

const CELL := 4
const STEP := 1.0 / 30.0
const BORDER := 12
var width: int
var height: int
var offset := Vector2i(-200000, -200000)
var surface: Image
var coverage := PackedByteArray()
var open_edges := false
var live := PackedInt32Array()
var links := PackedInt32Array()
var speed := PackedFloat32Array()
var now := PackedFloat32Array()
var before := PackedFloat32Array()
var colors := PackedByteArray()
var texture: ImageTexture
var at_tick := -1
var dirty := true
var tick_cost_us := 0
var horizontal := 1.
var vertical := 1.
var corner := 0.
var main_weight := 4.

func initialize(paint: Image, size: Vector2i, estuary := false, pitch := 1.) -> void:
    # A texel in the receding direction covers more physical water. Match
    # the long-wave curvature along both axes. Distribute part to diagonals
    # to damp the square pattern sent out by a sharp impact.
    var mean := clampf(pitch,.07,1.)
    var scale := mean*mean
    corner = scale / 6.
    horizontal = 1. - 2.*corner
    vertical = scale - 2.*corner
    main_weight = 2.*(horizontal+vertical)+4.*corner
    surface = paint
    open_edges = estuary
    width = ceili(float(size.x) / CELL) + BORDER * 2
    height = ceili(float(size.y) / CELL) + BORDER * 2
    now.resize(width * height)
    before.resize(now.size())
    # R carries signed displacement about 128. G carries the short-lived
    # response of organisms excited by the actual vertical speed of the sea.
    # Both channels begin at 128 so a camera jump can clear them in one fill.
    colors.resize(now.size() * 2)
    colors.fill(128)
    texture = ImageTexture.create_from_image(snapshot())


func snapshot() -> Image:
    return Image.create_from_data(width, height, false, Image.FORMAT_RG8, colors)


func reset() -> void:
    now.fill(0.0)
    before.fill(0.0)
    colors.fill(128)
    dirty = true


func follow(screen: Vector2) -> void:
    var origin := Vector2i((screen / CELL).floor()) - Vector2i(BORDER, BORDER)
    var delta := origin - offset
    if absi(delta.x) < BORDER / 2 and absi(delta.y) < BORDER / 2:
        return
    var prev := now.duplicate()
    var older := before.duplicate()
    var afterlight := colors.duplicate()
    reset()
    offset = origin
    var limits := Rect2i(Vector2i.ZERO, surface.get_size())
    live.clear()
    links.clear()
    speed.clear()
    coverage.resize(now.size())
    coverage.fill(0)
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            var target := (offset + Vector2i(x, y)) * CELL + Vector2i(CELL / 2, CELL / 2)
            if not limits.has_point(target):
                if not open_edges or target.y < 0:
                    continue
                target = target.clamp(Vector2i.ZERO,limits.end-Vector2i.ONE)
            var depth := surface.get_pixelv(target).r
            if depth <= 0.06:
                continue
            var i := y * width + x
            live.append(i)
            coverage[i] = 1
            speed.append(0.22 + 0.19 * depth)
            if x + delta.x > 0 and x + delta.x < width - 1 and y + delta.y > 0 and y + delta.y < height - 1:
                var source := i + delta.y * width + delta.x
                now[i] = prev[source]
                before[i] = older[source]
                colors[i * 2] = clampi(128 + roundi(now[i] * 67.0), 0, 255)
                colors[i * 2 + 1] = afterlight[source * 2 + 1]
    links.resize(live.size() * 8)
    var j := 0
    for i in live:
        links[j] = i - 1 if coverage[i - 1] else i
        links[j + 1] = i + 1 if coverage[i + 1] else i
        links[j + 2] = i - width if coverage[i - width] else i
        links[j + 3] = i + width if coverage[i + width] else i
        links[j + 4] = i - width - 1 if coverage[i - width - 1] and (coverage[i - 1] or coverage[i - width]) else i
        links[j + 5] = i - width + 1 if coverage[i - width + 1] and (coverage[i + 1] or coverage[i - width]) else i
        links[j + 6] = i + width - 1 if coverage[i + width - 1] and (coverage[i - 1] or coverage[i + width]) else i
        links[j + 7] = i + width + 1 if coverage[i + width + 1] and (coverage[i + 1] or coverage[i + width]) else i
        j += 8


func impulse(position: Vector2, amount: float) -> void:
    var point := Vector2i((position / CELL).floor()) - offset
    if point.x < 2 or point.x >= width - 2 or point.y < 2 or point.y >= height - 2:
        return
    var i := point.y * width + point.x
    if coverage.is_empty() or not coverage[i]:
        return
    # Bilinear deposition in the same centre convention as height_at.
    # Return the dry part to the wet cell, conserving the applied impulse.
    var frac := position/CELL-Vector2(offset+point)-Vector2(.5,.5)
    var dx := 1 if frac.x>0 else -1
    var dy := width if frac.y>0 else -width
    frac=frac.abs()
    var x := frac.x*(1.-frac.y)
    var y := (1.-frac.x)*frac.y
    var xy := frac.x*frac.y
    deposit(i+dx if coverage[i+dx] else i,x*amount)
    deposit(i+dy if coverage[i+dy] else i,y*amount)
    var through := coverage[i+dx+dy] and (coverage[i+dx] or coverage[i+dy])
    deposit(i+dx+dy if through else i,xy*amount)
    deposit(i,(1.-x-y-xy)*amount)


func deposit(i: int, amount: float) -> void:
    now[i] = clampf(now[i] + amount, -3.0, 3.0)
    before[i] = clampf(before[i] - amount * 0.15, -3.0, 3.0)
    colors[i * 2 + 1] = mini(255,colors[i * 2 + 1] + roundi(117. * absf(amount)))
    colors[i * 2] = clampi(128 + roundi(now[i] * 67.0), 0, 255)
    dirty = true


func sample(point: Vector2) -> float:
    var p := Vector2i((point / CELL).floor()) - offset
    if p.x < 1 or p.x >= width - 1 or p.y < 1 or p.y >= height - 1:
        return 0.0
    return now[p.y * width + p.x]


func height_at(point: Vector2) -> float:
    var g := point/CELL-Vector2(offset)-Vector2(.5,.5)
    var base := Vector2i(g.floor())
    if base.x < 0 or base.y < 0 or base.x >= width-1 or base.y >= height-1:
        return 0.
    var frac := g-Vector2(base)
    var i := base.y*width+base.x
    return lerpf(lerpf(now[i],now[i+1],frac.x),lerpf(now[i+width],now[i+width+1],frac.x),frac.y)


func step() -> void:
    var start := Time.get_ticks_usec()
    var cursor := 0
    for n in live.size():
        var i := live[n]
        var s := now[i]
        var laplace := (now[links[cursor]] + now[links[cursor + 1]]) * horizontal
        laplace += (now[links[cursor + 2]] + now[links[cursor + 3]]) * vertical
        laplace += (now[links[cursor + 4]] + now[links[cursor + 5]] + now[links[cursor + 6]] + now[links[cursor + 7]]) * corner - main_weight*s
        var next := s + (s - before[i]) * 0.945 + laplace * speed[n] - s * 0.004
        before[i] = clampf(next, -3.25, 3.25)
        colors[i * 2] = clampi(128 + roundi(next * 67.0), 0, 255)
        var pulse := colors[i * 2 + 1] - 128
        var energy := absf(next - s)
        if pulse > 0 or energy > .036:
            var flash := pulse * .928 + 243.0 * maxf(0.,energy - .036)
            colors[i * 2 + 1] = 128 + mini(127, floori(flash))
        cursor += 8
    var previous := before
    before = now
    now = previous
    dirty = true
    tick_cost_us = Time.get_ticks_usec() - start


func send(shader: ShaderMaterial) -> void:
    if dirty:
        texture.update(snapshot())
        dirty = false
    shader.set_shader_parameter("tide_tex", texture)
    shader.set_shader_parameter("tide_grid", Vector4(offset.x * CELL, offset.y * CELL, width * CELL, height * CELL))
