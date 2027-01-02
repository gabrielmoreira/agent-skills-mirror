## Wet Pixels. Follow the lip of an indexed drawing in either direction.
## Red stores the receiving plane. Green is the weight of the light mark.
extends RefCounted

var drops: Array[Dictionary] = []
var falls: Array[Dictionary] = []
var field: Image
var texture: ImageTexture
var wet := false
var size: Vector2i
var active := 0

func lay_out(rows: Array, resolution: Vector2i) -> void:
    size = resolution
    field = Image.create_empty(size.x,size.y,false,Image.FORMAT_RG8)
    texture = ImageTexture.create_from_image(field)
    var rng := RandomNumberGenerator.new()
    rng.seed = 751317
    for row in rows:
        for knot in row.get("lips",[]):
            var point := Vector2(knot[0],knot[1])
            drops.append({"actor":row,"at":point,"slope":float(knot[2]),
                "period":rng.randf_range(.45,1.77),"phase":rng.randf_range(.0,7.),
                "weight":rng.randf(),"reach":rng.randf_range(.65,1.22)})
        for path in row.get("runoff",[]):
            var p := Vector2(path[0],path[1])
            var a := Vector2(path[2],path[3])-p
            var duration := sqrt(absf(a.y)/391.)
            falls.append({"actor":row,"at":p,"to":a,"length":duration,
                "period":duration+rng.randf_range(.19,1.33),"phase":rng.randf_range(.0,8.),
                "weight":rng.randf_range(.11,.97)})


func spark(point: Vector2,depth: float,amount: float) -> void:
    var x := roundi(point.x)
    var y := roundi(point.y)
    if x>=0 and x<size.x and y>=0 and y<size.y and amount>.001:
        field.set_pixel(x,y,Color(depth,clampf(amount,0.,1.),0.,1.))
        active += 1


func bead(at: Vector2,dx: float,kick: float,age: float,line: float,depth: float,gain: float) -> void:
    var flight := 2.*kick/line
    if age<0. or age>flight:
        return
    var y := age*(.5*line*age-kick)
    var p := at+Vector2(age*dx,y)
    spark(p,depth,gain*(1.-.52*age/flight))
    if age<.016:
        spark(p+Vector2.DOWN,depth,gain*.68)


func cast(seconds: float, wind: float, rain: float, hail: float, film: float) -> void:
    active = 0
    var rate := maxf(rain,hail)
    if rate<.01 and film<.065 and not wet:
        return
    field.fill(Color.BLACK)
    wet = rate>=.01 or film>=.065
    var gravity := 723.
    if wet and rate>.01:
        for drop in drops:
            var age := fposmod(seconds+drop.phase,drop.period)-.107
            if age>.33 or rate+.07<drop.weight:
                continue
            var row: Dictionary = drop.actor
            var side := -1. if row.flip else 1.
            var p: Vector2 = row.at+drop.at.rotated(row.pitch)*Vector2(side,1.)
            var plane := float(row.depth)
            var gain: float = clampf((rate+.07-drop.weight)*7.,0.,1.)*(.44+.43*plane)*drop.reach
            if age < 0:
                if drop.weight>.54:
                    var v := Vector2(wind*.337,1.)*(217.+213.*plane)
                    var dist := clampf(1.+age*9.34,0.,1.)
                    for j in 4:
                        spark(p+(age-j*.0023)*v,plane,gain*dist*(.68-j*.141))
                continue
            if age<.047:
                spark(p,plane,gain*(1.1-age*14.))
                spark(p+Vector2.RIGHT,plane,gain*.45)
            var bias: float = 23.*wind*plane+side*drop.slope*34.
            var launch: float = (48.+hail*29.)*drop.reach*(.35+.65*plane)
            bead(p,bias-26.,launch,age,gravity,plane,gain)
            bead(p,bias+24.,launch*.72,age-.016,gravity,plane,gain*.71)
            if hail>.12:
                var bounce: float = age-2.*launch/gravity
                bead(p+Vector2(bias-26.,0.)*(age-bounce),(bias-26.)*.73,launch*.61,bounce,gravity,plane,gain*hail)
    if wet and film>.065:
        for route in falls:
            var u: float = fposmod(seconds+route.phase,route.period)/route.length
            var row: Dictionary = route.actor
            var depth := float(row.depth)
            var p: Vector2 = row.at+route.at
            var reach: Vector2 = route.to+Vector2(wind*4.,0.)
            var gain: float = smoothstep(float(route.weight)*.86,float(route.weight)+.12,film)*(.35+.56*depth)
            if u<1.:
                var top := p+reach*Vector2(u,u*u)
                for j in range(1+roundi(5.*u)):
                    spark(top-Vector2(0.,j),depth,gain*(1.-j/(2.+5.*u)))
            elif u<1.43:
                bead(p+reach,33.,57.,(u-1.)*route.length,gravity,depth,gain)
                bead(p+reach,-23.,37.,(u-1.)*route.length,gravity,depth,gain)
            elif route.period-u*route.length<.23:
                spark(p,depth,gain*.92)
    texture.update(field)
