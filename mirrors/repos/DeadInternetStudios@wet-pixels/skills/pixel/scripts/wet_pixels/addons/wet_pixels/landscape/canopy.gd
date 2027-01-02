## An additive optical-depth field alongside the opaque sun map. One drawing
## drives all height bands. The sampling grid matches the sundial exactly.
extends Node2D
const Pose=preload("blocking.gd")
const Book=preload("book.gd")
const Shade=preload("canopy.gdshader")

var size:=Vector2i.ZERO
var padding:=0.
var chart:SubViewport
var pages:Book
var screens:Array
var shoots:Array[Pose]=[]
var sun:=Vector2.DOWN
var eye:=Vector2.ZERO

func build(owner_node:Node,book:Book,area:Vector2i,margin:int,targets:Array)->void:
    size=area
    pages=book
    screens=targets
    padding=float(margin)
    chart=SubViewport.new()
    chart.size=Vector2i(size.x,3*size.y)
    chart.disable_3d=true
    chart.transparent_bg=true
    chart.gui_disable_input=true
    chart.render_target_update_mode=SubViewport.UPDATE_DISABLED
    chart.canvas_item_default_texture_filter=Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    owner_node.add_child(chart)
    chart.add_child(self)
    var style:=ShaderMaterial.new()
    style.shader=Shade
    material=style
    for target:ShaderMaterial in screens:
        target.set_shader_parameter("boughs",chart.get_texture())

func set_sun(poses:Array,camera:Vector2,ray:Vector2)->void:
    shoots.clear()
    for actor:Pose in poses:
        if actor.record.get("canopy",false) and actor.casts>0.:
            shoots.append(actor)
    for target:ShaderMaterial in screens:
        target.set_shader_parameter("leafy",not shoots.is_empty())
    chart.render_target_update_mode=SubViewport.UPDATE_DISABLED if shoots.is_empty() else SubViewport.UPDATE_ALWAYS
    if not shoots.is_empty():
        sun=ray
        eye=camera
        queue_redraw()

func _draw()->void:
    for actor:Pose in shoots:
        var c:=actor.cel
        var root:=actor.point-eye+Vector2(padding,0.)+sun*actor.lift
        var axis:=Vector2.LEFT if actor.mirror else Vector2.RIGHT
        for panel in 3:
            var at:=root+Vector2(0.,panel*size.y)
            var rect:=Rect2(-c.pivot,c.source.size)
            var code:=Color(actor.casts,panel*.5,actor.lift/255.,1.)
            draw_set_transform_matrix(Transform2D(axis,-sun,at))
            draw_texture_rect_region(pages.pigments[c.page],rect,c.source,code)
    draw_set_transform_matrix(Transform2D.IDENTITY)
