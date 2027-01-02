## A rain-fed brush. Its palette is an ordinary sixteen-cel strip with
## artist-painted lenses. A single time base drives the downhill stroke,
## delayed discharge, the flight from each lip and contact with the pool.
extends RefCounted

const Water = preload("water.gd")
const HZ := 60.0

class Track:
    var period: float
    var offset: float
    var threshold: float
    var times := PackedFloat64Array()
    var points := PackedVector2Array()

    func _init(row: Array) -> void:
        period = row[0]
        offset = row[1]
        threshold = row[2]
        for j in range(3,row.size(),3):
            times.append(row[j])
            points.append(Vector2(row[j+1],row[j+2]))

    func sample(t: float) -> Vector2:
        if t <= 0.:
            return points[0]
        if t >= times[-1]:
            return points[-1]
        var j := times.bsearch(t)
        var u := (t - times[j-1]) / (times[j] - times[j-1])
        return points[j-1].lerp(points[j],u)


class Jet:
    var lip: Vector2
    var vx: float
    var vy: float
    var gravity: float
    var line: float
    var diameter: float
    var lag: float
    var span: float

    func _init(row: Array) -> void:
        lip = Vector2(row[0],row[1])
        vx = row[2]
        vy = row[3]
        gravity = row[4]
        line = row[5]
        diameter = row[6]
        lag = row[7]
        span = (sqrt(vy*vy+2.*gravity*(line-lip.y))-vy)/gravity

    func speed(t: float, head: float) -> float:
        var w := 1. + .031*sin(t*9.17) + .022*sin(t*18.6+lip.x)
        return vx*w*(.34+.66*sqrt(head))

    func point(at: float, age: float, head: float) -> Vector2:
        return lip + Vector2(speed(at-age,head),vy+.5*gravity*age)*age


var tracks: Array[Track] = []
var outlets: Array[Jet] = []
var ladder: Array
var sling: RefCounted
var world: Vector2
var dabs := PackedVector3Array()
var frame_bounds: Rect2
var kernel := PackedInt32Array()
# Supply history in x and the measured catchment response in y. Index
# by absolute tick so a low display frame rate cannot change flight time.
var history := PackedVector2Array()
var last_tick := -1
var dry_ticks := 0

func _init(spec: Dictionary, root: Vector2) -> void:
    world = root
    ladder = spec.get("ladder",[])
    for row in spec.get("tracks",[]):
        tracks.append(Track.new(row))
    var delay := 2.0
    for row in spec.get("outlets",[]):
        var jet := Jet.new(row)
        delay = maxf(delay,jet.span+jet.lag+1.6)
        outlets.append(jet)
    for seconds in spec.get("kernel",[0.]):
        kernel.append(roundi(seconds*HZ))
    for path in tracks:
        delay = maxf(delay,path.times[-1]+.5)
    history.resize(ceili(delay*HZ)+kernel[-1]+4)


func feed(t: float, wet: float, reset: bool) -> void:
    var tick := floori(t*HZ+1.e-7)
    var n := history.size()
    if reset or last_tick<0 or tick<last_tick or tick-last_tick>=n:
        history.fill(Vector2(wet,wet))
        last_tick = tick
        dry_ticks = n if wet<=.0001 else 0
        return
    if tick == last_tick:
        return
    var prior := history[posmod(last_tick,n)].x
    for i in range(last_tick+1,tick+1):
        var value := lerpf(prior,wet,float(i-last_tick)/(tick-last_tick))
        history[posmod(i,n)] = Vector2(value,0.)
        var total := 0.
        for shift in kernel:
            total += history[posmod(i-shift,n)].x
        var arriving := total/kernel.size()
        # A small hold-up in the channel smooths the individual samples.
        var runoff := lerpf(history[posmod(i-1,n)].y,arriving,.087)
        history[posmod(i,n)] = Vector2(value,runoff)
        dry_ticks = mini(n,dry_ticks+1) if value<=.0001 else 0
    last_tick = tick


func rainfall(t: float) -> Vector2:
    var slot := t*HZ
    var tick := floori(slot)
    var n := history.size()
    if tick>=last_tick:
        return history[posmod(last_tick,n)]
    var a := history[posmod(tick,n)]
    var b := history[posmod(tick+1,n)]
    return a.lerp(b,slot-tick)


func mark(p: Vector2, width: int, shine: int) -> void:
    var index := clampi(shine,0,3) if width<=1 else 4+3*(mini(5,width)-2)+clampi(shine,0,2)
    var at := p.round()
    dabs.append(Vector3(at.x,at.y,index))
    frame_bounds = frame_bounds.expand(at)


func roll(t: float) -> void:
    for i in tracks.size():
        var path: Track = tracks[i]
        var age := fposmod(t+path.offset,path.period)
        if age > path.times[-1] or rainfall(t-age).x<path.threshold:
            continue
        var tail := .041+.009*(i%5)
        var q := path.sample(age)
        var pulse := sin(16.1*age+i*3.13)+.52*cos(21.3*age+i*.68)
        var a := path.sample(age-tail)
        var length := clampi(ceili(q.distance_to(a)),1,11)
        for j in length:
            mark(a.lerp(q,float(j)/length),1,0 if j*2<length else (2 if pulse>.55 else 1))
        mark(q,1,1+int(pulse>-.28)+int(pulse>.82 and i%2==0))
        if age<.049 and i%4==0:
            mark(q+Vector2(1.,-2.),1,2)

func link(t: float) -> void:
    var j: int = sling.strip.frames.find(sling.cel)
    var cups: Array = ladder[maxi(0,j)]
    for i in range(0,cups.size(),2):
        var point := Vector2(cups[i],cups[i+1])
        var lag := .176*i
        var amount := rainfall(t-lag).y
        if amount>.05:
            # Glint in the hollow and over the rolled lip.
            for x in range(-3,4):
                mark(point+Vector2(x,-2.),1,2 if sin(17.*t+x*1.1+i)>.54 else 0)
            var spark := floori((t+4.3*i)*8.)
            var age := fposmod(t+4.3*i,.125)
            if amount>.56 and spark%3!=0:
                var sign0 := 1. if spark%2==0 else -1.
                mark(point+Vector2((2.+39.*age)*sign0,-2.-age*(116.-892.*age)),1,2)
        if i+2 >= cups.size():
            break
        var next := Vector2(cups[i+2],cups[i+3])
        var drop := next.y-point.y-8.
        for h in range(0,ceili(drop)+1):
            # Leave each bowl through the underside. A little of the
            # water runs along the links. The rest falls in front.
            var flight := (sqrt(26.*26.+1160.*h)-26.)/580.
            var born := t-lag-.112-flight
            var supply := rainfall(born).y
            var surge := sin(38.1*born-3.1*i)+.47*sin(93.7*born)
            if supply<.036 or surge<1.46-3.41*supply:
                continue
            var u := float(h)/drop
            var jitter := .61*sin(31.*born-i)*sin(u*PI)
            var x := lerpf(point.x,next.x,u)+jitter
            var p := Vector2(x,point.y+6.+h)
            var size0 := 1 + int(supply+.24*surge-.46*u>.66)
            mark(p,size0,(2 if surge>1.17 else int(surge>.32)) if size0>1 else (3 if surge>1.19 else 1))
            if surge>.75 and supply>.54:
                mark(p+Vector2(1.63+sin(u*3.),0.),1,1+int(surge>1.03))


# At low pressure the filament separates into beads. Evaluate the opening at
# launch time everywhere, including under the splashes, not at display time.
static func width_at(jet: Jet, t: float, q: float, u: float) -> float:
    if q<.018:
        return 0.
    var ripple := .73*sin(t*31.1+jet.lip.x)+.27*sin(t*74.5+jet.lip.y)+.22*cos(t*117.)
    var seam := .265 if jet.diameter<3. else .0
    if ripple < 1.03-3.49*q + seam+.32*u:
        return 0.
    var tension := 1. + (.15+.14*u)*ripple
    return maxf(.77,jet.diameter*sqrt(q/(1.+1.72*u))*tension)


func stream(jet: Jet, t: float) -> void:
    var steps := ceili((absf(jet.vx)*1.12+maxf(absf(jet.vy),absf(jet.vy+jet.gravity*jet.span)))*jet.span)
    var previous := Vector2(INF,INF)
    for i in range(steps,-1,-1):
        var u := float(i)/steps
        var age := jet.span*u
        var birth := t-age
        var q := rainfall(birth-jet.lag).y
        var width := width_at(jet,birth,q,u)
        if width<=.0:
            previous=Vector2(INF,INF)
            continue
        var point := jet.point(t,age,q)
        var line := point.round()
        if previous==line:
            continue
        previous = line
        var wave := sin(35.5*birth+.7)+.33*cos(69.7*birth-jet.lip.x)+.27*sin(121.*birth)
        var tone := int(wave>-.18)+int(wave>1.14)
        var w := roundi(width)
        mark(point,w,tone+int(w<2))
        if wave>.728:
            var offset := Vector2(0.,-.5*width).rotated(Vector2(jet.vx,jet.vy+age*jet.gravity).angle())
            if offset.y>.0:
                offset = -offset
            mark(point+offset,1,2+int(wave>1.26))
    # Travelling satellites peel off where the stream has narrowed.
    for j in 9:
        var age := fposmod(t+.052*j,jet.span+.15)
        if age<.096 or age>=jet.span:
            continue
        var birth := t-age
        var q := rainfall(birth-jet.lag).y
        var width := width_at(jet,birth,q,age/jet.span)
        if width<1.6:
            continue
        var offset := age*(12.+5.*cos(j*3.5))*(1. if j%2==0 else -1.)
        var p := jet.point(t,age,q)+Vector2(offset,0.)
        mark(p,1,1+j%3)
        if j%3==0:
            mark(p+Vector2(0.,-1.),1,1)


func froth(jet: Jet, t: float) -> void:
    var tempo := .095 if jet.diameter>=3. else .168
    var burst := floori(t/tempo)
    for n in range(burst-4,burst+1):
        var age := t-n*tempo
        var launch := n*tempo-jet.span
        var q := rainfall(launch-jet.lag).y
        var w := width_at(jet,launch,q,1.)
        if w<.5:
            continue
        var hit := jet.point(n*tempo,jet.span,q)
        var reach := sqrt(w/3.)
        # A broken ellipse expands from each landing and leaves a small
        # clear space in front of the upper lip of the next one.
        if age<.38:
            var r := (1.-exp(-3.23*age))*25.*reach
            var count := roundi(r*3.9)
            for k in count:
                var theta := float(k)*TAU/count
                var curl := sin(theta*3.0+2.7*n)+.62*cos(theta*7.+3.6*n)
                if curl<.11+3.46*age-1.08*reach:
                    continue
                var a := hit+Vector2.from_angle(theta)*r*Vector2(1.,.411)
                var pearl := curl>.87 and cos(theta*2.-.42)>.03 and age<.24
                mark(a,1,3 if pearl else (2 if age<.26 and curl>.13 else int(age<.34)))
        if age<.158:
            var count := maxi(2,roundi(2.4*w))
            for k in range(-count,count+1):
                var p := hit+Vector2(k*(.62+age*3.2),sin(k*1.73+.86*n)*1.46)
                var arc := sin((.5+.5*float(k)/count)*PI)
                p.y-=arc*age*(86.-476.*age)
                mark(p,2 if age<.078 else 1,1+int(arc>.42))
                if (k+n)%3==0:
                    mark(p-Vector2(0.,1.),1,3)
        if age>.33:
            continue
        for k in 7:
            var turn := n*.94+k*2.39
            var duration := reach*(.187+.119*cos(k*8.-1.613*n))
            if age>=duration:
                continue
            var u := age/duration
            var flight := Vector2(cos(turn),sin(turn)*.411)*(1.7+age*61.)*reach
            var height := .5*788.*age*(duration-age)
            var landing := hit+flight-Vector2(0.,height)
            mark(landing,1,2+int(k%3!=1 or u<.48))
            if u<.34 and w>1.6:
                mark(landing+Vector2(0.,1.),2,1+int(k%3==0))


func contact(t: float, pool: Water) -> void:
    for jet in outlets:
        var birth := t-jet.span
        var q := rainfall(birth-jet.lag).y
        var w := width_at(jet,birth,q,1.)
        if w<=.0:
            continue
        var at := world+jet.point(t,jet.span,q)
        var impulse := (.138+.078*sin(birth*27.))*w
        pool.impulse(at,-impulse)
        pool.impulse(at+Vector2(2.4*signf(jet.vx),2.1),impulse*.64)


func expose(t: float) -> bool:
    dabs.clear()
    frame_bounds = Rect2()
    if dry_ticks>=history.size():
        return false
    roll(t)
    if not ladder.is_empty():
        link(t)
    for jet in outlets:
        stream(jet,t)
        froth(jet,t)
    if dabs.is_empty():
        return false
    frame_bounds = frame_bounds.grow(6.)
    frame_bounds.position+=world
    return true
