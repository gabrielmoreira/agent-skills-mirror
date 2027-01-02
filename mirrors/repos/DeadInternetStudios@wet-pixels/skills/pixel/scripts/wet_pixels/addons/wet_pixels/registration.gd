## Read the frame information embedded in a native AnimatedSprite2D created by Wet Pixels.
## All positions are in the sprite's local space. Use sprite.to_global() in a level.
@tool
extends RefCounted


static func accepts(sprite: Node) -> bool:
    if not sprite is AnimatedSprite2D or not sprite.has_meta(&"wet_pixels"):
        return false
    var table: Variant = sprite.get_meta(&"wet_pixels")
    return table is Dictionary and table.get("schema") == 1 and table.get("clips") is Dictionary


static func seek(sprite: AnimatedSprite2D, clip: StringName, ms: int) -> bool:
    if not accepts(sprite) or ms < 0:
        return false
    var table: Dictionary = sprite.get_meta(&"wet_pixels")
    var data: Dictionary = table.clips.get(String(clip), {})
    if data.is_empty() or not sprite.sprite_frames.has_animation(clip):
        return false
    if sprite.sprite_frames.get_frame_count(clip) != data.frames.size():
        return false
    var duration := int(data.duration_ms)
    if duration < 1:
        return false
    var t := ms % duration if data.loop else mini(ms, duration - 1)
    for i: int in data.frames.size():
        var row: Dictionary = data.frames[i]
        if t < row.at_ms + row.ms:
            sprite.pause()
            sprite.animation = clip
            sprite.set_frame_and_progress(i, float(t - row.at_ms) / row.ms)
            return true
    return false


static func current(sprite: AnimatedSprite2D) -> Dictionary:
    if not accepts(sprite):
        return {}
    var table: Dictionary = sprite.get_meta(&"wet_pixels")
    var data: Dictionary = table.clips.get(String(sprite.animation), {})
    if data.is_empty() or sprite.frame >= data.frames.size():
        return {}
    var row: Dictionary = data.frames[sprite.frame]
    var size := Vector2(table.size[0], table.size[1])
    var start := sprite.offset
    if sprite.centered:
        start -= size * 0.5
    var pad := Vector2(table.pivot[0] - data.pivot[0], table.pivot[1] - data.pivot[1])
    var out := {"frame": sprite.frame, "ms": row.ms, "at_ms": row.at_ms,
                "events": row.events.duplicate(), "sockets": {}, "contacts": {}, "boxes": {}}
    for group in ["sockets", "contacts", "boxes"]:
        for name: String in row[group]:
            var item: Array = row[group][name]
            var at := Vector2(item[0], item[1]) + pad
            var extent := Vector2(item[2], item[3]) if group == "boxes" else Vector2.ONE
            if sprite.flip_h:
                at.x = size.x - at.x - extent.x
            if sprite.flip_v:
                at.y = size.y - at.y - extent.y
            if group == "boxes":
                out.boxes[name] = Rect2(start + at, extent)
            else:
                out[group][name] = start + at
    return out
