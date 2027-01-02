## Weather presets set targets. Ground film drains gradually and thaw contributes water.
extends RefCounted

const WEATHER := ["Clear", "Breeze", "Overcast", "Rain", "Thunder", "River fog", "Snow", "Blizzard", "Hail", "Heat", "Sun shower"]
const MONTHS := ["Spring", "Summer", "Autumn", "Winter"]
# wind, cloud, mist / rainfall, flakes, residual water, settled snow
const SKY := [
    Vector3(0.31, 0.02, 0.0), Vector3(0.95, 0.15, 0.01), Vector3(-0.49, 0.76, 0.05),
    Vector3(0.57, 0.89, 0.13), Vector3(-1.22, 1.0, 0.20), Vector3(0.11, 0.48, 0.78),
    Vector3(0.35, 0.57, 0.18), Vector3(-1.17, 0.85, 0.42), Vector3(0.67, 0.87, 0.11),
    Vector3(0.09, 0.025, 0.036), Vector3(-0.23, 0.23, 0.025)]
const RAIN := [
    Vector4.ZERO, Vector4.ZERO, Vector4(0,0,0.12,0), Vector4(0.72,0,0.91,0),
    Vector4(1,0,1,0), Vector4(0,0,0.43,0), Vector4(0,0.71,0.13,0.94),
    Vector4(0,1,0.14,1), Vector4(0.46,0,0.88,0), Vector4.ZERO, Vector4(0.36,0,0.56,0)]
var forecast := 0
var month := 1
var air := Vector4(0.31, 0.02, 0.0, 0.0)
var wet := Vector4.ZERO
var season := Vector4.ZERO
var other := Vector4.ZERO
var elapsed := 0.0
# Signed displacement transports airborne matter. A governor smooths the unsigned
# flow for machinery. A retake at a fixed preset also has a closed-form solution.
var drift := 0.0
var work := 0.0
var spindle := 0.31
var clock := -1.0
var gust := 0.31


func transport(seconds: float) -> void:
    var dt := seconds - clock
    if clock < 0.0 or dt < 0.0 or dt > 1.0:
        drift = seconds * air.x
        work = seconds * absf(air.x)
        spindle = absf(air.x)
    elif dt > 0.0:
        drift += (air.x + gust) * 0.5 * dt
        var target := absf(air.x)
        var a := 1.0 - exp(-1.3 * dt)
        work += dt * target + (spindle - target) * a / 1.3
        spindle = lerpf(spindle, target, a)
    gust = air.x
    clock = seconds


func set_weather(index: int, snap := false) -> void:
    forecast = posmod(index, WEATHER.size())
    if snap:
        var target: Vector3 = SKY[forecast]
        air = Vector4(target.x, target.y, target.z, 0.0)
        clock = -1.0
        wet = RAIN[forecast]
        if month == 3:
            wet.w = maxf(wet.w, 0.88)
        other = extras()


func set_season(index: int, snap := false) -> void:
    month = posmod(index, MONTHS.size())
    if snap:
        season = month_weights()
        set_weather(forecast, true)


func month_weights() -> Vector4:
    var blend := Vector4.ZERO
    blend[month] = 1.0
    return blend


func extras() -> Vector4:
    return Vector4(float(forecast == 8), float(forecast == 9), float(forecast == 4), float(forecast == 10))


func advance(delta: float) -> void:
    elapsed += delta
    var upper: Vector3 = SKY[forecast]
    var target: Vector4 = RAIN[forecast]
    var k := 1.0 - exp(-delta * 1.26)
    air = air.lerp(Vector4(upper.x, upper.y, upper.z, 0.0), k)
    other = other.lerp(extras(), k)
    season = season.lerp(month_weights(), 1.0 - exp(-delta * 0.95))
    wet.x = lerpf(wet.x, target.x, k)
    wet.y = lerpf(wet.y, target.y, k)
    var ice := maxf(season.w * 0.88, target.w)
    var thaw := maxf(wet.w - ice, 0.0)
    wet.w = lerpf(wet.w, ice, 1.0 - exp(-delta * (0.25 if thaw > 0 else 0.36)))
    var puddles := maxf(target.z, thaw * 0.92)
    wet.z = lerpf(wet.z, puddles, 1.0 - exp(-delta * (0.53 if puddles > wet.z else 0.075)))


const FLASH_PERIOD := 11.6
const FLASH_FIRST := 4.9


func leader(seconds: float) -> int:
    return floori((seconds-FLASH_FIRST+.26)/FLASH_PERIOD)


func since_discharge(seconds: float) -> float:
    return seconds-FLASH_FIRST-leader(seconds)*FLASH_PERIOD


func sample(seconds: float) -> Vector4:
    var live := air
    # One soft distant discharge, followed by a smaller afterglow.
    var phase := since_discharge(seconds)
    var flare := exp(-absf(phase) * (4.7 if phase > 0 else 31.))
    flare += 0.21 * exp(-absf(phase - 0.41) * 9.0)
    live.w = flare * other.z
    return live
