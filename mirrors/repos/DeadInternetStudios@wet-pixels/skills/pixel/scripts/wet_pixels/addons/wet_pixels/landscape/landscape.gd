## Wet Pixels landscape runtime. The host owns transport, camera and the clock.
extends Node2D

const Book = preload("book.gd")
const Chorus = preload("chorus.gd")
var embers := Chorus.new()
const Carrier = preload("carrier.gd")
const Pose = preload("blocking.gd")
const Plate = preload("pass.gd")
const Climate = preload("climate.gd")
const Water = preload("water.gd")
const Buoy = preload("buoy.gd")
const Shed = preload("shed.gd")
var shedding: Array[Shed] = []
var in_view: Array[Shed] = []
const Plumes = preload("plumes.gd")
const Precipitation = preload("precipitation.gd")
const Light = preload("light.gdshader")
const Canopy=preload("canopy.gd")
var crown:Canopy
const Fan = preload("fan.gd")
var fans := Fan.new()
const Shutter = preload("shutter.gd")
var shutter := Shutter.new()
const Flight = preload("flight.gd")
var flock := Flight.new()
var chart := PackedVector4Array()
var footprints := PackedVector4Array()
var footprint_cells := PackedVector2Array()
const Receiver = preload("receiver.gdshader")
var transfer: ShaderMaterial
const Bounce = preload("bounce.gdshader")
var incident: ShaderMaterial
const Silt = preload("silt.gdshader")
const Tempera = preload("tempera.gdshader")
const Liquid = preload("liquid.gd")
var pouring: Liquid
var veins: Array[Pose] = []
var mist: ShaderMaterial
var finish: ShaderMaterial

var book := Book.new()
var drops := Precipitation.new()
var plumes := Plumes.new()
var weather := Climate.new()
var water := Water.new()
var ripples: Array = []
var falls: Array[Vector2] = []
var spans: Array[Rect2] = []
var touch := Vector2(-1900, -1900)
var current := false
var previous_camera := Vector2.ZERO
var size := Vector2i(960, 540)
var camera := Vector2.ZERO
var hour := 14.0
var seconds := 0.0
var actors: Array = []
var visible_poses: Array = []
var passes: Array = []
var buffers: Array[SubViewport] = []
var light: ShaderMaterial
var output: ColorRect
var study := 0
var air := Vector4(0.35, 0.0, 0.0, 0.0)
var wet := Vector4.ZERO
var season := Vector4.ZERO
var ready_to_draw := false
var lamp_positions := PackedVector4Array()
var lamp_colors := PackedVector4Array()
var lamp_shapes := PackedVector4Array()
var practicals: Array = []
var carriers: Array[Carrier] = []
var hulls: Array[Buoy] = []
var lantern := Vector2(-1900, -1900)
var flame_pulse := 1.0
const MAX_LIGHTS := 48
const MAX_SKIMMERS := 12
var skimmers := PackedVector4Array()

func _init() -> void:
    skimmers.resize(MAX_SKIMMERS * 4)
    lamp_positions.resize(MAX_LIGHTS)
    lamp_colors.resize(MAX_LIGHTS)
    lamp_shapes.resize(MAX_LIGHTS)
    chart.resize(MAX_LIGHTS)


func configure(path: String, resolution := Vector2i(960, 540)) -> Error:
    if ready_to_draw:
        return ERR_ALREADY_IN_USE
    var err := book.read(path)
    if err != OK:
        return err
    size = resolution
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    light = ShaderMaterial.new()
    light.shader = Light
    for i in 5:
        var buffer := SubViewport.new()
        buffer.size = size + Vector2i(2 * Plate.REACH.x,Plate.REACH.y) if i == Plate.Kind.SUN else size
        # Two opposed views share a sampler. The top holds the reflection,
        # the bottom, submerged paint in the ordinary viewing direction.
        if i == Plate.Kind.WATER:
            buffer.size = Vector2i(size.x, size.y * 2)
        buffer.disable_3d = true
        buffer.transparent_bg = true
        buffer.gui_disable_input = true
        buffer.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
        buffer.render_target_update_mode = SubViewport.UPDATE_ALWAYS
        add_child(buffer)
        buffers.append(buffer)
        var layer := Plate.new()
        layer.initialize(book, i as Plate.Kind, size)
        passes.append(layer)
        buffer.add_child(layer)
        if i != Plate.Kind.SUN:
            var param: String = ["ink_tex", "data_tex", "cast_tex", "mirror_tex"][i]
            light.set_shader_parameter(param, buffer.get_texture())
    var cache := SubViewport.new()
    cache.size = Vector2i(size.x / 4 + 2, size.y / 4 + 2)
    cache.disable_3d = true
    cache.transparent_bg = true
    cache.gui_disable_input = true
    cache.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    add_child(cache)
    var card := ColorRect.new()
    card.size = Vector2(cache.size)
    card.mouse_filter = Control.MOUSE_FILTER_IGNORE
    incident = ShaderMaterial.new()
    incident.shader = Bounce
    incident.set_shader_parameter("sundial",buffers[Plate.Kind.SUN].get_texture())
    incident.set_shader_parameter("relief",buffers[Plate.Kind.DATA].get_texture())
    incident.set_shader_parameter("pigment",buffers[Plate.Kind.PAINT].get_texture())
    incident.set_shader_parameter("soil",book.plates.base)
    incident.set_shader_parameter("padding",float(Plate.REACH.x))
    card.material = incident
    cache.add_child(card)
    shutter.setup(self,book,Vector2i(size.x,Fan.extent(size).y))
    var gather := SubViewport.new()
    gather.size = Fan.extent(size)+Vector2i(0,Flight.DEPTH)
    gather.disable_3d = true
    gather.transparent_bg = true
    gather.gui_disable_input = true
    gather.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    gather.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    add_child(gather)
    var panel := ColorRect.new()
    panel.size = Vector2(size)
    panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
    transfer = ShaderMaterial.new()
    transfer.shader = Receiver
    transfer.set_shader_parameter("bounce",cache.get_texture())
    transfer.set_shader_parameter("sundial",buffers[Plate.Kind.SUN].get_texture())
    transfer.set_shader_parameter("relief",buffers[Plate.Kind.DATA].get_texture())
    transfer.set_shader_parameter("contact",buffers[Plate.Kind.SHADE].get_texture())
    transfer.set_shader_parameter("padding",float(Plate.REACH.x))
    panel.material = transfer
    gather.add_child(panel)
    fans.initialize(book,size.x)
    gather.add_child(fans)
    gather.add_child(shutter.vertical)
    err = flock.setup(self)
    if err != OK: return err
    gather.add_child(flock)
    light.set_shader_parameter("flight_strip",float(Flight.DEPTH if flock.enabled else 0))
    light.set_shader_parameter("cast_tex",gather.get_texture())
    light.set_shader_parameter("fan_size",Fan.SLOT)
    light.set_shader_parameter("columns",float(Fan.COLUMNS))
    for key in book.plates:
        light.set_shader_parameter(key + "_tex", book.plates[key])
    light.set_shader_parameter("extent", Vector2(book.size))
    if book.etched:
        light.set_shader_parameter("base_tex",book.etched)
        footprints.resize(12)
        footprint_cells.resize(12)
    if book.shoal:
        light.set_shader_parameter("surface_tex", book.shoal)
        light.set_shader_parameter("shore", book.shoal_area)
        light.set_shader_parameter("lens_grid", book.lens_grid)
        light.set_shader_parameter("lens_period", book.lens_period)
        light.set_shader_parameter("littoral",book.scene.special.get("littoral",false))
    light.set_shader_parameter("screen_size", Vector2(size))
    output = ColorRect.new()
    output.size = Vector2(size)
    output.mouse_filter = Control.MOUSE_FILTER_IGNORE
    output.material = light
    var picture := make_pass(size,output)
    var vapor := ColorRect.new()
    var beams := make_pass(Vector2i(size.x / 2 + 2,size.y / 2 + 2),vapor)
    mist = ShaderMaterial.new()
    mist.shader = Silt
    vapor.material = mist
    mist.set_shader_parameter("sundial",buffers[Plate.Kind.SUN].get_texture())
    mist.set_shader_parameter("padding",float(Plate.REACH.x))
    mist.set_shader_parameter("surface",book.plates.surface)
    mist.set_shader_parameter("relief",buffers[Plate.Kind.DATA].get_texture())
    if book.scene.cast.any(func(item:Dictionary) -> bool: return bool(item.get("canopy",false))):
        crown=Canopy.new()
        crown.build(self,book,buffers[Plate.Kind.SUN].size,Plate.REACH.x,[incident,transfer,mist])
        move_child(crown.chart,cache.get_index())
    output = ColorRect.new()
    output.size = Vector2(size)
    output.mouse_filter = Control.MOUSE_FILTER_IGNORE
    finish = ShaderMaterial.new()
    finish.shader = Tempera
    finish.set_shader_parameter("scene",picture.get_texture())
    for spec in book.scene.cast:
        if spec.get("liquid", false):
            if not book.plates.has("varnish"):
                return ERR_INVALID_DATA
            pouring = Liquid.new()
            pouring.setup(self,book,size,finish)
            break
    finish.set_shader_parameter("silt",beams.get_texture())
    finish.set_shader_parameter("relief",buffers[Plate.Kind.DATA].get_texture())
    output.material = finish
    add_child(output)
    var assembled := embers.setup(self,buffers[Plate.Kind.DATA].get_texture(),false)
    if assembled != OK:
        return assembled
    add_child(embers)
    plumes.setup(self)
    add_child(plumes)
    drops.setup(self)
    add_child(drops)
    for spec in book.scene.get("lanes", []):
        var track := Carrier.new()
        err = track.configure(spec)
        if err != OK:
            return err
        carriers.append(track)
    for spec in book.scene.get("special",{}).get("hulls",[]):
        var hull := Buoy.new()
        err=hull.configure(spec)
        if err!=OK:
            return err
        hulls.append(hull)
    for inst in book.scene.cast:
        var actor := Pose.new(inst, book, actors.size())
        if actor.paddling or not actor.underparts.is_empty():
            if not actor.afloat or actor.submerged or actor.mode != "route" or actor.speed <= 0.:
                return ERR_INVALID_DATA
            if actor.paddling and actor.impacts:
                return ERR_INVALID_DATA
            for key in actor.underparts:
                var lower: Book.Strip = book.clips.get(actor.underparts[key])
                var upper: Book.Strip = book.clips.get(key)
                if not upper or not lower or upper.duration != lower.duration:
                    return ERR_INVALID_DATA
        if actor.liquid and (not actor.strip.toned or actor.submerged):
            return ERR_INVALID_DATA
        if actor.lane >= 0:
            if actor.lane >= carriers.size():
                return ERR_INVALID_DATA
            actor.transport = carriers[actor.lane]
        if actor.hull>=hulls.size():
            return ERR_INVALID_DATA
        actors.append(actor)
        if inst.has("shed"):
            for row in inst.shed.throws:
                shedding.append(Shed.new(actor,row,book.scene.cast.size()+shedding.size()))
    for actor: Pose in actors:
        if actor.runlet==null:
            continue
        if not actor.liquid or actor.strip.frames.size()!=16:
            return ERR_INVALID_DATA
        veins.append(actor)
        if actor.record.runlet.has("sling"):
            for other: Pose in actors:
                if other.chosen==actor.record.runlet.sling:
                    actor.runlet.sling = other
                    break
            if actor.runlet.sling==null:
                return ERR_INVALID_DATA
    weather.set_season(1, true)
    water.initialize(book.surface, size, false, .411)
    for effect in book.scene.effects:
        if effect.k == "falls":
            falls.append(Vector2(effect.x, effect.y))
    for area in book.scene.cover:
        spans.append(Rect2(area[0],area[1],area[2],area[3]))
    for data in book.scene.lights:
        var info: Dictionary = data.duplicate()
        info.pixel = Vector2(data.x, data.y)
        if int(info.get("hull",-1))>=hulls.size():
            return ERR_INVALID_DATA
        info.tint = Color(data.c)
        info.base = Vector2.from_angle(deg_to_rad(float(data.get("angle", 90.0))))
        info.form = ["point", "flame", "window", "pool", "spot", "area", "pulse", "cold"].find(data.kind)
        practicals.append(info)
    ready_to_draw = true
    return OK


func make_pass(resolution: Vector2i, plane: ColorRect) -> SubViewport:
    var port := SubViewport.new()
    port.size = resolution
    port.disable_3d = true
    port.gui_disable_input = true
    port.transparent_bg = true
    port.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    port.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    add_child(port)
    plane.size = Vector2(port.size)
    plane.mouse_filter = Control.MOUSE_FILTER_IGNORE
    port.add_child(plane)
    return port


func bookmark(index: int) -> void:
    var row: Array = book.scene.books[posmod(index, book.scene.books.size())]
    camera = Vector2(row[1], row[2])


func wind_at(point: Vector2, time: float) -> float:
    return air.x * Pose.gust_at(point, time)


func upload_lights(casters: Array) -> void:
    var count := 0
    var shell_count:=0
    var shell:=PackedVector4Array()
    var shape:=PackedVector4Array()
    shell.resize(8)
    shape.resize(8)
    fans.begin(casters,camera)
    var elevation := sin((hour - 6.0) * TAU / 24.0)
    var factor := 1.0 - smoothstep(-0.02, 0.32, elevation)
    factor = maxf(factor, air.y * 0.53)
    if lantern.x > -100.0:
        lamp_positions[0] = Vector4(lantern.x, lantern.y, 126.0, flame_pulse * 1.38)
        lamp_colors[0] = Vector4(1.0, 0.69, 0.32, 0)
        lamp_shapes[0] = Vector4(0.0, 1.0, 0.0, 32767.0)
        var hand := lantern+Vector2(0.,30.)
        chart[0]=Vector4(hand.y,30.,fans.assign(hand,30.,150.),1.)
        count = 1
    for actor: Pose in visible_poses:
        if study not in [0,8]:
            continue
        if actor.record.has("wick"):
            var stroke:=actor.cel.wick
            if count >= MAX_LIGHTS or stroke.power<=.0:
                continue
            var coals: Array=actor.record.wick
            var watt:=stroke.power*float(coals[1])*lerpf(float(coals[2]),1.,factor)
            if watt<.0005:
                continue
            var centre:=actor.point-camera
            var flame:=stroke.at(centre,actor.lift,actor.mirror,actor.roll,actor.stretch)
            var pool:=float(coals[0])
            var focus:=Vector2(flame.x,roundf(centre.y)+float(coals[3]))
            var height:=focus.y-flame.y
            var width:=clampf(stroke.spread*actor.stretch*.63,.36,3.8)
            chart[count]=Vector4(focus.y,height,fans.assign(focus,height,pool*1.52),width)
            lamp_positions[count]=Vector4(flame.x,flame.y,pool,watt)
            lamp_colors[count]=Vector4(stroke.color.x,stroke.color.y,stroke.color.z,1.)
            lamp_shapes[count]=Vector4(.0,1.,.0,32767.)
            count+=1
            continue
        if not actor.carrying:
            continue
        var u := actor.point - camera + actor.lamp_offset
        if actor.record.has("reflector"):
            if shell_count<8:
                var spec: Array=actor.record.reflector
                shell[shell_count]=Vector4(u.x+.5,u.y+.5,-actor.lamp_offset.y,float(spec[0]))
                shape[shell_count]=Vector4(float(spec[1]),seconds*float(spec[2]),0.,0.)
                shell_count+=1
            continue
        if count >= MAX_LIGHTS:
            continue
        var filament:=actor.record.has("filament")
        if filament:
            u=actor.point-camera+actor.light_offset+Vector2(.5,.5)
        var socket := Vector2(u.x,actor.point.y-camera.y+6.)
        var wick := socket.y-u.y
        var reach := float(actor.record.get("radius_light",71.0))
        var hanging := actor.mode == "wind"
        var kindle := factor if hanging else smoothstep(6.0,6.14,absf(hour-12.0))
        if kindle<.0005:
            continue
        chart[count]=Vector4(socket.y,wick,fans.assign(socket,wick,reach*1.52),3.35)
        var pulse := 1.18 + .09*sin(seconds*11.37)+.04*cos(seconds*31.61)
        if filament:
            # Glass shields the flame. Fast combustion shows at the wick,
            # while the diffuse light wanders more slowly across the floor.
            pulse=1.173+.039*sin(seconds*6.37)+.016*cos(seconds*11.87)
        lamp_positions[count] = Vector4(u.x,u.y,reach,kindle*pulse)
        lamp_colors[count] = Vector4(1.0,0.63,0.19,1)
        lamp_shapes[count] = Vector4(0.0,1.0,0.0,32767.0)
        count += 1
    for data in practicals:
        if count == MAX_LIGHTS:
            break
        var strength := float(data.power) * (1.0 if data.get("always", false) else factor)
        if strength < 0.003:
            continue
        var r := float(data.r)
        var at: Vector2 = data.pixel - camera
        if data.has("hull"):
            at = hulls[int(data.hull)].move(data.pixel) - camera
        if data.has("lane"):
            var track := carriers[int(data.lane)]
            at += track.offset
            if not track.contains(at.x + camera.x) or at.x + camera.x < data.get("reveal", -INF):
                continue
        var spill := r * 1.6 + (float(data.width) if data.form == 5 else 0.0)
        if at.x < -spill or at.x > size.x + spill or at.y < -maxf(spill,340) or at.y > size.y + spill:
            continue
        var color: Color = data.tint
        var kind: int = data.form
        if kind == 1:
            var u := seconds + float(data.pixel.x) * 0.009
            strength *= 0.96 + 0.044 * sin(7.4 * u) + 0.029 * sin(14.9 * u)
        if kind == 6:
            if data.has("marks"):
                # The event, exposure and decay share one source clock. Supports seeking.
                var period: float = data.period
                var age := period
                for mark in data.marks:
                    age = minf(age, fposmod(seconds * 1000.0 + 0.0001 - mark, period))
                strength *= exp(-age / maxf(1.0, data.get("decay", 120.0)))
                if strength < 0.002:
                    continue
            else:
                strength *= 0.75 + 0.24 * sin(2.4 * seconds + data.x)
        chart[count]=Vector4(0.,0.,-1.,0.)
        if kind in [0,1,3,4,5,6,7] and strength>.044:
            var h := roundf(float(data.get("lift",minf(43.,r*.55))))
            var foot := at+Vector2(0.,0. if kind==3 else h)
            var room := r*(1.60 if kind==1 else 1.12)
            # A reflection can enter before its source. Only reserve a
            # projection if the actual spill can reach the viewport.
            var slot := fans.assign(foot,h,room) if at.y>=-spill else -1
            var softness := 3.3 if kind==5 or kind==3 else 2.25
            chart[count]=Vector4(foot.y,h,slot,softness)
        lamp_positions[count] = Vector4(at.x, at.y, r, strength)
        lamp_colors[count] = Vector4(color.r, color.g, color.b, kind)
        lamp_shapes[count] = Vector4(data.base.x, data.base.y, data.get("width", 0.64), float(data.get("depth_limit", 32767.0)) - camera.y)
        count += 1
    if pouring and pouring.exposed:
        finish.set_shader_parameter("wick_count",count)
        finish.set_shader_parameter("wicks",lamp_positions)
        finish.set_shader_parameter("wick_tints",lamp_colors)
    light.set_shader_parameter("reflector_count",shell_count)
    if shell_count:
        light.set_shader_parameter("orbs",shell)
        light.set_shader_parameter("inlay",shape)
    shutter.prepare(fans.lamps,fans.cards,camera,light)
    fans.covered=shutter.chosen
    light.set_shader_parameter("charts", chart)
    light.set_shader_parameter("lamp_count", count)
    light.set_shader_parameter("lamps", lamp_positions)
    light.set_shader_parameter("tints", lamp_colors)
    light.set_shader_parameter("directions", lamp_shapes)
    for layer: Plate in passes:
        if layer.keys:
            layer.keys.set_shader_parameter("lamp_count",count if study==0 else 0)
            if count > 0 and study==0:
                layer.keys.set_shader_parameter("lamps",lamp_positions)
                layer.keys.set_shader_parameter("tints",lamp_colors)
                layer.keys.set_shader_parameter("axes",lamp_shapes)


func splash(position: Vector2, amount := 1.5) -> void:
    if is_water(position):
        water.impulse(position, amount)
        ripples.append(Vector4(position.x, position.y, seconds, amount))
        if ripples.size() > 32:
            ripples.pop_front()


func sheltered(point: Vector2) -> bool:
    for area in spans:
        if area.has_point(point):
            return true
    return false


func is_water(at: Vector2) -> bool:
    if at.x < 0 or at.y < 0 or at.x >= book.size.x or at.y >= book.size.y:
        return false
    return book.surface.get_pixelv(Vector2i(at)).r > 0.06 and not sheltered(at)


func wakes() -> void:
    var count := 0
    var view := Rect2(camera, Vector2(size)).grow(96.0)
    if study != 1:
        for actor: Pose in visible_poses:
            if not actor.afloat or not view.has_point(actor.point):
                continue
            if count >= MAX_SKIMMERS:
                break
            var radius: float = actor.record.get("wake", 11.0)
            var pace := fposmod(seconds + actor.phase + actor.root.y * 0.019, 0.39)
            var here := actor.point + Vector2(0,-0.5)
            var id := count * 4
            var step := actor.water_position(seconds + 0.09) - actor.water_position(seconds - 0.09)
            var gain := clampf(step.length() / 4.5, 0.32, 1.12)
            skimmers[id] = Vector4(here.x, here.y, radius, gain)
            # Each mark has an independent birth point on the curved path.
            for j in range(3):
                var age := pace + 0.39 * float(j)
                var origin := actor.water_position(seconds - age)
                skimmers[id + j + 1] = Vector4(origin.x, origin.y, radius + age * 19.0, age / 1.17)
            count += 1
    light.set_shader_parameter("skimmer_count", count)
    if count > 0:
        light.set_shader_parameter("skimmers", skimmers)


func step_water() -> void:
    water.follow(camera)
    var target := floori(seconds / Water.STEP)
    if water.at_tick > target or target - water.at_tick > 32 or water.at_tick < 0:
        water.reset()
        water.at_tick = maxi(0, target - 24)
    while water.at_tick < target:
        water.at_tick += 1
        var n := water.at_tick
        for source in falls:
            water.impulse(source + Vector2(18 * sin(float(n) * 0.54), 0.0), 0.38 + sin(n * 0.82) * 0.56)
        for payload in in_view:
            payload.contact(n*Water.STEP,water)
        for vessel: Buoy in hulls:
            vessel.displace(n*Water.STEP,n,water)
        for obj: Pose in visible_poses:
            if obj.runlet:
                obj.runlet.contact(n*Water.STEP,water)
            if obj.impacts:
                var motion := Water.STEP * obj.speed
                obj.impacts.contact((n-1)*motion+obj.phase,n*motion+obj.phase,obj.point,water)
            if obj.paddling and study != 1:
                var interval := Water.STEP * obj.speed
                obj.paddling.contact((n-1)*interval+obj.phase,n*interval+obj.phase,obj.point,water,obj)
            if obj.afloat and study != 1 and (n + obj.number) % 5 == 0:
                var t := n * Water.STEP
                var at := obj.water_position(t)
                var dir := (obj.water_position(t + 0.04) - obj.water_position(t - 0.04)).normalized()
                var broad := dir.orthogonal() * float(obj.record.get("wake", 10.0)) * Vector2(0.76, 0.38)
                water.impulse(at + broad, 0.32)
                water.impulse(at - broad, 0.32)
                water.impulse(at - dir * 3.0, -0.30)
            if obj.mode == "drift" and (obj.number + n) % 18 == 0:
                water.impulse(obj.point + Vector2(1.0, 2.0), 0.22)
        if wet.x > 0.04 and not water.live.is_empty():
            for i in ceili(7.0 * wet.x):
                var pick: int = posmod(hash(Vector2i(n,i)), water.live.size())
                var ix := water.live[pick]
                var position := (Vector2(ix % water.width, floori(float(ix) / water.width)) + Vector2(water.offset)) * Water.CELL
                water.impulse(position, -0.37 * wet.x)
        water.step()
    while not ripples.is_empty() and seconds - ripples[0].z > 2.4:
        ripples.pop_front()
    water.send(light)


func emboss() -> void:
    var count := 0
    var scope := Rect2(camera,Vector2(size))
    for row in book.scene.special.prints:
        if not scope.intersects(Rect2(row[0],row[1],row[2],row[3])):
            continue
        var period := float(row[7])
        var start := float(row[8]) if row.size()==10 else 0.
        var span := float(row[9]) if row.size()==10 else period
        var position := fposmod(seconds - start + 0.0000001,period)
        if position >= span:
            continue
        var tick := mini(int(row[6])-1, floori(position * row[6] / span))
        footprints[count] = Vector4(row[0],row[1],row[2],row[3])
        footprint_cells[count] = Vector2((tick % int(row[5]))*row[2],book.size.y+row[4]+floor(tick/float(row[5]))*row[3])
        count += 1
    light.set_shader_parameter("print_count",count)
    if count > 0:
        light.set_shader_parameter("print_boxes",footprints)
        light.set_shader_parameter("print_at",footprint_cells)


func paint() -> void:
    if not ready_to_draw:
        return
    camera = camera.round().clamp(Vector2.ZERO, Vector2(book.size - size))
    var jump := weather.clock<0. or seconds<weather.clock or seconds-weather.clock>1.
    weather.transport(seconds)
    air = weather.sample(seconds)
    embers.cast()
    wet = weather.wet
    season = weather.season
    var view := Rect2(camera, Vector2(size)).grow(340.0)
    var stilled := study == 1
    visible_poses.clear()
    # Vertical cutouts through a painted solid contribute to the two
    # directions of local shadow and to the light-space sun pass only.
    var sections: Array[Pose]=[]
    var wardrobe := 0
    if wet.x > 0.20 or wet.y > 0.28:
        wardrobe = 1
    elif hour >= 18.0 or hour < 6.0:
        wardrobe = 2
    for track: Carrier in carriers:
        track.advance(seconds, stilled)
    for actor: Pose in actors:
        var center := actor.root
        if actor.transport != null:
            center += actor.transport.offset
        if not view.grow(actor.radius).has_point(center):
            continue
        if actor.runlet:
            continue
        if actor.mode == "flutter":
            if season.w > 0.6 or wet.y > 0.16 or wet.x > 0.42 or hour < 6.0 or hour > 19.8:
                continue
        if actor.mode == "visit":
            var shift := fposmod(actor.number*.618034,1.0)
            var day := hour >= 5.35+shift*2.0 and hour <= 17.45+shift*1.65
            var shelter := maxf(season.w,maxf(wet.y*2.,wet.x))
            if day == bool(actor.record.night) or shelter > .18+.31*shift:
                continue
        if actor.record.has("months"):
            var seasonal := weather.month
            if season[seasonal] > 0.18 + 0.58 * fposmod(actor.number * 0.618, 1.0):
                actor.choose(book, actor.record.months[seasonal])
        var wind_time := seconds + (actor.phase if actor.mode == "wind" else 0.0)
        # A wind score resolves the two travelling harmonics itself.
        var phased := actor.record.has("resonance") or actor.record.has("windrose")
        var local_air := air.x if phased else wind_at(actor.root,wind_time)
        if actor.mode == "pennon":
            local_air = .72*air.x+.35*local_air
        actor.sample(seconds, local_air, stilled, wardrobe, weather.work, hour, wet.w)
        if actor.mode == "breaker":
            actor.strike(seconds,clampf((absf(air.x)-.27)*.73+.61*wet.x,0.,1.),stilled)
        if not stilled and actor.mode == "visit":
            actor.visit(seconds,wind_at)
        if not actor.hidden:
            if actor.record.get("shadow_only",false):
                sections.append(actor)
            else:
                visible_poses.append(actor)
    # Resolve each suspension pose first, including its response to gusts.
    # Record the supply outside the view too so pans do not empty a channel.
    var melt := maxf(.0,wet.w-maxf(season.w*.88,Climate.RAIN[weather.forecast].w))
    for actor: Pose in veins:
        actor.runlet.feed(seconds,maxf(wet.x,melt*.43),jump)
        if stilled or not view.has_point(actor.root):
            continue
        actor.sample(seconds,0.,true)
        if actor.runlet.expose(seconds):
            visible_poses.append(actor)
    in_view.clear()
    if not stilled:
        for payload in shedding:
            if not view.has_point(payload.branch.root):
                continue
            if payload.sample(seconds,wind_at,air.x,jump):
                visible_poses.append(payload.particle)
            in_view.append(payload)
    step_water()
    for vessel: Buoy in hulls:
        var gust := .52*wind_at(vessel.origin,seconds-.05)+.31*wind_at(vessel.origin,seconds-.29)+.17*wind_at(vessel.origin,seconds-.6)
        var sea_state := clampf((absf(air.x)-.27)*.73+.61*wet.x,0.,1.)
        vessel.advance(seconds,water,gust,sea_state,stilled)
    for actor: Pose in visible_poses:
        if actor.hull < 0:
            continue
        var vessel: Buoy = hulls[actor.hull]
        if actor.mode == "wind":
            actor.sample(seconds,vessel.drive,stilled,wardrobe,weather.work,hour)
        vessel.carry(actor)
    if not stilled:
        for actor: Pose in visible_poses:
            if actor.mode == "drift":
                var rise := water.height_at(actor.point)
                var tilt := water.height_at(actor.point + Vector2(6,0)) - water.height_at(actor.point - Vector2(6,0))
                actor.point += Vector2(-1.5 * tilt, -2.35 * rise).limit_length(4.0).round()
                actor.depth = actor.record.get("z",actor.point.y)
    visible_poses.sort_custom(Pose.nearer)
    var sun := (hour - 6.0) * TAU / 24.0
    var sun_height := sin(sun)
    var azimuth := cos(sun) * lerpf(-1.0, 1.0, smoothstep(-0.25, 0.03, sun_height))
    var slope := Vector2(azimuth * 0.85, 0.18 + 0.27 * absf(azimuth))
    var daylight := smoothstep(.034, .48, sun_height)
    var blue := 1.0-smoothstep(-.32, .058, sun_height)
    var blend := Vector3(blue,(1.-blue)*(1.-daylight),(1.-blue)*daylight)
    var from_sun := visible_poses.duplicate()
    from_sun.append_array(sections)
    from_sun.sort_custom(func(a: Pose,b: Pose) -> bool: return a.point.y > b.point.y)
    var inset := camera.posmod(4.)
    if crown:
        crown.set_sun(from_sun,camera,slope)
    incident.set_shader_parameter("ray",slope)
    incident.set_shader_parameter("camera",camera)
    incident.set_shader_parameter("inset",inset)
    transfer.set_shader_parameter("ray",slope)
    transfer.set_shader_parameter("inset",inset)
    mist.set_shader_parameter("camera",camera)
    mist.set_shader_parameter("inset",camera.posmod(2.))
    mist.set_shader_parameter("time",seconds)
    mist.set_shader_parameter("ray",slope)
    mist.set_shader_parameter("transport",weather.drift)
    mist.set_shader_parameter("sky",air)
    finish.set_shader_parameter("camera",camera)
    finish.set_shader_parameter("inset",camera.posmod(2.))
    finish.set_shader_parameter("height",sun_height)
    finish.set_shader_parameter("air",air)
    finish.set_shader_parameter("wet",wet)
    finish.set_shader_parameter("extras",weather.other)
    finish.set_shader_parameter("ray",slope)
    finish.set_shader_parameter("study",study)
    if pouring:
        pouring.at_pass(visible_poses,camera,Vector3(0,0,1) if stilled else blend)
    for layer: Plate in passes:
        if layer.keys:
            layer.keys.set_shader_parameter("exposure",Vector3(0,0,1) if stilled else blend)
        layer.camera = camera
        layer.ray = slope
        layer.poses = from_sun if layer.kind == Plate.Kind.SUN else visible_poses
        layer.queue_redraw()
    wakes()
    flock.queue_redraw()
    plumes.queue_redraw()
    drops.queue_redraw()
    upload_lights(from_sun)
    if book.etched: emboss()
    light.set_shader_parameter("camera", camera)
    light.set_shader_parameter("hour", hour)
    light.set_shader_parameter("time", seconds)
    light.set_shader_parameter("transport",weather.drift)
    light.set_shader_parameter("study", study)
    light.set_shader_parameter("air", air)
    light.set_shader_parameter("wet", wet)
    light.set_shader_parameter("season", season)
    light.set_shader_parameter("extras", weather.other)
