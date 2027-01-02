## A painted panel remains stitched to its first rows. A narrow thread
## stays connected because adjacent rows can differ by at most one pixel.
extends RefCounted

var first: int
var count: int
var _settings: Dictionary
var _height: int
var _rows := PackedInt32Array()


func _init(spec: Dictionary, slot: int) -> void:
    _settings = spec.drape
    _height = spec.cell[1]
    first = slot
    # Five RGBA entries per extra row of the existing stage data texture.
    count = ceili(_height/20.)
    _rows.resize(count*20)


func bend(ms: int, breeze: float, moisture: float) -> void:
    var pin: int = _settings.pin
    var reach: int = _settings.reach
    var phase := floorf(ms / 60.) * .54
    var force := minf(1., absf(breeze)) * reach * (1.-float(_settings.wet_weight)*moisture)
    var prior := 0
    for row in range(pin,_height):
        var u := float(row-pin+1)/(_height-pin)
        var wave := .16*sin(phase-4.7*u)+.085*sin(phase*1.7-7.*u)
        var amount := floori(.5+force*u*(.78+.22*u+wave)+1.e-7)
        var goal := mini(reach,amount)*(-1 if breeze<0. else 1)
        prior = clampi(goal, prior-1, prior+1)
        _rows[row] = prior


func shift(row: int) -> int:
    return _rows[clampi(row,0,_height-1)]


func upload(table: Image) -> void:
    for row in count:
        for x in 5:
            var i := row*20+x*4
            table.set_pixel(x,first+row,Color(_rows[i],_rows[i+1],_rows[i+2],_rows[i+3]))
