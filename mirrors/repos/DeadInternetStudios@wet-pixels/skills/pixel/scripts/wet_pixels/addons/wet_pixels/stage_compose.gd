## CPU-owned address pages. All drawing, picking and light passes see the same resolved arrangements.
extends RefCounted

var images: Array[Image] = []
var texture := Texture2DArray.new()
var uploads := 0
var _ident: Image
var _flipped: Image
var _blank: Image
var _slots := {}
var _pending := {}
var _ranks := {}
var _damage := {}


class Slot:
    var origin: Vector2i
    var layer: int
    var bounds: Rect2i
    var parts: Array
    var boxes: Array[Rect2i] = []
    var shifts: Array[Vector2i] = []
    var parts_of: Array = []
    var stamps: Array = []
    var prepared := {}
    var erasing := {}
    var scratch: Image
    var arrangement := -1
    var rank := -1
    var mirrored := false
    var drops: Array = []
    var drop_box := Rect2i()
    var drop_uv := Vector2i.ZERO

    func _init(spec: Dictionary, page: Dictionary, offset := Vector2i.ZERO) -> void:
        var data: Dictionary = spec.score
        origin = Vector2i(page.at[0],page.at[1]) + offset
        layer = int(page.layer)
        bounds = Rect2i(origin, Vector2i(spec.cell[0], spec.cell[1]))
        if spec.has("drip"):
            var drop: Dictionary = spec.drip.stamp
            drop_box = Rect2i(drop.ident[0],drop.ident[1],1,2)
            drop_uv = Vector2i(drop.uv[0],drop.uv[1])
        parts = data.parts
        var raw := Marshalls.base64_to_raw(data.offsets)
        for part: Dictionary in parts:
            var r: Array = part.ident
            boxes.append(Rect2i(r[0],r[1],r[2],r[3]))
        if data.has("parts_of"):
            # Authored cels have their own paint order, blank layers and variable holds.
            parts_of = data.parts_of
            for index in parts_of.size():
                var cursor := int(data.starts[index])*4
                var ops := []
                for p: int in parts_of[index]:
                    var point := origin + Vector2i(raw.decode_s16(cursor),raw.decode_s16(cursor+2))
                    ops.append([boxes[p],point,false])
                    cursor += 4
                prepared[index] = ops
            return
        for i: int in range(0, raw.size(), 4):
            var at: Array = parts[shifts.size() % parts.size()].at
            shifts.append(origin + Vector2i(at[0],at[1]) + Vector2i(raw.decode_s16(i),raw.decode_s16(i+2)))
        stamps = data.get("stamps", [])
        for key in data.get("stamps_of", {}):
            var index := int(key)
            var queue := []
            for i: int in parts.size():
                var at := shifts[index*parts.size()+i]
                queue.append([boxes[i], at, false])
                for j in data.stamps_of[key]:
                    var stamp: Dictionary = stamps[j]
                    if int(stamp.after_part) != i: continue
                    var r: Array = stamp.ident
                    var point := Vector2i(stamp.at[0],stamp.at[1])
                    if stamp.relative:
                        point += at - Vector2i(parts[i].at[0],parts[i].at[1])
                    else:
                        point += origin
                    queue.append([Rect2i(r[0],r[1],r[2],r[3]), point, stamp.erase])
                    if stamp.erase: erasing[index] = true
            prepared[index] = queue

    func _reflect(at: Vector2i, w: int) -> Vector2i:
        return Vector2i(2*origin.x + bounds.size.x - at.x - w, at.y)

    func _reverse(box: Rect2i, width: int) -> Rect2i:
        box.position.x = width - box.end.x
        return box

    func mirror(width: int, dx := 0) -> void:
        mirrored = not mirrored
        var move := Vector2i(dx,0)
        for i: int in boxes.size():
            boxes[i] = _reverse(boxes[i],width)
        for i: int in shifts.size():
            shifts[i] = _reflect(shifts[i],boxes[i % boxes.size()].size.x) + move
        for queue: Array in prepared.values():
            for op: Array in queue:
                op[0] = _reverse(op[0],width)
                op[1] = _reflect(op[1],op[0].size.x) + move
        origin += move
        bounds.position = origin

    func flip(cell: Vector2i) -> Vector2i:
        if mirrored: cell.x = bounds.size.x - 1 - cell.x
        return cell

    func covers(point: Vector2i, ident: Image) -> bool:
        # Two instances can share the same source address. Resolve the visible owner in paint
        # order at this point, including a hole made by an erasing stamp on the front instance.
        for at: Vector2i in drops:
            if Rect2i(origin+flip(at),drop_box.size).has_point(point): return true
        var ops: Array = prepared.get(arrangement,[])
        if not parts_of.is_empty() and ops.is_empty(): return false
        var count := boxes.size() if ops.is_empty() else ops.size()
        var first := arrangement * boxes.size()
        for i in range(count-1,-1,-1):
            var box: Rect2i = boxes[i] if ops.is_empty() else ops[i][0]
            var at: Vector2i = shifts[first+i] if ops.is_empty() else ops[i][1]
            if not Rect2i(at,box.size).has_point(point): continue
            if ident.get_pixelv(box.position+point-at).a8:
                return ops.is_empty() or not ops[i][2]
        return false

    func draw(image: Image, ident: Image, index: int, blank: Image) -> int:
        arrangement = index
        # An empty address is four zero bytes. Color.TRANSPARENT carries white RGB.
        if rank < 0: image.fill_rect(bounds.grow(1), Color(0,0,0,0))
        if prepared.has(index):
            for op: Array in prepared[index]:
                image.blit_rect_mask(blank if op[2] else ident, ident, op[0], op[1])
            return prepared[index].size()
        var first := index * boxes.size()
        for i: int in boxes.size():
            image.blit_rect_mask(ident, ident, boxes[i], shifts[first+i])
        return boxes.size()

    func clipped(image: Image, ident: Image, dirty: Rect2i, blank: Image) -> int:
        # Erasure belongs to one member. Its holes must expose earlier members of this rank.
        if erasing.has(arrangement):
            if not scratch:
                scratch = Image.create_empty(bounds.size.x, bounds.size.y, false, Image.FORMAT_RGBA8)
            scratch.fill(Color(0,0,0,0))
            for op: Array in prepared[arrangement]:
                scratch.blit_rect_mask(blank if op[2] else ident, ident, op[0], op[1]-origin)
            var region := bounds.intersection(dirty)
            var src := Rect2i(region.position-origin,region.size)
            image.blit_rect_mask(scratch,scratch,src,region.position)
            return prepared[arrangement].size()+1
        if dirty.encloses(bounds): return draw(image,ident,arrangement,blank)
        var count := 0
        var first := arrangement * boxes.size()
        var ops: Array = prepared.get(arrangement,[])
        if not parts_of.is_empty() and ops.is_empty(): return 0
        for i: int in (boxes.size() if ops.is_empty() else ops.size()):
            var box: Rect2i = boxes[i] if ops.is_empty() else ops[i][0]
            var at: Vector2i = shifts[first+i] if ops.is_empty() else ops[i][1]
            var clip := Rect2i(at,box.size).intersection(dirty)
            if not clip.has_area(): continue
            var src := Rect2i(box.position+clip.position-at,clip.size)
            image.blit_rect_mask(ident,ident,src,clip.position)
            count += 1
        return count


func _init(recipe: Dictionary, ident: Image) -> void:
    _ident = ident
    if _ident.get_format() != Image.FORMAT_RGBA8:
        _ident.convert(Image.FORMAT_RGBA8)
    var size: Array = recipe.pages.size
    for i: int in recipe.pages.layers:
        images.append(Image.create_empty(size[0], size[1], false, Image.FORMAT_RGBA8))
    for i: int in recipe.get("faces",[]).size():
        var face: Dictionary = recipe.faces[i]
        if not face.has("members"): continue
        var members := PackedInt32Array(face.members)
        var page: Dictionary = face.score.page
        var bounds := Rect2i(page.at[0], page.at[1], face.cell[0], face.cell[1])
        _ranks[i] = {"members":members,"bounds":bounds,"layer":int(page.layer)}
        for j: int in members.size():
            var origin: Array = face.origins[j]
            var at := Vector2i(origin[0],origin[1])
            var slot := Slot.new(recipe.surfaces[members[j]],page,at)
            slot.rank = i
            if recipe.surfaces[members[j]].flip:
                slot.mirror(_mirror_width())
            _slots[members[j]] = slot
    for i: int in recipe.surfaces.size():
        var spec: Dictionary = recipe.surfaces[i]
        if spec.has("score"):
            if not _slots.has(i): _slots[i] = Slot.new(spec,spec.score.page)
            if not _blank:
                for stamp: Dictionary in _slots[i].stamps:
                    if stamp.erase:
                        _blank = Image.create_empty(ident.get_width(), ident.get_height(),
                            false, Image.FORMAT_RGBA8)
                        break
    if texture.create_from_images(images) != OK:
        push_error("Could not allocate Wet Pixels pose pages")


func _mirror_width() -> int:
    if not _flipped:
        _flipped = _ident.duplicate()
        _flipped.flip_x()
    return _flipped.get_width()


func face_direction(actor: int, flipped: bool, pivot: int) -> void:
    var slot: Slot = _slots[actor]
    if slot.rank < 0 or slot.mirrored == flipped: return
    _invalidate(slot)
    var dx := (2*pivot - slot.bounds.size.x) * (1 if flipped else -1)
    slot.mirror(_mirror_width(),dx)
    _invalidate(slot)


func is_member(actor: int) -> bool:
    return _slots.has(actor) and _slots[actor].rank >= 0


func detach(actor: int, spec: Dictionary, page: Dictionary) -> int:
    var slot: Slot = _slots[actor]
    var members: PackedInt32Array = _ranks[slot.rank].members
    members.remove_at(members.find(actor))
    _invalidate(slot)
    _slots[actor] = Slot.new(spec,page)
    _pending.erase(actor)
    return slot.rank


func pose(actor: int, arrangement: int) -> void:
    var slot: Slot = _slots[actor]
    if slot.arrangement != arrangement:
        _pending[actor] = arrangement
    else:
        _pending.erase(actor)


## Submit after pose(). A held branch can still have a falling drop.
func stamp(actor: int, points: Array) -> void:
    var slot: Slot = _slots[actor]
    if slot.drops == points: return
    slot.drops = points
    if not _pending.has(actor): _pending[actor] = slot.arrangement


func _drops(slot: Slot, image: Image, dirty: Rect2i) -> int:
    var count := 0
    for cell: Vector2i in slot.drops:
        var pos := slot.origin + slot.flip(cell)
        var ink := Rect2i(pos,slot.drop_box.size).intersection(slot.bounds).intersection(dirty)
        if not ink.has_area(): continue
        var src := Rect2i(slot.drop_box.position + ink.position - pos,ink.size)
        image.blit_rect(_ident,src,ink.position)
        count += 1
    return count


func _invalidate(slot: Slot) -> void:
    if not _damage.has(slot.rank): _damage[slot.rank] = []
    var rects: Array = _damage[slot.rank]
    var dirty := slot.bounds
    var i := 0
    while i < rects.size():
        if dirty.intersects(rects[i]):
            dirty = dirty.merge(rects[i])
            rects.remove_at(i)
            # The merged box can now reach a previously disjoint region.
            i = 0
        else:
            i += 1
    rects.append(dirty)


func flush() -> int:
    if _pending.is_empty() and _damage.is_empty(): return 0
    var dirty := {}
    var blits := 0
    for actor: int in _pending:
        var slot: Slot = _slots[actor]
        if slot.rank >= 0:
            slot.arrangement = _pending[actor]
            _invalidate(slot)
        else:
            blits += slot.draw(images[slot.layer], _ident, _pending[actor], _blank)
            if not slot.drops.is_empty(): blits += _drops(slot,images[slot.layer],slot.bounds)
        dirty[slot.layer] = true
    for i: int in _damage:
        var rank: Dictionary = _ranks[i]
        var image := images[rank.layer]
        dirty[rank.layer] = true
        for rect: Rect2i in _damage[i]:
            image.fill_rect(rect,Color(0,0,0,0))
            for actor: int in rank.members:
                var slot: Slot = _slots[actor]
                if not slot.bounds.intersects(rect): continue
                blits += slot.clipped(image,_flipped if slot.mirrored else _ident,rect,_blank)
                if not slot.drops.is_empty(): blits += _drops(slot,image,rect)
    _damage.clear()
    _pending.clear()
    for layer: int in dirty:
        texture.update_layer(images[layer], layer)
        uploads += 1
    return blits


func pick_rank(i: int, point: Vector2i) -> Dictionary:
    var rank: Dictionary = _ranks[i]
    var absolute: Vector2i = point + rank.bounds.position
    for j in range(rank.members.size()-1,-1,-1):
        var actor: int = rank.members[j]
        var slot: Slot = _slots[actor]
        if not slot.bounds.has_point(absolute): continue
        var cell := slot.flip(absolute - slot.origin)
        var hit := owner_at(actor,cell)
        if not hit.is_empty():
            hit.member = actor
            hit.cell = cell
            var neighbors := 0
            for n: int in 9:
                var p := absolute + Vector2i(n%3-1,n/3-1)
                if images[slot.layer].get_pixelv(p).a8: neighbors |= 1 << n
            hit.neighbors = neighbors
            return hit
    return {}


## Coordinates are in the original unflipped cell. Multiple actors can use one source rectangle.
func owner_at(actor: int, cell: Vector2i) -> Dictionary:
    var slot: Slot = _slots.get(actor)
    if not slot or not slot.bounds.has_point(slot.origin + cell): return {}
    var absolute := slot.origin + slot.flip(cell)
    if slot.rank >= 0 and not slot.covers(absolute,_flipped if slot.mirrored else _ident): return {}
    var texel := images[slot.layer].get_pixelv(absolute)
    if texel.a8 == 0: return {}
    var address := Vector2i(texel.r8 | ((texel.b8 & 15) << 8), texel.g8 | ((texel.b8 >> 4) << 8))
    if not slot.drops.is_empty() and Rect2i(slot.drop_uv,slot.drop_box.size).has_point(address):
        return {"part":"@drop", "source":address-slot.drop_uv, "address":address}
    var drawn := not slot.parts_of.is_empty()
    var order: Array = slot.parts_of[slot.arrangement] if drawn else range(slot.parts.size())
    for i: int in order:
        var part: Dictionary = slot.parts[i]
        var local := address - Vector2i(part.uv[0], part.uv[1])
        if Rect2i(Vector2i.ZERO, slot.boxes[i].size).has_point(local):
            var source := cell if drawn else local + Vector2i(part.at[0], part.at[1])
            return {"part":part.name, "source":source, "address":address}
    for stamp: Dictionary in slot.stamps:
        var local := address - Vector2i(stamp.uv[0],stamp.uv[1])
        if Rect2i(0, 0, stamp.ident[2], stamp.ident[3]).has_point(local):
            var i := int(stamp.after_part)
            var at := slot.shifts[slot.arrangement * slot.parts.size() + i]
            if slot.mirrored: at = slot._reflect(at,slot.boxes[i].size.x)
            var source := cell - (at-slot.origin) + Vector2i(slot.parts[i].at[0],slot.parts[i].at[1])
            return {"part":stamp.name, "source":source, "address":address, "fix":stamp.fix}
    return {}
