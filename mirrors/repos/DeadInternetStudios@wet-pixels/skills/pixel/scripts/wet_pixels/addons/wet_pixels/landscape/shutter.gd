## Area-light shadows for small silhouettes near a source. Integrate the
## live cel once. Several lamps can then read the same coverage table with
## different heights, widths, cut directions and projected distances.
extends Node2D
const Pose = preload("blocking.gd")
const Book = preload("book.gd")
const Glimpse = preload("glimpse.gdshader")
const Horizontal = preload("prefix_x.gdshader")
const Vertical = preload("prefix_y.gdshader")
const PITCH := 96
const CAP := 24
const LAYERS := 4
const LIGHTS := 48
const LINKS := 80
var link_count:=0

var volume: Book
var rows: SubViewport
var stencil: SubViewport
var scan: Columns
var pads: Array[Vector2] = []
var vertical: Columns
var origin: Vector2
var tiles: Array[Pose] = []
var keys := {}
var panes := PackedVector4Array()
var cuts := PackedVector4Array()
var count := PackedInt32Array()
var chosen: Array[Dictionary] = []

class Columns extends Node2D:
    var source: Texture2D
    var bounds: Array[Rect2] = []
    var offset: Vector2
    func _draw() -> void:
        for area in bounds:
            draw_texture_rect_region(source,Rect2(offset+area.position,area.size),area)

func setup(stage: Node, book: Book, viewport: Vector2i) -> void:
    volume=book
    origin=Vector2(viewport)
    panes.resize(LINKS)
    cuts.resize(LINKS)
    count.resize(LIGHTS)
    for i in LIGHTS:
        chosen.append({})
    stencil=SubViewport.new()
    stencil.size=Vector2i(PITCH*CAP,PITCH)
    stencil.disable_3d=true
    stencil.transparent_bg=true
    stencil.gui_disable_input=true
    stencil.canvas_item_default_texture_filter=Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    stencil.render_target_update_mode=SubViewport.UPDATE_DISABLED
    stage.add_child(stencil)
    stencil.add_child(self)
    var ink:=ShaderMaterial.new()
    ink.shader=Glimpse
    material=ink
    rows=SubViewport.new()
    rows.size=Vector2i(PITCH*CAP,PITCH)
    rows.disable_3d=true
    rows.transparent_bg=true
    rows.gui_disable_input=true
    rows.canvas_item_default_texture_filter=Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    rows.render_target_update_mode=SubViewport.UPDATE_DISABLED
    stage.add_child(rows)
    scan=Columns.new()
    scan.source=stencil.get_texture()
    var stripe:=ShaderMaterial.new()
    stripe.shader=Horizontal
    stripe.set_shader_parameter("span",float(PITCH))
    scan.material=stripe
    rows.add_child(scan)
    vertical=Columns.new()
    vertical.offset=origin
    vertical.source=rows.get_texture()
    var sum:=ShaderMaterial.new()
    sum.shader=Vertical
    vertical.material=sum

# A compact symmetric shutter, centred on the sampled time. Integrate
# each hold analytically, including variable exposure and cycle wrap.
# No history texture and no lag when scrubbing backwards.
const HALF_MS:=61.
static func fraction(dt:float) -> int:
    var phase:=clampf(dt/HALF_MS,-1.,1.)
    return roundi(255.*(.5+.5*phase+sin(PI*phase)/TAU))

static func exposure(actor:Pose) -> Array[Vector2i]:
    var samples:Array[Vector2i]=[]
    var ends:=actor.stop_ms
    var i:=actor.cue_index
    var start:=0 if i==0 else ends[i-1]
    var dt:=float(start)-actor.shutter_ms
    var n:=ends.size()
    while dt> -HALF_MS:
        i=posmod(i-1,n)
        dt-=ends[i]-(0 if i==0 else ends[i-1])
    var previous:=0
    while previous<255:
        dt+=ends[i]-(0 if i==0 else ends[i-1])
        var stop:=fraction(dt)
        if stop>previous:
            var cue:Array=actor.score[i]
            var k:=int(cue[1])
            var shift:=Vector2(cue[2],cue[3])+actor.root-actor.point
            if cue[5]!=actor.mirror or shift.length_squared()>16. or absf(cue[4]-actor.lift)>2.:
                k=actor.score[actor.cue_index][1]
            samples.append(Vector2i(k,stop-previous))
            previous=stop
        i=(i+1)%n
    return samples

func _draw() -> void:
    for i in tiles.size():
        var actor:=tiles[i]
        var tile:=scan.bounds[i]
        if actor.shutter_ms<0.:
            var c:=actor.cel
            draw_texture_rect_region(volume.pigments[c.page],tile,c.source)
            continue
        var anchor:=tile.position+pads[i]+actor.cel.pivot
        for shot in exposure(actor):
            var c:=actor.strip.frames[shot.x]
            var dst:=Rect2(anchor-c.pivot,c.source.size)
            var rect:=dst.intersection(tile)
            if not rect.has_area():
                continue
            var use:=Rect2(c.source.position+rect.position-dst.position,rect.size)
            draw_texture_rect_region(volume.pigments[c.page],rect,use,Color(shot.y/255.,0.,0.,1.))

func reserve(pose: Pose) -> int:
    if keys.has(pose.number):
        return keys[pose.number]
    var tile:=tiles.size()
    if tile>=CAP:
        return -1
    keys[pose.number]=tile
    tiles.append(pose)
    var margin:=Vector2.ZERO
    if pose.shutter_ms>=0.:
        margin=((Vector2.ONE*(PITCH-1)-pose.cel.source.size)*.5).floor().min(Vector2(5.,5.))
    var size:=pose.cel.source.size+2.*margin
    pads.append(margin)
    scan.bounds.append(Rect2(Vector2(PITCH*tile+1,1),size))
    vertical.bounds.append(Rect2(Vector2(PITCH*tile,0),size+Vector2.ONE))
    return tile

func set_cards(index:int, lamp:Vector4, cards:Array, eye:Vector2) -> void:
    var taken:=chosen[index]
    var rank: Array[float]=[]
    var faces: Array[Pose]=[]
    for actor:Pose in cards:
        var dy:=actor.point.y-eye.y-lamp.y
        if dy< -42.:
            continue
        if dy>42.:
            break
        if absf(dy)<.5 or actor.casts<.04 or actor.carrying or actor.submerged:
            continue
        if actor.stretch!=1. or actor.roll!=.0:
            continue
        var c:=actor.cel
        if c.source.size.x>=PITCH or c.source.size.y>=PITCH:
            continue
        var local:=Vector2(actor.point.x-eye.x-lamp.x,lamp.z-actor.lift)
        var lo:=local+Vector2(c.pivot.x-c.source.size.x if actor.mirror else -c.pivot.x,-c.pivot.y)
        var hi:=lo+c.source.size
        var distance:=Vector2.ZERO.clamp(lo,hi).length()
        if distance>minf(43.,lamp.w):
            continue
        var cost:=absf(dy)*.73+distance
        var at:=rank.bsearch(cost,false)
        if at>=LAYERS:
            continue
        rank.insert(at,cost)
        faces.insert(at,actor)
    var begin:=link_count
    for actor in faces:
        if taken.size()>=LAYERS or link_count>=LINKS:
            break
        var i:=reserve(actor)
        if i<0:
            continue
        var j:=link_count
        link_count+=1
        var c:=actor.cel
        var wh:=c.source.size
        var left:=actor.point.x-eye.x+(-c.pivot.x if not actor.mirror else c.pivot.x-wh.x)
        var offset:=origin+Vector2(PITCH*i,0.)
        var size:=scan.bounds[i].size
        panes[j]=Vector4(offset.x,offset.y,-size.x if actor.mirror else size.x,size.y)
        cuts[j]=Vector4(lamp.x-left+pads[i].x,c.pivot.y+actor.lift-lamp.z+pads[i].y,
            actor.point.y-eye.y-lamp.y,clampf(actor.casts,0.,1.))
        taken[actor.number]=true
    # Low three bits store the length. The remaining bits index the first of
    # the nearby surfaces shared between lamps in a crowded scene.
    count[index]=(begin<<3)+taken.size()

func prepare(lamps:Array[Vector4], cards:Array, eye:Vector2, light:ShaderMaterial) -> void:
    tiles.clear()
    keys.clear()
    pads.clear()
    scan.bounds.clear()
    link_count=0
    count.fill(0)
    vertical.bounds.clear()
    for seen in chosen:
        seen.clear()
    for i in lamps.size():
        set_cards(i,lamps[i],cards,eye)
    rows.render_target_update_mode=SubViewport.UPDATE_DISABLED if tiles.is_empty() else SubViewport.UPDATE_ALWAYS
    stencil.render_target_update_mode=rows.render_target_update_mode
    if not tiles.is_empty():
        light.set_shader_parameter("aperture",panes)
        light.set_shader_parameter("planes",cuts)
    light.set_shader_parameter("plane_count",count)
    queue_redraw()
    scan.queue_redraw()
    vertical.queue_redraw()
