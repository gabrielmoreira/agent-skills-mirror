## A closed, one-pixel finite-volume grid. Each edge flux belongs to two
## neighboring cells with opposite signs. The dry guard ring seals the patch.
extends RefCounted

var stride: int
var cells := Rect2i()
var wet := PackedFloat32Array()
var ink := PackedFloat32Array() # water displacement, foam, packed snow, loose snow
var _east := PackedFloat32Array()
var _south := PackedFloat32Array()
# Active tiles include a one-tile halo around visible motion. Resting parts
# of a large patch keep their water without being revisited every tick.
const TILE := Vector2i(16, 8)
const SLEEP := .0015
var _neighbors := {}
var _active := {}
var _touched := {}


func _init(size: Vector2i, bed: PackedByteArray) -> void:
    cells = Rect2i(Vector2i.ONE, size)
    stride = size.x + 2
    var count := stride * (size.y + 2)
    wet.resize(count)
    ink.resize(count * 4)
    _east.resize(count)
    _south.resize(count)
    for y in size.y:
        for x in size.x:
            wet[(y+1)*stride+x+1] = bed[(y*size.x+x)*2+1] / 255.
    var tiles := {}
    for y in range(0,size.y,TILE.y):
        for x in range(0,size.x,TILE.x):
            var base := Vector2i(x,y)
            tiles[base/TILE] = Rect2i(base+Vector2i.ONE,TILE).intersection(cells)
    for id: Vector2i in tiles:
        var nearby := {}
        for key: Vector2i in [id,id+Vector2i.LEFT,id+Vector2i.RIGHT,id+Vector2i.UP,id+Vector2i.DOWN]:
            if tiles.has(key): nearby[key] = tiles[key]
        _neighbors[id] = nearby


func clear_water() -> void:
    if _active.is_empty(): return
    _touched.merge(_active)
    for region: Rect2i in _touched.values():
        for y in range(region.position.y, region.end.y):
            for i in range(y*stride+region.position.x, y*stride+region.end.x):
                ink[4*i] = 0.
                ink[4*i+1] = 0.
    _east.fill(0.)
    _south.fill(0.)
    _touched.clear()
    _active.clear()


func velocity(i: int) -> Vector2:
    if wet[i] == 0.: return Vector2.ZERO
    var flux := Vector2(_east[i]+_east[i-1], _south[i]+_south[i-stride])
    return flux * 30. / maxf(.2, wet[i]+ink[4*i])


func _move(i: int, step: int, reach: int, volume: float) -> void:
    var j := i
    for k in reach:
        if wet[j+step] == 0.: break
        j += step
    if i == j: return
    ink[4*i] -= volume
    ink[4*j] += volume
    ink[4*j+1] = minf(1., ink[4*j+1]+volume*1.6)


func displace(cell: Vector2i, pressure: float, direction: Vector2i, reach: int) -> void:
    var i := cell.x + cell.y * stride
    if wet[i] == 0. or pressure <= 0.: return
    var volume := (wet[i]+ink[4*i]) * minf(.9, pressure)
    if reach > 0:
        # Clear the nearest end of the sole. Sending the toe's backwash
        # under the arch would refill a footprint during the same impact.
        _move(i, direction.x, reach, volume*.48)
        _move(i, stride, 2, volume*.31)
        _move(i, -stride, 2, volume*.21)
    else:
        # A narrow cut parts the film perpendicular to the stroke.
        var across := direction.x + stride*direction.y
        _move(i, across, 2, volume*.56)
        _move(i, -across, 2, volume*.44)
    _active.merge(_neighbors[(cell-Vector2i.ONE)/TILE])


func _pressure(id: Vector2i, region: Rect2i) -> void:
    # Pressure depends on elevation above the local bed, not its capacity.
    # Four outgoing faces may each remove at most 23% of available water.
    for y in range(region.position.y, region.end.y):
        for i in range(y*stride+region.position.x, y*stride+region.end.x):
            if wet[i] == 0.: continue
            var level := ink[4*i]
            var available := maxf(0., wet[i]+level)
            var drag := .83+.093*wet[i]
            if wet[i+1] > 0.:
                var right := ink[4*(i+1)]
                var flux := _east[i]*drag + .202*(level-right)
                _east[i] = clampf(flux, -.23*maxf(0., wet[i+1]+right), .23*available)
            if wet[i+stride] > 0.:
                var front := ink[4*(i+stride)]
                var flux := _south[i]*drag + .082*(level-front)
                _south[i] = clampf(flux, -.23*maxf(0.,wet[i+stride]+front), .23*available)
    # Seal only the outer edges of the halo. A shared edge between two
    # active tiles must contribute once to each cell, even at a corner.
    if not _active.has(id+Vector2i.LEFT):
        for y in range(region.position.y,region.end.y): _east[y*stride+region.position.x-1] = 0.
    if not _active.has(id+Vector2i.RIGHT):
        for y in range(region.position.y,region.end.y): _east[y*stride+region.end.x-1] = 0.
    if not _active.has(id+Vector2i.UP):
        for x in range(region.position.x,region.end.x): _south[(region.position.y-1)*stride+x] = 0.
    if not _active.has(id+Vector2i.DOWN):
        for x in range(region.position.x,region.end.x): _south[(region.end.y-1)*stride+x] = 0.


func _transport(region: Rect2i) -> float:
    var peak := 0.
    for y in range(region.position.y, region.end.y):
        for i in range(y*stride+region.position.x, y*stride+region.end.x):
            if wet[i] == 0.: continue
            var change := _east[i-1]+_south[i-stride]-_east[i]-_south[i]
            var j := i*4
            ink[j] += change
            ink[j+1] = minf(1., ink[j+1]*.865 + maxf(0.,change-.09)*.52)
            peak = maxf(peak, maxf(absf(ink[j]), ink[j+1]))
            peak = maxf(peak, maxf(absf(_east[i]),absf(_south[i])))
    return peak


func integrate() -> bool:
    if _active.is_empty(): return false
    var next := {}
    for id: Vector2i in _active:
        _pressure(id,_active[id])
    for id: Vector2i in _active:
        if _transport(_active[id]) > SLEEP: next.merge(_neighbors[id])
    if next.is_empty():
        clear_water()
    else:
        _touched.merge(_active)
        _active = next
    return true


## Store ordered tile IDs, never caller-provided rectangle bounds.
func save_water() -> Dictionary:
    return {"ink":ink.duplicate(), "east":_east.duplicate(), "south":_south.duplicate(),
        "active":_active.keys(), "touched":_touched.keys()}


func accepts(water: Dictionary) -> bool:
    for name in ["ink","east","south"]:
        var values = water.get(name)
        if not values is PackedFloat32Array: return false
        if values.size() != (ink.size() if name == "ink" else wet.size()): return false
        for value: float in values:
            if not is_finite(value): return false
    for name in ["active","touched"]:
        var keys = water.get(name)
        if not keys is Array or keys.size() > _neighbors.size(): return false
        var seen := {}
        for id in keys:
            if not id is Vector2i or not _neighbors.has(id) or seen.has(id): return false
            seen[id] = true
    return true


func load_water(water: Dictionary) -> void:
    ink = water.ink.duplicate()
    _east = water.east.duplicate()
    _south = water.south.duplicate()
    _active.clear()
    _touched.clear()
    for id: Vector2i in water.active: _active[id] = _neighbors[id][id]
    for id: Vector2i in water.touched: _touched[id] = _neighbors[id][id]
