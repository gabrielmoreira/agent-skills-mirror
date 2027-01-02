## A late, paired layer for painted refracting sheets. Only the exposed
## surface needs a second set of rays. All opaque drawing stays in its
## usual passes and continues to receive lamps, mist and shadows.
extends Node2D

const Liquid = preload("liquid.gdshader")
const Book = preload("book.gd")
const Pose = preload("blocking.gd")
var book: Book
var poses: Array
var camera := Vector2.ZERO
var span := Vector2.ZERO
var film: SubViewport
var exposed: bool
var finish: ShaderMaterial
var first := 0

func setup(parent: Node2D, source: Book, display: Vector2i, resolve: ShaderMaterial) -> void:
    book = source
    finish = resolve
    span = Vector2(display)
    film = SubViewport.new()
    film.size = Vector2i(display.x*2,display.y)
    film.transparent_bg = true
    film.disable_3d = true
    film.gui_disable_input = true
    film.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
    film.render_target_update_mode = SubViewport.UPDATE_DISABLED
    parent.add_child(film)
    var ink := ShaderMaterial.new()
    ink.shader = Liquid
    material = ink
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    film.add_child(self)
    finish.set_shader_parameter("liquid",film.get_texture())
    finish.set_shader_parameter("dyes",book.plates.varnish)


func at_pass(sequence: Array, lens: Vector2, blend: Vector3) -> void:
    exposed = false
    poses = sequence
    camera = lens
    first = 0
    var bounds := Rect2(-Vector2.ONE,span+Vector2(2.,2.))
    for actor: Pose in poses:
        if actor.runlet:
            if actor.runlet.frame_bounds.intersects(Rect2(lens,span)):
                exposed = true
                break
        elif actor.liquid:
            var offset := actor.point - camera - Vector2(0.,actor.lift)
            var rect := Rect2(offset-actor.cel.pivot,actor.cel.source.size)
            if actor.mirror:
                rect.position.x = offset.x - rect.size.x + actor.cel.pivot.x
            if actor.hull>=0 or actor.roll!=.0 or bounds.intersects(rect):
                exposed = true
                break
        first += 1
    finish.set_shader_parameter("has_liquid",exposed)
    if not exposed:
        return
    finish.set_shader_parameter("dye_key",blend)
    film.render_target_update_mode = SubViewport.UPDATE_ONCE
    queue_redraw()


func _draw() -> void:
    if not exposed:
        return
    for i in range(first, poses.size()):
        var actor: Pose = poses[i]
        if actor.submerged:
            continue
        if actor.runlet:
            stroke(actor)
            continue
        var c := actor.cel
        var point := actor.point - camera - Vector2(0.,roundf(actor.lift))
        var draw := Rect2(-c.pivot,c.source.size)
        var v := Vector2.from_angle(actor.roll)
        var axis := v * (-actor.stretch if actor.mirror else actor.stretch)
        var down := Vector2(-v.y,v.x) * actor.stretch
        draw_set_transform_matrix(Transform2D(axis,down,point.round()))
        # Closer silhouettes erase the pigment address. A stale normal in
        # the other half cannot contribute through a foreground subject.
        var color := Color(0.5 if actor.liquid else 0.,1.,1.)
        draw_texture_rect_region(book.pigments[c.page],draw,c.source,color)
        if not actor.liquid:
            continue
        draw_set_transform_matrix(Transform2D(axis,down,point.round()+Vector2(span.x,0.)))
        color = Color(1.,.5+.5*v.x,.5+.5*v.y,.5 if actor.mirror else 1.)
        draw_texture_rect_region(book.maps[c.page],draw,c.source,color)
    draw_set_transform_matrix(Transform2D.IDENTITY)


func stroke(actor: Pose) -> void:
    var at := (actor.runlet.world-camera).round()
    for lens in 2:
        var pages := book.pigments if lens==0 else book.maps
        var ink := Color(.5,1.,1.) if lens==0 else Color(1.,1.,.5)
        draw_set_transform(at+Vector2(lens*span.x,0.))
        for dot in actor.runlet.dabs:
            var cel: Book.Cel = actor.strip.frames[int(dot.z)]
            var rect := Rect2(Vector2(dot.x,dot.y)-cel.pivot,cel.source.size)
            draw_texture_rect_region(pages[cel.page],rect,cel.source,ink)
