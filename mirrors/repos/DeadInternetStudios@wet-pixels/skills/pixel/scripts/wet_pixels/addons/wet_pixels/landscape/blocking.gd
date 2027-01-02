## One evaluated pose feeds ink, light, shadow and water at the same instant.
extends RefCounted

const Book = preload("book.gd")
const Carrier = preload("carrier.gd")
const Runlet = preload("runlet.gd")
var runlet: Runlet
const Impacts = preload("impacts.gd")
var impacts: Impacts
var paddling: Impacts
var underparts: Dictionary = {}
var lower: Book.Cel
var lining: Book.Strip

var record: Dictionary
var strip: Book.Strip
var cel: Book.Cel
var root: Vector2
var point: Vector2
var depth: float
var foot: float
var casts: float
var reflected: float
var lift := 0.0
var mirror := false
var mode: String
var phase: float
var speed: float
var wind := 0.0
var hidden := false
var number: int
var previous := 0.0
var chosen: String
var route_duration := 0.0
var route: Array = []
var controls := PackedVector2Array()
var variants: Dictionary = {}
var carrying := false
var lamp_offset := Vector2.ZERO
var light_offset := Vector2.ZERO
var score: Array = []
var stop_ms := PackedInt64Array()
var direction := 1.0
var gait := -1
var bag: Book
var radius := 0.0
var afloat := false
var submerged := false
var liquid := false
var mobile := false
var transport: Carrier
var lane := -1
var hull := -1
var roll := 0.
var stretch := 1.
var cue_index := 0
var shutter_ms := -1.
var local_force := PackedFloat32Array()
var force_period := 0.
var rose_bias := PackedVector2Array()
var rose_waves := PackedVector4Array()

func _init(binding: Dictionary, book: Book, index: int) -> void:
    record = binding
    bag = book
    route = binding.get("route", [])
    variants = binding.get("variants", {})
    afloat = binding.get("afloat", false)
    submerged = binding.get("submerged", false)
    liquid = binding.get("liquid", false)
    mobile = not route.is_empty()
    number = index
    root = Vector2(record.x, record.y)
    point = root
    if record.has("runlet"):
        runlet = Runlet.new(record.runlet,root-Vector2(0.,binding.get("lift",0.)))
    for leg in route:
        route_duration += leg[1]
        radius = maxf(radius, root.distance_to(Vector2(leg[2],leg[3])))
    if binding.get("flow", false) and route.size() > 2:
        fair_path()
    depth = record.get("z", root.y)
    chosen = binding.k
    strip = book.clips[chosen]
    if binding.has("underparts"):
        underparts = binding.underparts
    if binding.has("paddling"):
        paddling = Impacts.new()
        paddling.index(binding.paddling,route_duration)
    if binding.has("contacts"):
        impacts = Impacts.new()
        impacts.index(record.contacts,strip.duration)
    foot = record.get("foot", minf(strip.bounds.size.x * 0.32, 34.0))
    mode = record.get("mode", "")
    lane = record.get("lane", -1)
    hull = record.get("hull", -1)
    if mode == "wind" and binding.has("windrose"):
        for row in binding.windrose:
            rose_bias.append(Vector2(row[0], row[1]))
            rose_waves.append(Vector4(row[2], row[3], row[4], row[5]))
    if mode == "wind" and binding.has("local_force"):
        var samples: Array = binding.local_force
        force_period = float(samples[0])
        local_force = PackedFloat32Array(samples.slice(1))
    if mode == "score":
        score = binding.score
        for row in score:
            stop_ms.append(int(row[0]))
            radius = maxf(radius,Vector2(row[2],row[3]).length())
    if mode == "visit":
        for stop in record.nectar:
            route_duration += stop.rest + stop.travel
            radius = maxf(radius,root.distance_to(Vector2(stop.root[0],stop.root[1])) + absf(stop.bow) + stop.rise)
    phase = float(record.get("phase", 0.0)) * 0.001
    speed = record.get("speed", 1.0)
    casts = record.get("cast", 1.0)
    reflected = record.get("reflect", 1.0)
    if submerged:
        casts = 0.0
        foot = 0.0
        reflected = 0.0
    mirror = record.get("mirror", false)
    cel = strip.frames[0]
    if not underparts.is_empty():
        pair_at(0.)


func pair_at(local: float) -> void:
    lining = bag.clips.get(underparts.get(chosen,""))
    lower = lining.at(local) if lining else null


func choose(book: Book, key: String) -> void:
    if key != chosen:
        chosen = key
        strip = book.clips[key]
        if impacts and strip.duration != impacts.period:
            impacts.index(record.contacts,strip.duration)


# The same two arrival clocks drive surf.gdshaderinc. The total phase
# derivative stays positive (1.785 - .56 * .553 - .35 * 2.88 > 0).
# Solve for the last crossing so stepping backwards keeps every drop intact.
static func breaker_phase(signal_row: Array, t: float) -> float:
    var a := t-float(signal_row[0])
    var b := t-float(signal_row[1])
    var r := float(signal_row[2])
    var g := float(signal_row[3])
    var swell := sin(a*.486+1.6*r)*.68+cos(b*.693)*.32
    return a*1.785+swell*.56+r*1.65+g*.66+.35*sin(b*2.88+r*1.68+g*.62)+.126


static func last_break(signal_row: Array, t: float) -> float:
    var phase0 := floorf(breaker_phase(signal_row,t)/TAU)*TAU
    var linear := (phase0-1.65*float(signal_row[2])-.66*float(signal_row[3])-.126)/1.785+float(signal_row[0])
    var left := linear-.52
    var right := minf(t,linear+.52)
    for i in 16:
        var middle := (left+right)*.5
        if breaker_phase(signal_row,middle) < phase0:
            left = middle
        else:
            right = middle
    return right


func strike(t: float, storm: float, still: bool) -> void:
    if still:
        hidden = true
        return
    var data: Array = record.signal
    var birth := last_break(data,t)
    var age := maxf(.0,t-birth)
    var strength := .64+.16*float(data[4])+.67*storm
    strength += .26*sin((birth-float(data[0]))*.486+1.6*float(data[2]))
    strength += .19*cos((birth-float(data[1]))*2.88+1.68*float(data[2])+.62*float(data[3]))
    strength *= float(data[5])
    if strength < .4:
        hidden = true
        return
    var i := 2 if strength>1.17 else (1 if strength>.72 else 0)
    choose(bag,variants.wash[i])
    hidden = age >= strip.duration
    if not hidden:
        cel = strip.at(age)


# Chord speeds are shared by both sides of each join. This is measured in
# elapsed seconds, so an animal can brake over a shorter arc without a snap.
func fair_path() -> void:
    var count := route.size()
    var v := PackedVector2Array()
    for i in count:
        var prev: Array = route[posmod(i - 2, count)]
        var here: Array = route[posmod(i - 1, count)]
        var following: Array = route[i]
        var delta := Vector2(following[2], following[3]) - Vector2(prev[2], prev[3])
        v.append(delta * (0.92 / (float(here[1]) + float(following[1]))))
    for i in count:
        var leg: Array = route[i]
        controls.append(v[i] * float(leg[1]) / 3.0)
        controls.append(v[(i+1) % count] * float(leg[1]) / -3.0)


func along(index: int, leg: Array, at: Vector2, end: Vector2, u: float) -> Vector2:
    if not controls.is_empty():
        return at.bezier_interpolate(at + controls[2 * index], end + controls[2 * index + 1], end, u)
    var here := at.lerp(end, u)
    if leg.size() >= 6:
        here.y += sin(u * PI) * float(leg[5])
    return here


# A stationary fluid parcel keeps the path the swimmer took through it.
# Sample the route without changing the current cel, direction or sort order.
func water_position(seconds: float) -> Vector2:
    return water_phase(seconds * speed + phase)


func water_phase(t: float) -> Vector2:
    if route_duration <= 0.0:
        return root
    var cursor := fposmod(t, route_duration)
    var at := root
    for index in route.size():
        var leg: Array = route[index]
        var end := Vector2(leg[2], leg[3])
        var duration := float(leg[1])
        if cursor < duration:
            var u := clampf(cursor / duration, 0.0, 1.0)
            var here := along(index, leg, at, end, u)
            here.y += 1.15 * sin(t * 2.63 + root.y * 0.16)
            return here
        at = end
        cursor -= duration
    return at


func follow_route(t: float, weather: int, still: bool) -> void:
    var cursor := fposmod(t, route_duration)
    var at := root
    for index in route.size():
        var leg: Array = route[index]
        var end := Vector2(leg[2], leg[3])
        var duration := float(leg[1])
        if cursor >= duration:
            cursor -= duration
            at = end
            continue
        var token: String = leg[0]
        var picks: Array = variants[token]
        var variant := mini(picks.size() - 1, weather)
        carrying = variant == 2 and record.get("carried", false)
        direction = -1.0 if token.ends_with("3") or token.ends_with("1") else 1.0
        lamp_offset = Vector2(13.0 * direction, -6.0)
        choose(bag, picks[variant])
        mirror = leg.size() >= 5 and leg[4]
        var u := clampf(cursor / duration, 0.0, 1.0)
        var steps := maxi(1, roundi(duration / strip.duration))
        var local := cursor
        gait = -1
        if at != end and record.get("stride", false):
            local = u * steps * strip.duration
            var count := steps * strip.frames.size()
            u = floor(u * count + 0.5) / count
            gait = floori(local / strip.duration * 2.0)
        point = along(index, leg, at, end, u)
        if leg.size() >= 7:
            lift += 4.0 * u * (1.0 - u) * float(leg[6])
            if record.get("leap", false):
                local = u * strip.duration
        cel = strip.at(local)
        if afloat:
            point.y += 1.15 * sin(t * 2.63 + root.y * 0.16)
        if still:
            choose(bag, record.k)
            point = root
            cel = strip.frames[0]
            mirror = record.get("mirror", false)
        if not underparts.is_empty():
            pair_at(0. if still else local)
        return


static func front_at(anchor: Vector2, seconds: float) -> float:
    return seconds * 1.59 - anchor.x * .018 - anchor.y * .007


static func gust_at(anchor: Vector2, seconds: float) -> float:
    var front := front_at(anchor, seconds)
    return .32 + .68 * sin(front) + .37 * sin(front * 2.22 + anchor.y * .013)


func resonance_index(seconds: float, strength: float, still: bool) -> int:
    # Each row measures the steady offset and the two quadratures of
    # each harmonic. The same pose number carries the flame and shadow.
    var spec: Array = record.resonance
    var u := int(spec[0])
    var v := int(spec[1])
    var a := front_at(root, seconds + phase)
    var b := a * 2.22 + root.y * .013
    var drive := 0. if still else (-strength if mirror else strength)
    var index := 0
    for axis in 2:
        var w: Array = spec[axis + 2]
        var s: float = w[0] + w[1]*sin(a) + w[2]*cos(a) + w[3]*sin(b) + w[4]*cos(b)
        var span := (u if axis == 0 else v) - 1
        var k := roundi(.5 * span * (1. + clampf(s * drive, -1., 1.)))
        index += k if axis == 0 else k * u
    return index


func rose_index(seconds: float, force: float) -> int:
    # Each affine score removes the same squared query norm. The largest
    # one selects the nearest painted pose in projected landmark distance.
    var a := front_at(root, seconds + phase)
    var b := a * 2.22 + root.y * .013
    var strength := -force if mirror else force
    var offset := Vector2(1., strength)
    var waves := Vector4(sin(a), cos(a), sin(b), cos(b)) * strength
    var best := 0
    var high := 0.
    for i in range(1, rose_bias.size()):
        var value := rose_bias[i].dot(offset) + rose_waves[i].dot(waves)
        if value > high:
            best = i
            high = value
    return best


func wind_index(seconds: float, force: float, still := false) -> int:
    if not rose_bias.is_empty():
        return 0 if still else rose_index(seconds, force)
    if record.has("resonance"):
        return resonance_index(seconds, force, still)
    var width := int(record.sunward[0]) if record.has("sunward") else strip.frames.size()
    var center := (width - 1) * 0.5
    var position := 0.0 if still else clampf(force, -1.0, 1.0)
    if not still and not local_force.is_empty() and force_period > .0:
        # World events are sampled without the tree's random breeze offset.
        var slot := fposmod(seconds,force_period)*local_force.size()/force_period
        var i := floori(slot) % local_force.size()
        var pressure := lerpf(local_force[i],local_force[(i+1)%local_force.size()],slot-floorf(slot))
        position = clampf(pressure+position*(1.-absf(pressure)*.78),-1.,1.)
    # Wind lives in the world. The atlas authoring axis follows the drawing.
    return roundi(center * (1.0 - position if mirror else 1.0 + position))


# Keep crisp registration for the metal lantern and its socket. Only the
# optical centre travels between exposures. Reject a jump to another hand.
func drawn_light(t: float, still: bool) -> Vector2:
    var positions:Array=record.filament
    var a:Array=positions[cue_index]
    var b:Array=positions[(cue_index+1)%positions.size()]
    var start:=0 if cue_index==0 else stop_ms[cue_index-1]
    var stop:=stop_ms[cue_index]
    var blend:=.0 if still else clampf((fposmod(t*1000.,stop_ms[-1])-start)/float(stop-start),0.,1.)
    var this_pin:=Vector2(a[0],a[1])
    var then_pin:=Vector2(b[0],b[1])
    if then_pin.distance_squared_to(this_pin)>4.:
        blend=.0
    return this_pin.lerp(then_pin,blend)-Vector2(0.,lift)

func sample(seconds: float, force: float, still := false, wardrobe := 0, energy := 0.0, hour := 0.0, snow := .0) -> void:
    hidden = false
    var t := seconds * speed + phase
    point = root
    lift = record.get("lift", 0.0)
    mirror = record.get("mirror", false)
    if mode == "score":
        if record.has("attire") and int(record.attire) != wardrobe:
            hidden = true
            return
        var sample_ms := 0 if still else posmod(floori(t * 1000.0 + 0.0001),stop_ms[-1])
        cue_index=stop_ms.bsearch(sample_ms,false)
        shutter_ms=-1. if still else fposmod(t*1000.,stop_ms[-1])
        var cue: Array = score[cue_index]
        cel = strip.frames[int(cue[1])]
        point += Vector2(cue[2],cue[3])
        lift = float(cue[4])
        mirror = cue[5]
        carrying = cue.size() == 8
        if carrying:
            lamp_offset = Vector2(cue[6],cue[7]-lift)
            if record.has("filament"):
                light_offset=drawn_light(t,still)
    elif mobile:
        follow_route(t, wardrobe, still)
    elif mode == "wind":
        var pose_index := wind_index(seconds,force,still)
        if record.has("sunward"):
            # Dawn at the left of the painting, dusk on the right. Return
            # gradually at night. A single row is a stationary seed head.
            var width := int(record.sunward[0])
            var half := .5 * (float(strip.frames.size())/width - 1.)
            var arc := (hour - float(record.sunward[1]) - 6.) * TAU / 24.
            var gaze := 0. if still else cos(arc) * (1. if mirror else -1.)
            pose_index += width * roundi(half * (1. + gaze))
        cel = strip.frames[pose_index]
        if record.has("pins"):
            var pin: Array = record.pins[pose_index]
            carrying = true
            lamp_offset = Vector2(-pin[0] if mirror else pin[0],pin[1])
    elif mode == "pennon":
        # Rows bend the strip from slack to taut. Columns carry the travelling
        # crease in integrated air time, so a change of preset keeps its place.
        var weave: Array = record.weave
        var across := int(weave[0])
        var rows := floori(float(strip.frames.size())/across)
        var span := clampf(.81*atan(2.9*absf(force)),0.,1.)
        var pressure := 0 if still else roundi(span*(rows-1))
        var drift := (.46*seconds+.94*energy)*speed+phase
        var tick := 0 if still else floori(fposmod(drift/float(weave[1]),1.)*across)
        mirror = (force<0.) and not still
        cel = strip.frames[pressure*across+tick]
    elif record.has("almanac"):
        # One axis of this sheet is time of day. The other is an independent
        # gesture in each row. Wrap relative to opening to allow night bloom.
        var dial: Array = record.almanac
        var width := int(dial[4])
        var dayspan := fposmod(hour - float(dial[0]), 24.0)
        var opening := smoothstep(0.0, dial[1], dayspan)
        opening *= 1.0 - smoothstep(dial[2], dial[3], dayspan)
        var open_last := floori(float(strip.frames.size()) / width) - 1
        var row := open_last if still else roundi(opening * open_last)
        var index := 0 if still else floori(fposmod(t / record.period, 1.0) * width)
        cel = strip.frames[row * width + index]
    elif mode == "snowpack":
        # A strip of increasing deposits. Ground film can melt gradually,
        # even after the last visible flake. A clean branch uses no cel.
        var amount := roundi(clampf(snow,0.,1.) * strip.frames.size())
        if amount == 0:
            hidden = true
            return
        cel = strip.frames[amount-1]
    elif mode == "clock":
        var cycle := float(record.get("hours", 12.0))
        var count := strip.frames.size()
        var step := roundi(hour / cycle * count) if not still else 0
        cel = strip.frames[posmod(step, count)]
    elif record.has("pose"):
        cel = strip.frames[int(record.pose)]
    else:
        cel = strip.at(0.0 if still else t)
    if not still:
        match mode:
            "drift":
                var bob := 0.36 if record.has("almanac") else 1.15
                point += Vector2(1.7 * sin(t * 0.78 + root.x), bob * sin(t * 2.45 + root.y * 0.2))
            "flutter":
                point += Vector2(24.0 * sin(t * 1.3) + 10.0 * cos(t * 2.32), 6.0 * sin(t * 2.4))
                lift = 22.0 + 8.0 * sin(t * 1.06) + 2.0 * sin(t * 6.5)
            "wheel":
                var running := 0.20 * seconds + energy * 1.13
                var pulse := 0.052 * sin(running * 1.55 + root.y * 0.019)
                cel = strip.at((running + pulse) * speed + phase)
    if transport != null:
        point += transport.offset
        if not transport.contains(point.x):
            hidden = true
            return
        if record.has("circumference"):
            cel = strip.frames[transport.tick(strip.frames.size(), record.circumference)]
        elif record.has("sprung"):
            var u := transport.distance + root.x
            var gain := minf(1.0, absf(transport.velocity) * 0.007)
            lift += gain * (0.53 * sin(u * 0.104) + 0.33 * sin(u * 0.173))
    point = point.round()
    depth = record.get("z", point.y)


func seat(stop: Dictionary, seconds: float, gust: Callable) -> Vector3:
    var count: int = stop.seat.size()
    var i := 0
    if count > 1:
        var anchor := Vector2(stop.root[0],stop.root[1])
        var wind0 := clampf(gust.call(anchor,seconds), -1., 1.)
        i = roundi((count - 1) * .5 * (1. + wind0))
    var q: Array = stop.seat[i]
    return Vector3(q[0], q[1], q[2])


func chord(a: Dictionary, b: Dictionary, ratio: float) -> Vector2:
    var r := Vector2(b.root[0]-a.root[0], b.root[1]-a.root[1])
    return r + r.normalized().orthogonal() * float(a.bow) * 4.0 * (1.0 - 2.0 * ratio)


func visit(seconds: float, gust: Callable) -> void:
    # Each control is a registered flower pose. A flight has an integral
    # number of beats so that a rest always begins and ends on the same fold.
    var t := fposmod(seconds * speed + phase, route_duration)
    var stations: Array = record.nectar
    var i := 0
    while i < stations.size()-1:
        var duration: float = stations[i].travel + stations[i].rest
        if t < duration: break
        t -= duration
        i += 1
    var prev: Dictionary = stations[posmod(i-1,stations.size())]
    var start: Dictionary = stations[i]
    var next: Dictionary = stations[(i+1)%stations.size()]
    var v := seat(start,seconds,gust)
    var yaw: float
    var wing: float
    if t < start.rest:
        var age: float = t / start.rest
        var a := chord(prev,start,1.).angle()
        var b := chord(start,next,0.).angle()
        yaw = lerp_angle(a,b,smoothstep(.22,.80,age))
        var slow := pow(sin(age*PI),2.)
        var flex := .68 + .32 * sin(t*5.31+phase)
        wing = 1. - .32 * slow * flex
    else:
        var u: float = (t-start.rest)/start.travel
        var k := smoothstep(0.,1.,u)
        var a := Vector2(start.root[0],start.root[1])
        var b := Vector2(next.root[0],next.root[1])
        v = v.lerp(seat(next,seconds,gust),k)
        var tangent := chord(start,next,k)
        var wind0: float = gust.call(Vector2(v.x,v.y),seconds)
        var envelope := k * (1.-k) * 4.
        var side := (b-a).normalized().orthogonal()
        var curve := side * envelope * float(start.bow)
        var glide := u + .071 * sin(TAU*u)
        var stroke: float = glide*start.beats
        v.x += curve.x + envelope*(wind0*8.6+sin(TAU*u+phase)*3.2)
        v.y += curve.y
        v.z += envelope*(start.rise+6.6*sin(TAU*2.0*u+phase)-.87*cos(stroke*TAU-.4))
        yaw = tangent.angle() + envelope * (.18 * wind0 + .11 * sin(TAU*u*2.))
        wing = fposmod(stroke,1.)
    var facing := wrapf(yaw+PI*.5,-PI,PI)
    var samples := int(record.span)
    var turns := floori(float(strip.frames.size())/samples)-1
    var aim := roundi(absf(facing) / PI * turns)
    mirror = facing < 0.
    cel = strip.frames[aim*samples+posmod(roundi(wing*samples),samples)]
    point = Vector2(v.x,v.y).round()
    lift = roundf(v.z)
    depth = v.y


static func nearer(a, b) -> bool:
    if a.depth == b.depth:
        return a.number < b.number
    return a.depth < b.depth
