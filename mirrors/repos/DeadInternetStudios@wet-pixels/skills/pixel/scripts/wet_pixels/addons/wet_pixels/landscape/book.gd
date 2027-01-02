## Decode a paired Wet Pixels bank once. Keep the CPU surface for contact tests.
extends RefCounted

const Folio = preload("../folio.gd")
const Wick = preload("wick.gd")

var pigments: Array[Texture2D] = []
var maps: Array[Texture2D] = []
var plates: Dictionary = {}
var clips: Dictionary = {}
var scene: Dictionary = {}
var surface: Image
var etched: Texture2D
var shoal: Texture2D
var shoal_area := Vector4.ZERO
var lens_grid := Vector4.ZERO
var lens_period := 0.0
var size := Vector2i.ZERO

class Cel:
    var page: int
    var source: Rect2
    var pivot: Vector2
    var until: float
    var wick: Wick

    func _init(row: Array, elapsed: float) -> void:
        page = int(row[0])
        source = Rect2(row[1], row[2], row[3], row[4])
        pivot = Vector2(row[5], row[6])
        until = (round(elapsed * 1000.0) + float(row[7])) / 1000.0


class Strip:
    var frames: Array[Cel] = []
    var toned := false
    var ends := PackedFloat64Array()
    var duration := 0.0
    var bounds := Rect2()

    func sample(seconds: float) -> int:
        return mini(ends.bsearch(seconds,false),frames.size()-1)

    func at(seconds: float) -> Cel:
        if frames.size() == 1:
            return frames[0]
        return frames[sample(fposmod(seconds + 0.0000001,duration))]


func read(path: String) -> Error:
    var bank := Folio.new()
    var err := bank.open(path)
    if err != OK:
        return err
    var rows := bank.entries
    if rows.is_empty() or rows[-1].key != "layout":
        return ERR_FILE_CORRUPT
    var manifest: Dictionary = rows[-1].meta
    if manifest.get("version", 0) != 1 or not manifest.has("clips") or not manifest.has("scene"):
        return ERR_FILE_UNRECOGNIZED
    pigments.clear()
    maps.clear()
    plates.clear()
    clips.clear()
    surface = null
    etched = null
    shoal = null
    shoal_area = Vector4.ZERO
    lens_grid = Vector4.ZERO
    lens_period = 0.0
    var prints: Image
    var pattern: Image
    var lens: Image
    scene = manifest.scene
    # Hold the few needed paint pages through registration. No texture
    # readback, and no persistent duplicate of any atlas.
    var lit := {}
    var charts := {}
    var table: Image
    for actor: Dictionary in scene.cast:
        if actor.has("filament") and not Wick.filament_allowed(actor):
            return ERR_INVALID_DATA
        if actor.has("wick"):
            if not Wick.allowed(actor) or not manifest.clips.has(actor.k):
                return ERR_INVALID_DATA
            if not lit.has(actor.k):
                lit[actor.k]=true
                for field in manifest.clips[actor.k]:
                    if not field is Array or field.size()!=8:
                        return ERR_FILE_CORRUPT
                    charts[int(field[0])]=null
    size = Vector2i(int(scene.size[0]), int(scene.size[1]))
    var keyed := rows.any(func(row: Dictionary) -> bool: return row.key == "plate/atmosphere")
    var stops := rows.any(func(row: Dictionary) -> bool: return row.key == "plate/halflight")
    if stops and (not keyed or size.x < 256):
        return ERR_FILE_CORRUPT
    var pages := (3072 if keyed else 1024) + (8 if stops else 0)
    var sky := Image.create_empty(size.x, pages, false, Image.FORMAT_RGBA8)
    var sky_layers := 0
    var bands := ["sky_paint", "cumulus", "vale", "rim"]
    for i in rows.size() - 1:
        var name: String = rows[i].key
        var im := Image.new()
        err = im.load_png_from_buffer(bank.read_png(i))
        if err != OK:
            return err
        if im.get_width() != rows[i].width or im.get_height() != rows[i].height:
            return ERR_FILE_CORRUPT
        if name == "plate/prints":
            if prints or im.get_format() != Image.FORMAT_RGBA8 or im.get_width() > size.x:
                return ERR_FILE_CORRUPT
            prints = im
            continue
        if name == "plate/caustics":
            if lens or im.get_format() != Image.FORMAT_RGBA8:
                return ERR_FILE_CORRUPT
            lens = im
            continue
        if name == "plate/breakers":
            if pattern or im.get_format() != Image.FORMAT_RGBA8:
                return ERR_FILE_CORRUPT
            pattern = im
            continue
        if name == "plate/halflight":
            if im.get_size() != Vector2i(256,8) or im.get_format() != Image.FORMAT_RGBA8:
                return ERR_FILE_CORRUPT
            sky.blit_rect(im,Rect2i(Vector2i.ZERO,im.get_size()),Vector2i(0,3072))
            continue
        if name == "plate/atmosphere":
            if im.get_size() != Vector2i(size.x,2048) or im.get_format() != Image.FORMAT_RGBA8:
                return ERR_FILE_CORRUPT
            sky.blit_rect(im,Rect2i(Vector2i.ZERO,im.get_size()),Vector2i(0,1024))
            continue
        var band := bands.find(name.trim_prefix("plate/"))
        if band >= 0:
            if im.get_width() != size.x or im.get_height() > 256:
                return ERR_FILE_CORRUPT
            sky_layers |= 1 << band
            im.convert(Image.FORMAT_RGBA8)
            sky.blit_rect(im, Rect2i(Vector2i.ZERO, im.get_size()), Vector2i(0, band * 256))
            continue
        var tex := ImageTexture.create_from_image(im)
        if name == "paint/%d" % pigments.size():
            if charts.has(pigments.size()):
                charts[pigments.size()]=im
            pigments.append(tex)
        elif name == "map/%d" % maps.size():
            maps.append(tex)
        elif name.begins_with("plate/"):
            plates[name.trim_prefix("plate/")] = tex
            if name == "plate/varnish":
                table=im
            if name == "plate/surface":
                surface = im
        else:
            return ERR_FILE_CORRUPT
    if keyed and sky_layers != 15:
        return ERR_FILE_CORRUPT
    plates["horizon"] = ImageTexture.create_from_image(sky)
    bank.close()
    if maps.size() != pigments.size() or not surface or surface.get_size() != size:
        return ERR_FILE_CORRUPT
    var details: Dictionary = scene.get("special", {})
    if details.has("prints") != (prints != null):
        return ERR_FILE_CORRUPT
    if prints:
        if not plates.has("base") or plates.base.get_size() != Vector2(size) or size.y + prints.get_height() > 8192:
            return ERR_FILE_CORRUPT
        var rows_of_prints = details.prints
        if not rows_of_prints is Array or rows_of_prints.is_empty() or rows_of_prints.size() > 12:
            return ERR_FILE_CORRUPT
        for row in rows_of_prints:
            if not row is Array or row.size() not in [8,10]:
                return ERR_FILE_CORRUPT
            for j in row.size():
                var n = row[j]
                if not (n is float or n is int) or not is_finite(n) or n < 0:
                    return ERR_FILE_CORRUPT
                if j < 7 and (n > 8192*8192 or int(n) != n):
                    return ERR_FILE_CORRUPT
                if j not in [0,1,4,8] and n == 0:
                    return ERR_FILE_CORRUPT
            if row.size()==10 and (row[8]>=row[7] or row[9]>row[7]):
                return ERR_FILE_CORRUPT
            if row[0]+row[2] > size.x or row[1]+row[3] > size.y:
                return ERR_FILE_CORRUPT
            if row[2]*row[5] > prints.get_width() or row[4]+row[3]*ceil(row[6]/float(row[5])) > prints.get_height():
                return ERR_FILE_CORRUPT
        # The soil buffer remains its native size for indirect light.
        # Direct light reads this longer sheet for moving microrelief.
        var earth := Image.create_empty(size.x,size.y+prints.get_height(),false,Image.FORMAT_RGBA8)
        var dry := (plates.base as Texture2D).get_image()
        dry.convert(Image.FORMAT_RGBA8)
        earth.blit_rect(dry,Rect2i(Vector2i.ZERO,size),Vector2i.ZERO)
        earth.blit_rect(prints,Rect2i(Vector2i.ZERO,prints.get_size()),Vector2i(0,size.y))
        etched = ImageTexture.create_from_image(earth)
    if details.has("surf") != (pattern != null):
        return ERR_FILE_CORRUPT
    if details.has("lens") != (lens != null) or (lens and not pattern):
        return ERR_FILE_CORRUPT
    if pattern:
        var area = details.surf
        if not area is Array or area.size() != 4:
            return ERR_FILE_CORRUPT
        for n in area:
            if not (n is float or n is int) or n < 0 or int(n) != n:
                return ERR_FILE_CORRUPT
        var region := Rect2i(int(area[0]),int(area[1]),int(area[2]),int(area[3]))
        if not Rect2i(Vector2i.ZERO,size).encloses(region) or pattern.get_size() != region.size * 2 or pattern.get_width() > size.x:
            return ERR_FILE_CORRUPT
        # The exposed surface stays at its native extent for water and fog.
        # Append raw wave data only to the lighting plate. No extra sampler.
        var combined := size.y + pattern.get_height()
        if lens:
            var grid = details.lens
            if not grid is Array or grid.size() != 5:
                return ERR_FILE_CORRUPT
            for j in 5:
                var n = grid[j]
                if not (n is float or n is int) or not is_finite(n) or n <= 0 or (j < 4 and int(n) != n):
                    return ERR_FILE_CORRUPT
            if int(grid[3]) % int(grid[2]) != 0:
                return ERR_FILE_CORRUPT
            if lens.get_width() != grid[0]*grid[2] or lens.get_width() > size.x or lens.get_height() != grid[1]*grid[3]/float(grid[2]):
                return ERR_FILE_CORRUPT
            lens_grid = Vector4(grid[0],grid[1],grid[2],grid[3])
            lens_period = float(grid[4])
            combined += lens.get_height()
        var sheet := Image.create_empty(size.x, combined, false, Image.FORMAT_RGBA8)
        var solid := surface.duplicate() as Image
        solid.convert(Image.FORMAT_RGBA8)
        sheet.blit_rect(solid,Rect2i(Vector2i.ZERO,size),Vector2i.ZERO)
        sheet.blit_rect(pattern,Rect2i(Vector2i.ZERO,pattern.get_size()),Vector2i(0,size.y))
        if lens:
            sheet.blit_rect(lens,Rect2i(Vector2i.ZERO,lens.get_size()),Vector2i(0,size.y + pattern.get_height()))
        shoal = ImageTexture.create_from_image(sheet)
        shoal_area = Vector4(area[0],area[1],area[2],area[3])
    for j in maps.size():
        if maps[j].get_size() != pigments[j].get_size():
            return ERR_FILE_CORRUPT
    var toned: Array = manifest.get("toned", [])
    if not toned.is_empty() and (not plates.has("varnish") or plates.varnish.get_width() != 1024):
        return ERR_FILE_CORRUPT
    for name in toned:
        if not manifest.clips.has(name):
            return ERR_FILE_CORRUPT
    for key in manifest.clips:
        var take := Strip.new()
        take.toned = toned.has(key)
        var needed := lit.has(key)
        if needed and (not take.toned or not table):
            return ERR_INVALID_DATA
        for row: Array in manifest.clips[key]:
            if row.size() != 8 or row[7] <= 0:
                return ERR_FILE_CORRUPT
            var c := Cel.new(row, take.duration)
            if c.page < 0 or c.page >= maps.size() or not c.source.has_area():
                return ERR_FILE_CORRUPT
            if not Rect2(Vector2.ZERO, maps[c.page].get_size()).encloses(c.source):
                return ERR_FILE_CORRUPT
            var area := Rect2(-c.pivot, c.source.size)
            take.bounds = area if take.frames.is_empty() else take.bounds.merge(area)
            if needed:
                c.wick=Wick.new()
                if c.wick.integrate(charts[c.page],table,Rect2i(c.source),c.pivot)!=OK:
                    return ERR_FILE_CORRUPT
            take.frames.append(c)
            take.ends.append(c.until)
            take.duration = c.until
        if take.frames.is_empty():
            return ERR_FILE_CORRUPT
        clips[key] = take
    for inst: Dictionary in scene.cast:
        if not clips.has(inst.k):
            return ERR_FILE_CORRUPT
    return OK
