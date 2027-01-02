## Wet Pixels. A paletted stage with separately registered reflection planes.
extends Node2D
const Book = preload("book.gd")
const Chorus = preload("chorus.gd")
var embers := Chorus.new()
const Pigment = preload("pigment.gdshader")
const Volume = preload("volume.gdshader")
var ether: ShaderMaterial
const Matter = preload("matter.gdshader")
const Impression = preload("pigment_pass.gd")
const Climate = preload("climate.gd")
const Estuary = preload("estuary.gdshader")
const Runoff = preload("runoff.gd")
var runoff := Runoff.new()
const Silk = preload("silk.gd")
const Water = preload("water.gd")
var size := Vector2i(960,540)
var book := Book.new()
var weather := Climate.new()
var water := Water.new()
var actors: Array = []
var passes: Array[Impression] = []
var buffers: Array[SubViewport] = []
var light: ShaderMaterial
var output: ColorRect
var ready_to_draw := false
var camera := Vector2.ZERO
var pan := Vector2.ZERO
var disc := Vector2.ZERO
var level := 0.0
var seconds := 0.0
var hour := 17.8
var study := 0
var touches := PackedVector4Array()
var ring_count := 0
var pending: Array[Vector3] = []
var warmed := false
var air := Vector4.ZERO
var sunlight := Vector3.ZERO
# Selected body, visible fraction, violet twilight, normalized solar phase.
var orbit := Vector4.ZERO
## An out-and-back crossing. Keep the whole assembly on one exposure clock.
class Passage:
    var span: int
    var phase: int
    var zero: int
    var position := Vector2.ZERO
    var origin: Vector2
    var contacts: Array
    var widths := PackedFloat64Array()
    var offsets := PackedFloat64Array()
    var advance: float
    var duration: float
    var direction := 1
    var ratio := 0.0
    var row := 0
    var velocity := 0.0
    var heave := 0.0
    var pitch := 0.0
    var draught := 0.0
    var hull := Vector3.ZERO

    func _init(data: Dictionary) -> void:
        span = int(data.cycle)
        phase = int(data.shift)
        zero = int(data.offset)
        duration = float(data.period)
        origin = Vector2(data.origin[0],data.origin[1])
        contacts = data.contacts
        advance = float(data.advance)
        var elapsed := 0.0
        widths.append(elapsed)
        for i in data.times.size():
            elapsed += data.times[i]
            widths.append(elapsed*.001)
            offsets.append(float(data.samples[i]))
        offsets.append(advance)

    func move(t: float, wind: float) -> void:
        var segment := floori((t+.0000001)/duration)
        var laps := posmod(segment+phase, 2*span)
        direction = 1 if laps < span else -1
        var start := (mini(laps,span*2-laps)+zero)*advance
        var timer := fposmod(t+.0000001,duration)
        ratio = timer/duration
        row = clampi(widths.bsearch(timer,false)-1,0,offsets.size()-2)
        var step := widths[row+1]-widths[row]
        velocity = (offsets[row+1]-offsets[row])/step
        var fraction := (timer-widths[row])/step
        var progress := lerpf(offsets[row],offsets[row+1],fraction)
        heave = (.7+absf(wind)*.51)*(sin(t*3.13)*.75+.46*sin(t*4.32+.94)) + .66*sin(TAU*(ratio-.017))
        position = origin+Vector2(start+direction*progress,heave)
        pitch = 0.

    func ride(water_body, eye: Vector2, wind: float, t: float) -> void:
        if hull.z <= 0.:
            return
        var mid := position+Vector2(eye.x*(1.-hull.z),draught)
        var a := 0.
        var b := 0.
        for j in 8:
            var x := float(j)/7.
            a += float(water_body.height_at(mid+Vector2(direction*hull.x*x,0.)))
            b += float(water_body.height_at(mid+Vector2(direction*hull.y*x,0.)))
        var lift := clampf(-(a+b)*.16,-1.7,1.7)
        var swell := (.0012+.006*wind*wind)*(sin(t*3.13+1.6)+.36*cos(t*5.36+.7))
        pitch = clampf(swell+.0038*(b-a),-.027,.027)
        heave += lift
        position.y += lift

    func relative(point: Vector2) -> Vector2:
        return position+(point-origin).rotated(pitch)*Vector2(direction,1)

    func contact() -> Vector2:
        return relative(origin+Vector2(contacts[row][0],contacts[row][1]))


## A monotone Hermite clock lets staggered actions run on the same timeline
## without distorting a short contact or changing that strip's exposure sheet.
class Tempo:
    var time := PackedFloat64Array()
    var readings := PackedFloat64Array()
    var slopes := PackedFloat64Array()

    func _init(knots: Array) -> void:
        var speeds := PackedFloat64Array()
        for row in knots:
            time.append(row[0])
            readings.append(row[1])
            if time.size() > 1:
                speeds.append((readings[-1]-readings[-2])/(time[-1]-time[-2]))
        for i in time.size():
            var a: float = speeds[i-1]
            var b: float = speeds[i % speeds.size()]
            slopes.append(0. if a*b<=0. else 2.*a*b/(a+b))

    func read(t: float) -> float:
        var span := time[-1]
        var cursor := fposmod(t,span)
        var i := clampi(time.bsearch(cursor,false)-1,0,time.size()-2)
        var duration := time[i+1]-time[i]
        var a := (cursor-time[i])/duration
        var b := 1.-a
        return floorf(t/span)*readings[-1]+lerpf(readings[i],readings[i+1],a*a*(3.-2.*a))+duration*a*b*(slopes[i]*b-slopes[i+1]*a)


var clocks := {}
var crossings: Array[Passage] = []
const MAX_FLAMES := 8
var sources := PackedVector4Array()
var colours := PackedVector4Array()
var jets := PackedVector4Array()
var inkwells := PackedVector4Array()
var grounding := PackedVector4Array()


func travel(t: float) -> void:
    for course in crossings:
        course.move(t,air.x)
        course.ride(water,camera,air.x,t)


func disturb() -> void:
    var tick := water.at_tick
    var t := tick*water.STEP
    travel(t)
    for emitter in book.scene.effects:
        if emitter.k == "hull":
            var course: Passage = crossings[int(emitter.course)]
            var world := course.relative(Vector2(emitter.x,emitter.y))
            world.x += camera.x*(1.-float(emitter.get("depth",.81)))
            var bow := world+Vector2(emitter.bow*course.direction,-4)
            var back := world+Vector2(emitter.stern*course.direction,2)
            var advance := course.velocity*.0032
            water.impulse(bow, (.74+.46*cos(9.*t))*advance)
            water.impulse(back, -advance*.79)
            var pole := course.contact()
            pole.x += camera.x*(1.-float(emitter.get("depth",.81)))
            if course.ratio < .02:
                water.impulse(pole, .43)
            elif course.ratio < .644:
                water.impulse(pole, -.047)
            elif course.ratio < .69:
                water.impulse(pole, .26*cos((course.ratio-.644)*47.))
        if emitter.k == "strike":
            var tempo: Tempo = clocks.get(emitter.get("clock",""))
            var now := tempo.read(t) if tempo else t
            var previous := tempo.read(t-water.STEP) if tempo else t-water.STEP
            var age := fposmod(now-float(emitter.trigger),float(emitter.period))
            if age < now-previous:
                var contact := Vector2(emitter.x,emitter.y)
                contact.x += camera.x*(1.-float(emitter.get("depth",1.)))
                water.impulse(contact,float(emitter.force))
        if emitter.k == "fall":
            var width: float = emitter.get("width",5.)
            water.impulse(Vector2(emitter.x+camera.x*(1.-float(emitter.get("depth",.42)))+sin(t*11.)*width,emitter.y),sin(t*18.)*.56)
    var rain := weather.wet.x + weather.other.x
    if rain > .03:
        var seed_drop := RandomNumberGenerator.new()
        seed_drop.seed = tick*8137+131909
        for i in roundi(rain*14.):
            var p := Vector2(seed_drop.randf()*size.x+camera.x,seed_drop.randf_range(level,size.y+camera.y))
            water.impulse(p,seed_drop.randf_range(-.42,.46))


func lamplight() -> void:
    var i := 0
    for wick in book.scene.lights:
        if i >= MAX_FLAMES:
            break
        var point := Vector2(wick.x,wick.y)
        var foot: float = wick.get("foot",level)
        var depth: float = wick.get("depth",.61)
        var center := int(wick.get("course",-1))
        if center >= 0:
            var crossing := crossings[center]
            point = crossing.relative(point)
            foot += crossing.heave
            depth = float(wick.get("depth",.81))
        if wick.has("swing"):
            var u := TAU*seconds/float(wick.swing)
            point.x += roundf(1.5*sin(2.*u+.61)+sin(u))
        point -= Vector2(camera.x*depth,camera.y)
        foot -= camera.y
        if point.x < -wick.r or point.x > size.x+wick.r:
            continue
        var frequency := seconds*7.71+3.1*i
        var flicker := .946+.07*sin(frequency)+.039*sin(frequency*1.98+.25)+.028*sin(frequency*4.23)
        var energy := float(wick.gain)*flicker*(1.-.77*sunlight.z*(1.-air.y))
        var tint := Color.from_string(wick.hue,Color.ORANGE)
        var ratio: float = wick.get("ratio",.84)
        sources[i] = Vector4(roundf(point.x),roundf(point.y),float(wick.r),energy)
        colours[i] = Vector4(tint.r,tint.g,tint.b,depth)
        grounding[i] = Vector4(roundf(foot), roundf(foot+(foot-point.y)*ratio),ratio,float(wick.get("stretch",1.)))
        i += 1
    for mat: ShaderMaterial in [passes[0].material,passes[1].material,light]:
        mat.set_shader_parameter("wicks", i)
        mat.set_shader_parameter("sources",sources)
        mat.set_shader_parameter("colours",colours)
        mat.set_shader_parameter("grounding",grounding)


func configure(path: String, resolution := Vector2i(960, 540)) -> Error:
    if ready_to_draw:
        return ERR_ALREADY_IN_USE
    var error := book.read(path)
    if error != OK:
        return error
    if not book.plates.has("swatches") or not book.scene.get("special", {}).has("water"):
        return ERR_INVALID_DATA
    var spec: Dictionary = book.scene.special
    for name_key in spec.get("clocks",{}):
        clocks[name_key] = Tempo.new(spec.clocks[name_key])
    for data in spec.get("routes",[]):
        crossings.append(Passage.new(data))
    touches.resize(16)
    for emitter in book.scene.effects:
        if emitter.k == "hull":
            var vessel := crossings[int(emitter.course)]
            vessel.hull = Vector3(emitter.bow,emitter.stern,float(emitter.get("depth",.81)))
            vessel.draught = float(emitter.y)-vessel.origin.y
    for buffer in [sources,colours,grounding,jets,inkwells]:
        buffer.resize(MAX_FLAMES)
    size = resolution
    pan = Vector2(spec.span[0],spec.span[1])
    level = float(spec.water)
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    light = ShaderMaterial.new()
    light.shader = Estuary
    for i in 3:
        var v := SubViewport.new()
        v.size = size
        v.disable_3d = true
        v.transparent_bg = true
        v.gui_disable_input = true
        v.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
        v.render_target_update_mode = SubViewport.UPDATE_ALWAYS
        add_child(v)
        buffers.append(v)
        var layer := Impression.new()
        layer.atlas = book
        layer.reverse = i == 1
        layer.horizon = level
        layer.dim = Vector2(size)
        var mixed := ShaderMaterial.new()
        mixed.shader = Matter if i == 2 else Pigment
        mixed.set_shader_parameter("swatches",book.plates.swatches)
        mixed.set_shader_parameter("screen_size",Vector2(size))
        mixed.set_shader_parameter("below",layer.reverse)
        layer.material = mixed
        v.add_child(layer)
        passes.append(layer)
        light.set_shader_parameter(["ink_tex","mirror_tex","matter_tex"][i], v.get_texture())
    light.set_shader_parameter("screen_size",Vector2(size))
    light.set_shader_parameter("level",level)
    var r := RandomNumberGenerator.new()
    r.seed = 13101
    var grain := PackedByteArray()
    grain.resize(65536)
    for i in grain.size():
        grain[i] = r.randi() & 255
    var field := Image.create_from_data(256,256,false,Image.FORMAT_L8,grain)
    var noise_tile := ImageTexture.create_from_image(field)
    light.set_shader_parameter("salt", noise_tile)
    for layer in [passes[0],passes[1]]:
        layer.material.set_shader_parameter("salt",noise_tile)
    var air_field := SubViewport.new()
    air_field.size = size/2
    air_field.disable_3d = true
    air_field.transparent_bg = true
    air_field.gui_disable_input = true
    air_field.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    add_child(air_field)
    ether = ShaderMaterial.new()
    ether.shader = Volume
    ether.set_shader_parameter("salt",noise_tile)
    ether.set_shader_parameter("matter_tex",buffers[2].get_texture())
    ether.set_shader_parameter("screen_size",Vector2(size))
    ether.set_shader_parameter("level",level)
    var air_brush := ColorRect.new()
    air_brush.size = Vector2(air_field.size)
    air_brush.material = ether
    air_field.add_child(air_brush)
    light.set_shader_parameter("air_tex",air_field.get_texture())
    output = ColorRect.new()
    output.size = Vector2(size)
    output.mouse_filter = Control.MOUSE_FILTER_IGNORE
    output.material = light
    add_child(output)
    var assembled := embers.setup(self,buffers[2].get_texture(),true)
    if assembled != OK:
        return assembled
    add_child(embers)
    for row in book.scene.cast:
        var item: Dictionary = row.duplicate()
        item.strip = book.clips[row.k]
        if item.has("clock"):
            item.tempo = clocks[row.clock]
        if row.has("silk"):
            item.fabric = Silk.new(row.silk,row.depth)
        item.origin = Vector2(row.x,row.y)
        item.at = item.origin
        item.attr = Color(row.depth,row.get("type",0.0),0,1.0)
        item.fixed = float(row.get("bank",level))
        item.reflection = bool(row.get("reflect",true))
        item.ratio = float(row.get("ratio",.94 if item.fixed == level else .84))
        item.flip = bool(item.get("flip",false))
        item.cel = item.strip.frames[0]
        item.pitch = 0.
        actors.append(item)
    runoff.lay_out(actors,size)
    light.set_shader_parameter("beads",runoff.texture)
    weather.set_season(1,true)
    water.initialize(book.surface,size,true)
    water.follow(Vector2.ZERO)
    ready_to_draw = true
    return OK


func bookmark(which: int) -> void:
    var row: Array = book.scene.books[posmod(which,book.scene.books.size())]
    camera = Vector2(row[1],row[2])


func splash(point: Vector2, gain := 1.0) -> void:
    if point.y >= level and pending.size()<48:
        pending.append(Vector3(point.x,point.y,gain))


func wave_tick() -> void:
    water.follow(camera)
    var integrate := floori(seconds / water.STEP + .000001)
    if not warmed or integrate < water.at_tick or integrate - water.at_tick > 12:
        water.reset()
        ring_count = 0
        water.at_tick = integrate - 18
        warmed = true
    while water.at_tick < integrate:
        water.at_tick += 1
        disturb()
        water.step()
    for event in pending:
        water.impulse(Vector2(event.x,event.y),event.z)
        if ring_count == touches.size():
            for j in ring_count-1:
                touches[j] = touches[j+1]
            ring_count -= 1
        touches[ring_count] = Vector4(event.x,event.y,seconds,event.z)
        ring_count += 1
    pending.clear()
    var keeping := 0
    for j in ring_count:
        if seconds-touches[j].z < 1.86:
            touches[keeping] = touches[j]
            keeping += 1
    ring_count = keeping
    light.set_shader_parameter("touches",touches)
    light.set_shader_parameter("ring_count",ring_count)
    water.send(light)
    water.send(passes[0].material)
    water.send(passes[1].material)


func expose() -> void:
    var h := fposmod(hour,24.0)
    var elevation := sin((h-6.)*TAU/24.)
    var night := 1.0 - smoothstep(-.453,-.019,elevation)
    var daylight := smoothstep(.10,.71,elevation)
    sunlight = Vector3(night,1.-night-daylight,daylight)
    var coord: Array = book.scene.special.sun
    var sweep := cos((h-6.)*TAU/24.)
    var moon := elevation < -.178
    var shift := 56.*(1.+sweep)
    var height := 0.
    if moon:
        height = 220.*(1.-smoothstep(.183,.584,-elevation))-16.*pow(-elevation,1.36)
        shift = 6.-66.*sweep
    else:
        height = -194.*pow(maxf(elevation,0.),1.51)+223.*smoothstep(-.031,.22,-elevation)
        shift += 41.*sweep*daylight
    disc = Vector2(coord[0]+shift,coord[1]+height)
    var visible := 1.-smoothstep(level-64.,level+69.,disc.y)
    var afterglow := exp(-pow((elevation+.189)/.151,2.))
    orbit = Vector4(float(moon),visible,afterglow,h/24.)
    disc = (disc-Vector2(camera.x*.081,camera.y)).round()


## A signed pose axis for wind-bent drawings. Evaluate correlated gusts at the
## patch's coordinate. The mean is transported continuously between presets.
func wind_pose(info: Array, count: int) -> int:
    var patch := float(info[0])*7.76
    var advected := patch-weather.drift*.93
    var s := seconds
    var breeze := (.086+.21*absf(air.x))
    var pulses := sin(advected+s*.81)+.62*cos(advected*1.83+s*2.35)+.16*sin(patch*3.1-s*4.52)
    var amount := (air.x*.71+breeze*pulses)*float(info[2])
    var center := (count-1)*.5
    return clampi(roundi(center+center*amount/float(info[1])),0,count-1)


## Advance the drawing at its own exposure rate and the root at display rate.
## Hold offstage between cues. The reflection stays hinged to the waterline
## even when the actor takes off, banks, or returns from the other side.
func airborne(row: Dictionary,t: float) -> Vector2:
    var path: Dictionary = row.flight
    var strip: Book.Strip = row.strip
    row.cel = null
    for cue in path.cues:
        var age := fposmod(t-float(cue[0])+.0000001,float(path.period))
        if age >= strip.duration:
            continue
        var n := strip.sample(age)
        var a := strip.ends[n-1] if n else 0.
        var f := (age-a)/(strip.ends[n]-a)
        var here: Array = path.keys[n]
        var there: Array = path.keys[mini(n+1,path.keys.size()-1)]
        row.flip = cue[1]
        row.cel = strip.frames[n]
        var point := Vector2(lerpf(here[0],there[0],f),lerpf(here[1],there[1],f))
        if row.flip:
            point.x *= -1.
        return point
    return Vector2.ZERO


func resolve() -> void:
    travel(seconds)
    lamplight()
    var vent_count := 0
    for row in actors:
        var at: Vector2 = row.origin
        var heave := 0.0
        if row.has("course"):
            var crossing: Passage = crossings[int(row.course)]
            at = crossing.relative(at)
            row.flip = crossing.direction < 0
            row.pitch = crossing.pitch
            heave = crossing.heave
        if row.k == "sun":
            var center: Array = book.scene.special.sun
            at += disc-Vector2(center[0],center[1])
        else:
            at -= Vector2(camera.x*float(row.depth),camera.y)
        if row.has("glide"):
            var glide: Array = row.glide
            var clock := seconds*float(glide[0])+4.7*weather.drift
            var span := float(glide[1])
            var side := fposmod(float(row.origin.x)+clock+140.,span)-140.-float(row.origin.x)
            var u := side/float(glide[5])
            var seed_angle := float(glide[4])
            at.x += side
            at.y += float(glide[3])*(sin(TAU*u+seed_angle)-sin(seed_angle))
            at.y += sin(seconds*TAU/row.strip.duration+seed_angle)*2.
            at.y += float(glide[2])*sin(side*.0021)
        if row.has("breeze"):
            at.x += sin(weather.drift*.031+row.breeze*1.6)*row.breeze*1.36
        if row.has("flight"):
            at += airborne(row,seconds)
        elif row.has("breeze_axis"):
            var trip := crossings[int(row.course)]
            var columns := trip.offsets.size()-1
            var variants := int(row.breeze_axis[0])
            var x := trip.position.x*.004-1.3*weather.drift
            var puff := .107*sin(x+seconds*.94)+.042*sin(1.7*x+seconds*1.62)
            var force := (air.x+puff)*trip.direction/float(row.breeze_axis[1])
            var turn := clampi(roundi((force+1.)*.5*(variants-1)),0,variants-1)
            row.cel = row.strip.frames[turn*columns+trip.row]
        elif row.has("wind"):
            row.cel = row.strip.frames[wind_pose(row.wind,row.strip.frames.size())]
        else:
            row.cel = row.strip.at(row.tempo.read(seconds) if row.has("tempo") else seconds)
        if row.has("fabric"):
            var fabric: Silk = row.fabric
            fabric.pose(row.cel,book.maps[row.cel.page].get_size(),seconds,weather.drift,air.x,weather.wet.z)
        row.at = at.round()
        row.base = roundf(float(row.fixed)+heave-camera.y)
        if row.reflection:
            row.attr.b = clampf((row.base-level+camera.y+1.)/255.,0.,1.)
        if row.get("flare",false):
            var age := weather.since_discharge(seconds)
            if weather.other.z < .01 or age < -.2 or age > 1.08:
                row.cel = null
            else:
                var index := posmod(weather.leader(seconds),row.strip.frames.size())
                row.cel = row.strip.frames[index]
                row.attr = Color(row.depth,.95,(age+.2)/1.28,weather.other.z)
        if row.has("jet") and vent_count < jets.size():
            var rect: Rect2 = row.cel.source
            jets[vent_count] = Vector4(row.at.x,row.at.y,row.jet[0],row.jet[1])
            inkwells[vent_count] = Vector4(rect.position.x,rect.position.y,row.jet[2],row.jet[3])
            row.attr = Color(row.depth,.87,float(vent_count)/255.,1.)
            vent_count += 1
    passes[0].material.set_shader_parameter("jets",jets)
    passes[0].material.set_shader_parameter("inkwells",inkwells)
    for layer in passes:
        layer.rows = actors
        layer.eye = camera
        layer.queue_redraw()


func paint() -> void:
    if not ready_to_draw:
        return
    weather.transport(seconds)
    air = weather.sample(seconds)
    embers.cast()
    expose()
    wave_tick()
    resolve()
    runoff.cast(seconds,air.x,weather.wet.x,weather.other.x,weather.wet.z)
    for mat: ShaderMaterial in [passes[0].material,passes[1].material,light]:
        mat.set_shader_parameter("exposure",sunlight)
        mat.set_shader_parameter("air",air)
        mat.set_shader_parameter("orbit",orbit)
        mat.set_shader_parameter("seasons",weather.season)
        if mat != light:
            mat.set_shader_parameter("camera",Vector2(camera.x*.12,camera.y))
            mat.set_shader_parameter("world_eye",camera.round())
            mat.set_shader_parameter("waterline",level-camera.y)
            mat.set_shader_parameter("drift",weather.drift)
            mat.set_shader_parameter("other",weather.other)
        mat.set_shader_parameter("cursor",seconds)
        mat.set_shader_parameter("disc",disc)
        mat.set_shader_parameter("study",study)
        mat.set_shader_parameter("wet" if mat == light else "water",weather.wet)
    light.set_shader_parameter("other",weather.other)
    light.set_shader_parameter("drift",weather.drift)
    light.set_shader_parameter("eye",camera.round())
    ether.set_shader_parameter("cursor",seconds)
    ether.set_shader_parameter("air",air)
    ether.set_shader_parameter("drift",weather.drift)
    ether.set_shader_parameter("wet",weather.wet)
    ether.set_shader_parameter("eye",camera.round())
    ether.set_shader_parameter("disc",disc)
