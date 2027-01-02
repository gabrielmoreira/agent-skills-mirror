## Wet Pixels. Resolve a folio track in source order without trimming its registration.
## The two dimensions of the drawing scale with pitch. All holds stay in milliseconds.
extends RefCounted

var sheet: Rect2i
var cells: Array[Rect2i] = []
var tracks: Array = []
var track := -1
var frames := PackedInt32Array()
var ends := PackedInt64Array()
var total := 0
var cycles := 0
var provenance: String
var label: String


func open(entry: Dictionary, pitch := 1) -> Error:
    cells.clear()
    tracks.clear()
    frames.clear()
    ends.clear()
    total = 0
    cycles = 0
    track = -1
    if pitch < 1:
        return ERR_INVALID_PARAMETER
    sheet = Rect2i(0,0,int(entry.width),int(entry.height))
    var meta: Dictionary = entry.meta
    provenance = meta.get("timing","")
    if meta.has("rects"):
        for r: Array in meta.rects:
            var region := Rect2i(int(r[0])*pitch, int(r[1])*pitch, int(r[2])*pitch, int(r[3])*pitch)
            if not region.has_area() or not sheet.encloses(region):
                return ERR_INVALID_DATA
            cells.append(region)
    elif meta.has("cell"):
        var w := int(meta.cell[0])*pitch
        var h := int(meta.cell[1])*pitch
        if w <= 0 or h <= 0 or sheet.size.x % w != 0 or sheet.size.y % h != 0:
            return ERR_INVALID_DATA
        for y in range(0,sheet.size.y,h):
            for x in range(0,sheet.size.x,w):
                cells.append(Rect2i(x,y,w,h))
    else:
        cells.append(sheet)
    tracks = meta.get("clips",[]).duplicate()
    if cells.is_empty():
        return ERR_INVALID_DATA
    return select(0 if not tracks.is_empty() else -1)


func select(index: int) -> Error:
    if index < -1 or index >= tracks.size():
        return ERR_PARAMETER_RANGE_ERROR
    frames.clear()
    ends.clear()
    total = 0
    cycles = 0
    track = index
    if index == -1:
        label = "Sheet" if cells.size() == 1 else "Poses"
        for i in cells.size():
            frames.append(i)
        return OK
    var clip: Array = tracks[index]
    label = clip[0]
    var first := int(clip[1])
    var count := int(clip[2])
    if count <= 0:
        return ERR_INVALID_DATA
    var path := range(count)
    if clip.size() >= 6:
        var mode: String = clip[4]
        cycles = int(clip[5])
        if mode == "reverse" or mode == "ping_pong_reverse":
            path.reverse()
        if mode.begins_with("ping_pong") and count > 2:
            for i in range(count-2,0,-1):
                path.append(path[i])
    for step: int in path:
        var cel := int(clip[6][step]) if clip.size() == 7 else first + step
        var delay := int(clip[3][step]) if clip[3] is Array else int(clip[3])
        if cel < 0 or cel >= cells.size() or delay < 1:
            return ERR_INVALID_DATA
        frames.append(cel)
        total += delay
        ends.append(total)
    return OK


func hold(frame: int) -> int:
    if ends.is_empty():
        return 0
    return ends[frame] - (ends[frame-1] if frame > 0 else 0)


func start(frame: int) -> int:
    return ends[frame-1] if frame > 0 and not ends.is_empty() else 0


func region(frame: int) -> Rect2i:
    return cells[frames[frame]]


func pose_at(ms: int) -> int:
    if total < 1:
        return 0
    if cycles > 0 and ms >= cycles * total:
        return frames.size()-1
    return ends.bsearch(posmod(ms,total),false)


## Locate a painted cel from a point on the sheet. Explicit rectangles may
## include padding or gutters. Preserve the current clip when possible.
func locate(point: Vector2i) -> Vector2i:
    for i in frames.size():
        if region(i).has_point(point):
            return Vector2i(track,i)
    for i in cells.size():
        if not cells[i].has_point(point):
            continue
        for j in tracks.size():
            var clip: Array = tracks[j]
            var at: int = clip[6].find(i) if clip.size() == 7 else i-int(clip[1])
            if at >= 0 and at < int(clip[2]):
                if clip.size() >= 6 and str(clip[4]).ends_with("reverse"):
                    at = int(clip[2])-1-at
                return Vector2i(j,at)
        return Vector2i(-1,i)
    return Vector2i(-1,-1)
