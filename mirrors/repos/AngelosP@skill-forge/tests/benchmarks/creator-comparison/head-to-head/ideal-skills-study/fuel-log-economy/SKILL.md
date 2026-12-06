---
name: fuel-log-economy
description: Works out fuel economy from a vehicle's fill-up log (input.json with fills of date, odometer, litres, full) and writes fuel-economy.csv with km and litres per full-tank stretch. Use when asked for fuel economy or kilometres per litre from a fuel logbook.
---

# Fuel log economy

Read `input.json` and write exactly one file beside it, `fuel-economy.csv`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules

1. The log opens with a full tank. A **stretch** runs from one full fill-up (`full` true) to the next full fill-up.
2. Partial fill-ups (`full` false) do **not** end a stretch.
3. A stretch's **litres** = the litres of every partial fill-up inside it **plus** the litres of the full fill-up that closes it. The litres of the full fill-up that opens it do not count.
4. Fill-ups after the final full fill-up are **not** reported.
5. **km** = closing odometer − opening odometer. **km_per_litre** = km ÷ litres, dropping any fraction (13.75 → 13).

## fuel-economy.csv

Header `from_km,to_km,km,litres,km_per_litre`, one row per complete stretch, in log order. `from_km` and `to_km` are the opening and closing odometer readings.

## Steps

1. Mark the full fill-ups. Each pair of neighbouring full fill-ups is one stretch.
2. For each stretch add the partial litres between them and the closing full fill-up's litres.
3. Divide and drop the fraction; check by multiplying back (13 × 36 = 468 ≤ 495 < 504 = 14 × 36).
