## Draw the same registered rectangles with different projections.
extends Node2D

const Actor = preload("blocking.gd")
const Book = preload("book.gd")
const Varnish = preload("varnish.gdshader")
var keys: ShaderMaterial
enum Kind { PAINT, DATA, SHADE, WATER, SUN }
const Draped = preload("draped.gdshader")
const Airborne = preload("airborne.gdshader")
const REACH := Vector2i(336, 412)

var book: Book
var kind: Kind
var poses: Array = []
var camera: Vector2
var ray: Vector2
var spot: Texture2D
var viewport_size := Vector2(960, 540)
var ground_color := Color.WHITE

func initialize(pages: Book, purpose: Kind, view_size: Vector2i) -> void:
    book = pages
    kind = purpose
    viewport_size = Vector2(view_size)
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    if kind in [Kind.PAINT,Kind.WATER] and book.plates.has("varnish"):
        keys = ShaderMaterial.new()
        keys.shader = Varnish
        keys.set_shader_parameter("pigments",book.plates.varnish)
        keys.set_shader_parameter("beneath",kind == Kind.WATER)
        material = keys
    if kind == Kind.DATA:
        var raised := ShaderMaterial.new()
        raised.shader = Airborne
        material = raised
    if kind == Kind.SUN:
        var directional := ShaderMaterial.new()
        directional.shader = Draped
        material = directional
    if kind == Kind.SHADE:
        var im := Image.create_empty(80, 40, false, Image.FORMAT_RGBA8)
        for y in 40:
            for x in 80:
                var d := Vector2((x - 39.5) / 40.0, (y - 19.5) / 20.0).length()
                var coverage := smoothstep(1.0, 0.24, d)
                im.set_pixel(x, y, Color(0, 0, 0, snappedf(coverage, 0.125)))
        spot = ImageTexture.create_from_image(im)


# An articulated swimmer can carry one more exposure at the same instant.
# Draw it upright below the interface, even if the surface cel has no
# reflection. Both drawings share the turn, lift, registration and bob.
func underbody(actor: Actor) -> void:
    var origin := actor.point - camera + Vector2(0., viewport_size.y-roundf(actor.lift))
    var c := actor.lower
    var clip := c.source
    var pivot := c.pivot
    var margin := viewport_size.y-roundf(origin.y)+pivot.y
    var skip := maxf(0.,ceilf(margin-.5))
    if skip >= clip.size.y:
        return
    clip.position.y += skip
    pivot.y -= skip
    clip.size.y -= skip
    var axis := Vector2.LEFT if actor.mirror else Vector2.RIGHT
    draw_set_transform_matrix(Transform2D(axis,Vector2.DOWN,origin.round()))
    var code := Color(1.,1.,.73,1.)
    if keys and actor.lining.toned:
        var hinge := roundi(actor.point.y-camera.y)+16384
        code = Color(float(hinge&255)/255.,float(hinge>>8)/255.,.0625,1.)
    draw_texture_rect_region(book.pigments[c.page],Rect2(-pivot,clip.size),clip,code)


func _draw() -> void:
    var shadow := kind == Kind.SUN
    var water := kind == Kind.WATER
    var atlas := book.maps if kind == Kind.DATA else book.pigments
    if kind == Kind.SHADE:
        for actor: Actor in poses:
            if actor.foot < 0.5 or actor.liquid:
                continue
            var radius := Vector2(actor.foot * 1.37, clampf(actor.foot * 0.54, 2.5, 23.0)).round()
            var center := actor.point - camera + Vector2(0, -minf(6.0, radius.y * 0.24))
            draw_texture_rect(spot, Rect2(center - radius, radius * 2.0), false,
                Color(1.0, 1.0, 1.0, 0.8 / (1.0 + actor.lift * 0.04)))
        return
    var box := Rect2(Vector2(-2, -2), viewport_size + Vector2(4, 4))
    for actor: Actor in poses:
        if actor.liquid and not (water or shadow):
            continue
        if water and actor.lower:
            underbody(actor)
        if actor.submerged and not water:
            continue
        var place := actor.point - camera
        var c := actor.cel
        var opacity := 1.0
        var transform_y := Vector2.DOWN
        if shadow:
            if actor.casts <= 0.0 or actor.record.get("canopy",false):
                continue
            opacity = actor.casts
            transform_y = -ray
            place += Vector2(REACH.x,0.) + ray * actor.lift
        elif water and actor.submerged:
            place.y += viewport_size.y - roundf(actor.lift)
        elif water:
            if actor.reflected <= 0.0:
                continue
            opacity = actor.reflected
            transform_y = Vector2(0, -0.84)
            place.y += actor.lift * 0.84
        else:
            place.y -= roundf(actor.lift)
            var rect := Rect2(place - c.pivot, c.source.size)
            if actor.mirror:
                rect.position.x = place.x - c.source.size.x + c.pivot.x
            if actor.hull >= 0:
                rect = rect.grow(22.)
            if not box.intersects(rect):
                continue
        var axis := Vector2.RIGHT
        if actor.roll != .0:
            var ox := cos(actor.roll)
            var oy := sin(actor.roll)
            # Tilt about the shared keel first. In the reflected image the
            # waterplane itself slopes, so leave that part uninverted.
            axis = Vector2.RIGHT*ox + (Vector2.DOWN if water else transform_y)*oy
            transform_y = transform_y*ox - Vector2.RIGHT*oy
        if actor.stretch!=1.:
            axis*=actor.stretch
            transform_y*=actor.stretch
        if actor.mirror:
            axis = -axis
        draw_set_transform_matrix(Transform2D(axis, transform_y, place if shadow else place.round()))
        var source := c.source
        var pivot := c.pivot
        if shadow or (water and not actor.submerged):
            source.size.y = minf(source.size.y, c.pivot.y + actor.lift)
            if source.size.y <= 0.0:
                continue
        # At a viewport edge, clip the source itself. This keeps reflected
        # trees out of the underwater band, even for unkeyed old banks.
        if water:
            var excess := viewport_size.y - roundf(place.y)
            var top := pivot.y + (excess if actor.submerged else -excess / .84)
            var allowance := 26. if actor.roll!=.0 and keys else 0.
            var drop := maxf(0., ceilf(top - .5 - allowance))
            if drop >= source.size.y:
                continue
            source.position.y += drop
            pivot.y -= drop
            source.size.y -= drop
        var modulate_ink := Color(1.0,1.0,.73 if actor.submerged else 1.0,opacity)
        if shadow:
            var y := roundi(actor.point.y-camera.y) + 16384
            modulate_ink = Color(float(y & 255) / 255., float(y >> 8) / 255., clampf(opacity,0.,1.),1.)
        elif (keys and actor.strip.toned) or (kind == Kind.DATA and (actor.lift > 0. or actor.hull>=0 or actor.record.get("canopy",false))):
            var hinge := roundi(actor.point.y-camera.y) + 16384
            var scatter := .25 if actor.mode == "visit" else 0.
            if actor.lift>0. and actor.record.has("transmission"):
                scatter=clampf(float(actor.record.transmission),0.,.48)
            if actor.record.get("canopy",false):
                scatter=.56 if kind==Kind.DATA else .494
            if water:
                # The reflected pass only needs a thin / opaque bit. Reserve
                # a distinct code for the upright image under the waterline.
                scatter = .25 if scatter>.125 else .0
                if actor.submerged:
                    scatter = .0625
            modulate_ink = Color(float(hinge&255)/255.,float(hinge>>8)/255.,scatter,opacity)
        draw_texture_rect_region(atlas[c.page],Rect2(-pivot,source.size),source,modulate_ink)
    draw_set_transform_matrix(Transform2D.IDENTITY)
