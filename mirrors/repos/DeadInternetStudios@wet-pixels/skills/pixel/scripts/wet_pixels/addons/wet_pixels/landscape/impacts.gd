## Index an entire shower once and resolve only the impacts born during
## this simulation step. Several contacts can share the same millisecond.
extends RefCounted

var times := PackedFloat64Array()
var spots := PackedVector2Array()
var kicks := PackedFloat32Array()
var period := 0.0
const EPS := 1.e-9


func index(events: Array, duration: float) -> void:
    times.clear()
    spots.clear()
    kicks.clear()
    period = duration
    if period <= 0.:
        return
    var items: Array = []
    for i in events.size():
        var time := fposmod(float(events[i][0]) * .001, period)
        if time >= period - EPS:
            time = 0.
        items.append([time,i])
    items.sort_custom(func(a: Array, b: Array) -> bool:
        return a[0] < b[0] or (a[0] == b[0] and a[1] < b[1]))
    for pair: Array in items:
        var row: Array = events[pair[1]]
        times.append(pair[0])
        spots.append(Vector2(row[1],row[2]))
        kicks.append(row[3])


func deposit(first: int, last: int, offset: Vector2, water, start: float, swimmer) -> void:
    for i in range(first,last):
        var pivot: Vector2 = swimmer.water_phase(start+times[i]) if swimmer else offset
        water.impulse(pivot + spots[i],kicks[i])


func contact(previous: float, current: float, offset: Vector2, water, swimmer = null) -> void:
    if current <= previous or times.is_empty():
        return
    var a := fposmod(previous + EPS,period)
    var b := fposmod(current + EPS,period)
    # Half-open in time, (previous,current]. Compute endpoints from the
    # absolute tick separately, so a mark on a boundary fires exactly once.
    # A mobile pivot also bobs on its own clock. Pass elapsed time, not
    # wrapped time or the position at the last video frame.
    var start := floorf((current + EPS)/period) * period
    var first := times.bsearch(a,false)
    var last := times.bsearch(b,false)
    if current - previous >= period - EPS:
        deposit(last,times.size(),offset,water,start-period,swimmer)
        deposit(0,last,offset,water,start,swimmer)
    elif a > b:
        deposit(first,times.size(),offset,water,start-period,swimmer)
        deposit(0,last,offset,water,start,swimmer)
    else:
        deposit(first,last,offset,water,start,swimmer)
