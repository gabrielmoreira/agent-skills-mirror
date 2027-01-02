## Wet Pixels. Consume authored marker crossings in exposure order.
## Each actor owns a cursor. Seeking a pose is silent, including after loading.
extends RefCounted

var _frames: Array
var _index := -1


func seek(frames: Array = [], index := -1) -> void:
    assert(index >= -1 and index < frames.size())
    _frames = frames
    _index = index


## Enter all intervening cels exactly once, including a held first frame.
## Pass wrapped for an explicit wrap even if the new index is equal to the old.
## On an unmarked backward seek, park without replaying the intervening motion.
func cross(frames: Array, index: int, wrapped := false) -> Array:
    assert(index >= 0 and index < frames.size())
    var events: Array = []
    if not is_same(frames, _frames):
        seek(frames)
    elif wrapped:
        events.append_array(finish())
        seek(frames)
    for i in range(_index + 1, index + 1):
        events.append_array(frames[i].get("events", []))
    _index = index
    return events


## Commit the previous clip's tail before the next action. For an interrupted
## action use seek() instead, so an abandoned attack cannot deliver a hit.
func finish() -> Array:
    var events: Array = []
    for i in range(_index + 1, _frames.size()):
        events.append_array(_frames[i].get("events", []))
    seek()
    return events
