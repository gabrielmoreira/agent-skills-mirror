## One set of resolved poses feeds both the visible and mirrored projections.
extends Node2D
const Book = preload("book.gd")
var reverse := false
var atlas: Book
var rows: Array = []
var horizon := 0.0
var eye := Vector2.ZERO
var dim := Vector2.ZERO

func _draw() -> void:
    for row in rows:
        var c: Book.Cel = row.cel
        if not c:
            continue
        var position_px: Vector2 = row.at
        var axis := Vector2.DOWN
        var rect := c.source
        if row.has("jet"):
            if not reverse:
                var height: float = row.jet[0]
                var span: float = ceilf(height*1.6+row.jet[1]*1.7)
                var area := Rect2(-span,-height,span*2.,height+4.)
                draw_set_transform_matrix(Transform2D(0.,position_px))
                draw_texture_rect_region(atlas.maps[c.page],area,rect,row.attr)
            continue
        if row.k == "sun" and not reverse:
            rect.size.y = minf(rect.size.y,float(row.base)-position_px.y+c.pivot.y)
            if rect.size.y < .5:
                continue
        if reverse:
            if not row.reflection:
                continue
            var level: float = row.base
            var ratio: float = row.ratio
            rect.size.y = minf(rect.size.y, level-position_px.y+c.pivot.y)
            if rect.size.y < 0.5:
                continue
            position_px.y = level+(level-position_px.y)*ratio
            axis = Vector2(0, -ratio)
        var side := Vector2.LEFT if row.flip else Vector2.RIGHT
        var transform_px := Transform2D(side,axis,position_px.round())
        if row.pitch != 0.:
            transform_px = transform_px*Transform2D(row.pitch,Vector2.ZERO)
        draw_set_transform_matrix(transform_px)
        if row.has("fabric"):
            row.fabric.weave(get_canvas_item(),atlas.maps[c.page])
            continue
        draw_texture_rect_region(atlas.maps[c.page], Rect2(-c.pivot,rect.size),rect,row.attr)
    draw_set_transform_matrix(Transform2D.IDENTITY)
