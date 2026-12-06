---
name: weather-stations
description: Summarises a day of weather station temperature readings (input.json with readings of {station, hour, tempC}) into station-summary.csv with each station's high, low and number of readings. Use when asked to summarise, combine or report temperatures from several weather stations or sensors.
---

# Weather stations

Summarise the readings in `input.json`. Write exactly one file beside it, `station-summary.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Null readings are skipped.** A `tempC` of null is not a temperature (not 0) and does not count as a reading.
2. **Repeated hours:** when a station reports the same hour more than once, the report **later in the list replaces** the earlier one. Keep only that one; never count both.
3. Per station:
   - `high` is its warmest kept temperature and `low` its coldest.
   - `readings` is the number of distinct hours with a kept temperature.
4. **Silent stations:** a station whose readings were all null is still listed, with empty high and low and `0` readings.
5. **Order:**
   1. Highest `high` first.
   2. Stations with equal highs go in station-name order (not by their lows, not input order).
   3. Silent stations go last, by name.

## Output

`station-summary.csv` has the header `station,high,low,readings`. A silent station's row looks like `Avocet,,,0`. Temperatures can be negative (`-3`).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Go down the list. For each station, keep a little table of hour → temperature:
   - Skip null readings.
   - When an hour is already in the table, overwrite it.
2. For each station, read off the high, the low and the number of hours.
3. Sort and write the file.

Take care with negative numbers: −1 is warmer than −3.
