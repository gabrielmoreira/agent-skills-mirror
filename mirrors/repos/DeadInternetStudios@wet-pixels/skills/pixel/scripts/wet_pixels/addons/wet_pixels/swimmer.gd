extends Node3D
## A skinned swimmer from a right-facing, tightly trimmed side drawing.
## Local +X points to the nose, Y is up, and the length is one world unit.
## Use one instance per animal, sharing the baked ArrayMesh between copies.
## The drawing supplies both faces. Body depth tapers at the edge of the
## silhouette, leaving thin fins and the caudal fork distinct at every yaw.

const LINKS := 16
const MAX_GRID := 112
const U := [0, 1, 1, 0, 0]
const V := [0, 0, 1, 1, 0]
var spine := Skeleton3D.new()
var body := MeshInstance3D.new()


## Derive a rigging copy from a padded cel. Do not edit the artist's image.
## Ordinary pixel art keeps its original pitch. A larger creature is sampled
## at the carving grid, so the shell and its paint share identical edges.
## Return an empty Image if the drawing has no visible pixels.
static func cutout(source: Image) -> Image:
    if source == null or source.is_empty():
        return Image.new()
    var box := source.get_used_rect()
    if not box.has_area():
        return Image.new()
    var ink := source.get_region(box)
    var dim := maxi(box.size.x, box.size.y)
    if dim > MAX_GRID:
        var scaled := Vector2(box.size) * float(MAX_GRID) / dim
        ink.resize(maxi(1, roundi(scaled.x)), maxi(1, roundi(scaled.y)), Image.INTERPOLATE_NEAREST)
        # Keep thin rays and fin tips hit by no sample centre. Search only
        # empty cells. This also handles a one-pixel appendage at the snout.
        for y in ink.get_height():
            for x in ink.get_width():
                if ink.get_pixel(x, y).a >= 0.5:
                    continue
                var east := floori((x + 1.0) * box.size.x / ink.get_width())
                var south := floori((y + 1.0) * box.size.y / ink.get_height())
                var chip := Color.TRANSPARENT
                for j in range(floori(float(y) * box.size.y / ink.get_height()), south):
                    for i in range(floori(float(x) * box.size.x / ink.get_width()), east):
                        var sample := source.get_pixel(box.position.x + i, box.position.y + j)
                        if sample.a > chip.a:
                            chip = sample
                if chip.a > 0.0:
                    ink.set_pixel(x, y, chip)
    # A translucent study can still be posed. Key the silhouette relative
    # to its peak alpha only when the whole subject is below the cutoff.
    var peak := 0.0
    for y in ink.get_height():
        for x in ink.get_width():
            peak = maxf(peak, ink.get_pixel(x, y).a)
        if peak >= 0.5:
            return ink
    if peak > 0.0:
        for y in ink.get_height():
            for x in ink.get_width():
                var chip := ink.get_pixel(x, y)
                chip.a = roundf(chip.a / peak)
                ink.set_pixel(x, y, chip)
    return ink


## In local rig space at rest, get a point on the tip of the head. Pick the
## middle of the foremost uninterrupted run so a fork or transparent gap
## between the jaws doesn't become the point under load.
static func snout(ink: Image) -> Vector3:
    var w := ink.get_width()
    var h := ink.get_height()
    for x in range(w - 1, -1, -1):
        var length := 0
        var span := 0
        var row := 0.0
        for y in h:
            length = length + 1 if ink.get_pixel(x, y).a >= 0.5 else 0
            if length > span:
                span = length
                row = (y + 1.0) - 0.5 * length
        if span > 0:
            return Vector3((x + 0.5) / w - 0.5, (h * 0.5 - row) / w, 0.0)
    return Vector3.ZERO


## Convert the centre of an artist's pixel in the untrimmed source to the
## rest space of cutout(source). Pixel coordinates are zero based.
static func pin(source: Image, pixel: Vector2) -> Vector3:
    var rect := source.get_used_rect()
    if not rect.has_area():
        return Vector3.ZERO
    var p := (pixel - Vector2(rect.position) + Vector2(0.5, 0.5)) / Vector2(rect.size)
    var scale := minf(1.0, float(MAX_GRID) / maxi(rect.size.x, rect.size.y))
    var w := maxi(1, roundi(rect.size.x * scale))
    var h := maxi(1, roundi(rect.size.y * scale))
    return Vector3(p.x - 0.5, (0.5 - p.y) * h / w, 0.0)


## Follow an attachment through the same linear blend as the skin. Return
## a local point so it can also be used to position a creature by that pin.
func follow(point: Vector3) -> Vector3:
    var station := clampf((0.5 - point.x) * LINKS, 0.0, float(LINKS))
    var bone := mini(LINKS - 1, floori(station))
    var start := point - Vector3.RIGHT * (0.5 - float(bone) / LINKS)
    var end := start + Vector3.RIGHT / LINKS
    var a := spine.get_bone_global_pose(bone) * start
    var b := spine.get_bone_global_pose(bone + 1) * end
    return a.lerp(b, station - bone)


static func _distance(pic: Image, w: int, h: int) -> PackedFloat32Array:
    var stride := w + 2
    var d := PackedFloat32Array()
    d.resize(stride * (h + 2))
    for y in h:
        for x in w:
            if pic.get_pixel(x, y).a < 0.5:
                continue
            var k := (y + 1) * stride + x + 1
            d[k] = minf(1.0 + minf(d[k - 1], d[k - stride]),
                1.4142 + minf(d[k - stride - 1], d[k - stride + 1]))
    for y in range(h, 0, -1):
        for x in range(w, 0, -1):
            var k := y * stride + x
            var next := minf(1.0 + minf(d[k + 1], d[k + stride]),
                1.4142 + minf(d[k + stride - 1], d[k + stride + 1]))
            d[k] = minf(d[k], next)
    return d


## Construct a closed, faceted shell. Every opaque pixel owns two pyramids
## meeting the neighboring pixels at the same four elevations. The two
## sides meet at the contour. Longitudinal weights sum to one per vertex.
static func carve(source: Image, girth: float = 0.64) -> ArrayMesh:
    assert(source != null and not source.is_empty() and girth > 0.0)
    var pic := source
    var dim := maxi(source.get_width(), source.get_height())
    if dim > MAX_GRID:
        pic = source.duplicate()
        var scaled := Vector2(pic.get_size()) * float(MAX_GRID) / dim
        pic.resize(maxi(1, roundi(scaled.x)), maxi(1, roundi(scaled.y)), Image.INTERPOLATE_NEAREST)
    var w := pic.get_width()
    var h := pic.get_height()
    var stride := w + 2
    var dist := _distance(pic, w, h)
    var verts := PackedVector3Array()
    var uvs := PackedVector2Array()
    var norms := PackedVector3Array()
    var bones := PackedInt32Array()
    var weights := PackedFloat32Array()
    var faces := PackedInt32Array()
    var pitch := 1.0 / w
    var radius := 0.0
    for value in dist:
        radius = maxf(radius, value)
    var size := Vector2(w, h)
    for side in [1.0, -1.0]:
        var grid := PackedInt32Array()
        grid.resize(stride * (h + 2))
        grid.fill(-1)
        for y in h:
            for x in w:
                var k := (y + 1) * stride + x + 1
                if dist[k] < 0.5:
                    continue
                var ring := PackedInt32Array()
                for m in 5:
                    var j: int = k + U[m] + V[m] * stride
                    var center := m == 4
                    if not center and grid[j] >= 0:
                        ring.append(grid[j])
                        continue
                    var px := Vector2(x, y) + (Vector2(0.5, 0.5) if center else Vector2(U[m], V[m]))
                    var t := px / size
                    var d: float
                    var gx: float
                    var gy: float
                    if center:
                        d = dist[k] - 0.5
                        gx = 0.5 * (dist[k + 1] - dist[k - 1])
                        gy = 0.5 * (dist[k + stride] - dist[k - stride])
                    else:
                        grid[j] = verts.size()
                        var nw := dist[j - stride - 1]
                        var ne := dist[j - stride]
                        var sw := dist[j - 1]
                        var se := dist[j]
                        d = minf(minf(nw, ne), minf(sw, se))
                        gx = 0.5 * (ne + se - nw - sw)
                        gy = 0.5 * (se + sw - nw - ne)
                    var thick := girth * sqrt(maxf(0.0, d * (2.0 * radius - d)))
                    # Cap the thickness of filamentary fins.
                    thick = minf(thick, d * 1.6)
                    ring.append(verts.size())
                    verts.append(Vector3(t.x - 0.5, (h * 0.5 - px.y) * pitch, thick * side * pitch))
                    norms.append(Vector3(-gx, gy, side * (0.32 + d / radius)).normalized())
                    uvs.append(t)
                    var station := (1.0 - t.x) * LINKS
                    var index := mini(LINKS - 1, floori(station))
                    var f := station - index
                    bones.append_array(PackedInt32Array([index, index + 1, 0, 0]))
                    weights.append_array(PackedFloat32Array([1.0 - f, f, 0.0, 0.0]))
                for n in 4:
                    faces.append(ring[4])
                    faces.append(ring[n])
                    faces.append(ring[posmod(n + (1 if side > 0.0 else -1), 4)])
    var result := ArrayMesh.new()
    if not verts.is_empty():
        var data := []
        data.resize(Mesh.ARRAY_MAX)
        data[Mesh.ARRAY_VERTEX] = verts
        data[Mesh.ARRAY_NORMAL] = norms
        data[Mesh.ARRAY_TEX_UV] = uvs
        data[Mesh.ARRAY_BONES] = bones
        data[Mesh.ARRAY_WEIGHTS] = weights
        data[Mesh.ARRAY_INDEX] = faces
        result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, data)
    return result


func rig(shell: ArrayMesh, material: Material) -> void:
    assert(shell != null and shell.get_surface_count() == 1 and spine.get_parent() == null)
    add_child(spine)
    for i in LINKS + 1:
        spine.add_bone("station_%02d" % i)
        if i > 0:
            spine.set_bone_parent(i, i - 1)
        var at := Vector3.RIGHT * (0.5 if i == 0 else -1.0 / LINKS)
        spine.set_bone_rest(i, Transform3D(Basis.IDENTITY, at))
    spine.reset_bone_poses()
    body.mesh = shell
    body.material_override = material
    body.skin = spine.create_skin_from_rest_transforms()
    body.skeleton = NodePath("..")
    body.extra_cull_margin = 0.5
    spine.add_child(body)


## The first quarter is a rigid head. Send a travelling beat from the
## shoulder down the chain, adding a separate sustained bend through turns.
## Phase is measured in beats. Amplitudes are angles in radians.
func pose(phase: float, yaw: float = 0.76, pitch: float = 0.16, turn: float = 0.0) -> void:
    var parent := Quaternion.IDENTITY
    for i in range(4, LINKS + 1):
        var f := float(i - 3) / (LINKS - 3)
        var a := TAU * (phase - f * 0.84)
        var envelope := pow(f, 1.5)
        var twist := Quaternion(Vector3.UP, envelope * sin(a) * yaw + f * turn)
        var lift := Quaternion(Vector3.BACK, -envelope * cos(a) * pitch)
        var current := twist * lift
        spine.set_bone_pose_rotation(i, parent.inverse() * current)
        parent = current
