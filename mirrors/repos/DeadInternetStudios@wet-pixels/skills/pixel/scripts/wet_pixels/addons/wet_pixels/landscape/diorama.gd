## An orthographic stage for native paintings with independent wet contact rows.
## A unit of projected height is exactly a pixel at any depth. The material of
## a floor can therefore sample upright art at (x, 2 * waterline - y).
extends Node3D

var camera := Camera3D.new()
var size := Vector2.ZERO
var horizon := 0.0
var elevation := 0.0
var rise := 0.0
var run := 0.0
var focus := Vector3.ZERO


func configure(pixels: Vector2i, water_start: float, angle: float = 0.30) -> void:
    assert(pixels.x > 0 and pixels.y > 0 and water_start >= 0.0 and water_start < pixels.y)
    assert(angle > 0.01 and angle < PI * 0.49)
    size = Vector2(pixels)
    horizon = water_start
    elevation = angle
    rise = sin(elevation)
    run = cos(elevation)
    if camera.get_parent() == null:
        add_child(camera)
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.keep_aspect = Camera3D.KEEP_HEIGHT
    camera.size = size.y
    camera.near = 0.1
    camera.far = maxf(size.y / rise, size.y / run) * 5.0
    camera.current = true
    camera.rotation.x = -elevation
    focus = Vector3(size.x * 0.5, (horizon - size.y * 0.5) / run, 0)
    frame()


## A point on a vertical sheet planted at the given floor row.
func upright(pixel: Vector2, row: float) -> Vector3:
    return Vector3(pixel.x, (row - pixel.y) / run, (row - horizon) / rise)


## Project a stage-local point back onto native pixels. This inverse also
## follows frame() when the camera tracks an object.
func pixel(world: Vector3) -> Vector2:
    var local := camera.transform.affine_inverse() * world
    return Vector2(local.x, -local.y) + size * 0.5


## A point in the water plane.
func floor_point(pixel: Vector2) -> Vector3:
    return upright(pixel, pixel.y)


## Shift the eye parallel to the stage without changing its projection.
func frame(offset: Vector2 = Vector2.ZERO) -> void:
    camera.position = focus + camera.basis.z * camera.far * 0.5
    camera.position += camera.basis.x * offset.x - camera.basis.y * offset.y


func paper(row: float, mat: Material) -> MeshInstance3D:
    var mesh := QuadMesh.new()
    mesh.size = Vector2(size.x, size.y / run)
    return _place(mesh, upright(size * 0.5, row), mat)


func floor_sheet(mat: Material) -> MeshInstance3D:
    var mesh := PlaneMesh.new()
    mesh.size = Vector2(size.x, (size.y - horizon) / rise)
    return _place(mesh, floor_point(Vector2(size.x, size.y + horizon) * 0.5), mat)


func _place(mesh: PrimitiveMesh, center: Vector3, mat: Material) -> MeshInstance3D:
    var instance := MeshInstance3D.new()
    mesh.material = mat
    instance.mesh = mesh
    instance.position = center
    add_child(instance)
    return instance
