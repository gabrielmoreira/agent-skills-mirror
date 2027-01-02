## Fit a rolling waterplane to weighted stations along a hull.
## The two incoming fronts share their phase with surf.gdshaderinc. The
## art, its reflected image and every wick use the same instantaneous fit.
extends RefCounted

const Surface = preload("water.gd")
const Pose = preload("blocking.gd")
var origin: Vector2
var stations: Array
var center := 0.
var total := 0.
var inertia := 0.
var offset := Vector2.ZERO
var angle := 0.
var basis := Transform2D.IDENTITY
var drive := .0

func configure(spec: Dictionary) -> Error:
    origin = Vector2(spec.at[0],spec.at[1])
    stations = spec.stations
    if stations.size() < 2:
        return ERR_INVALID_DATA
    for pt in stations:
        if pt.size()!=8 or pt[2]<=.0:
            return ERR_INVALID_DATA
        total += float(pt[2])
        center += (float(pt[0])-origin.x)*float(pt[2])
    center /= total
    for pt in stations:
        var dx := float(pt[0])-origin.x-center
        inertia += float(pt[2])*dx*dx
    if inertia <= .0:
        return ERR_INVALID_DATA
    return OK

static func height(point: Array, t: float) -> float:
    var a := t-float(point[3])
    var b := t-float(point[4])
    var r := float(point[5])
    var g := float(point[6])
    var swell := sin(a*.486+1.6*r)*.68+cos(b*.693)*.32
    var comb := b*2.88+r*1.68+g*.62
    var crest := a*1.785+swell*.56+r*1.65+g*.66+.35*sin(comb)+.07
    return (.83*cos(crest)+.17*cos(comb))*(1.+swell*.27+.43*float(point[7]))

func advance(t: float, surface: Surface, gust: float, storm: float, still: bool) -> void:
    if still:
        offset=Vector2.ZERO
        basis=Transform2D.IDENTITY
        angle=0.
        drive=0.
        return
    var rise := 0.
    var moment := 0.
    var breadth := 0.
    for pt in stations:
        var place := Vector2(pt[0],pt[1])
        var dx := place.x-origin.x-center
        # Hull inertia suppresses short waves. Local disturbances still
        # rock the boat independently at the forward and after stations.
        var now := height(pt,t-.144)
        var smooth := .65*now+.25*height(pt,t-.351)+.1*height(pt,t-.58)
        var displacement := -(2.72+3.98*storm)*smooth-2.44*surface.height_at(place)
        rise += displacement*float(pt[2])
        moment += displacement*dx*float(pt[2])
        breadth += float(pt[2])*height(pt,t-1.07)
    var incline := moment/inertia
    var z := rise/total-center*incline
    var drift := -2.*gust+1.86*breadth/total
    angle=clampf(atan(incline)+gust*.008,-.064,.064)
    offset=Vector2(drift,z).round()
    basis=Transform2D(angle,Vector2.ZERO)
    drive=clampf(1.37*gust-.024*z,-1.,1.)

func move(point: Vector2) -> Vector2:
    return origin+offset+(basis*(point-origin)).round()

func tether(pin: Vector2, gain: float) -> Vector2:
    var rotated := pin.lerp(origin+offset+basis*(pin-origin),gain)
    return rotated.round()

func carry(actor: Pose) -> void:
    # A single binding follows an arbitrary share of the deck transform.
    # With two attachments, fit the drawn line to both sockets in the
    # current swell. The arc, knots and highlights all keep their places.
    var old := actor.point
    var place := move(old)
    var turn := angle
    var gain := 1.
    if actor.record.has("castoff"):
        var row: Array=actor.record.castoff[actor.cue_index]
        if row.size()==1:
            turn=angle*float(row[0])
            place=tether(old,row[0])
        else:
            var a := Vector2(row[1],row[2])
            var b := Vector2(row[4],row[5])
            var x := tether(a+old,row[0])
            var y := tether(b+old,row[3])
            if x!=y and a!=b:
                turn=(b-a).angle_to(y-x)
                gain=(y-x).length()/(b-a).length()
                place=x-a.rotated(turn)*gain
            else:
                turn=0.
                place=x-a
    actor.depth += place.y-old.y
    actor.point = place.round()
    actor.roll = turn
    actor.stretch = gain
    actor.lamp_offset = (actor.lamp_offset.rotated(turn)*gain).round()

func displace(t: float, n: int, surface: Surface) -> void:
    # Feed the pressure variation back into the surface, even on a seek.
    for j in stations.size():
        if (j+n)%3!=0:
            continue
        var pt: Array=stations[j]
        var dv := height(pt,t)-height(pt,t-.113)
        surface.impulse(Vector2(pt[0],pt[1]),.41*dv)
