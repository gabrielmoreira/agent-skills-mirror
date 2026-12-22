"""Scoring examples in race, echo, wish order."""

import math

import numpy as np


def score(mix, j):
    music = mix.music
    tone, note, fx = mix.tone, mix.note, mix.mark
    # Individual motifs, beat subdivisions and call-and-response gaps.
    dt = [0.316, 0.43, 0.425][j]
    roots = [[50, 55, 45, 50, 47, 52, 45, 50], [45, 50, 52, 45, 41, 52], [48, 43, 45, 41, 43, 48]][j]
    for i in range(int(19.65 / dt)):
        t = 0.06 + i * dt
        root = roots[(i // 8) % len(roots)]
        if j == 0 and (3 < t < 5.8 or 11.2 < t < 13.97):
            continue
        if j == 1 and (4 < t < 7.7 or 10 < t < 13.4 or 15 < t < 17.6):
            continue
        if j == 2 and 6.7 < t < 8.5:
            continue
        if i % 4 == 0:
            note(t, root - 12, 0.049, dt * 2.2, "bass")
        seq = [
            [12, 19, 24, 16, 19, 12, 26, 24],
            [12, 19, 24, 28, 27, 19, 24, 19],
            [24, 19, 28, 31, 35, 31, 28, 19],
        ][j]
        if j != 0 or i % 8 != 1:
            note(t, root + seq[i % 8], 0.029, dt * (1.45 if not j else 2.7), "ping", 0.46 * math.sin(i))
        if j == 2 and not i % 4:
            note(t, root + 7, 0.021, 1.8, "flute", -0.4)
        if j == 0 and i % 2:
            tone(t, 0.081, 4900, v=0.018, k="wind")
    tone(0, 20, [450, 1200, 780][j], v=[0.004, 0.019, 0.007][j], k="sea")
    if j == 0:
        for t in [0.43, 1.32, 2.57]:
            tone(t, 0.14, 355, 740, 0.06, "ping")
        for t in [3.23, 3.95, 4.6, 5.25]:
            fx(t, "start lamp")
            tone(t, 0.145 if t < 5 else 0.36, 680 if t < 5 else 1300, v=0.072, k="flute")
        for t, d, h, h2 in [(5, 1.7, 75, 345), (6.36, 2, 200, 530), (10.4, 2.2, 120, 304)]:
            tone(t, d, h, h2, 0.066, "car")
            tone(t, d, 2200, v=0.025, k="wind")
        fx(5.3, "motor")
        fx(9.1, "snail steps")
        for t in [8.97, 9.55, 10.03, 14.6, 15.16, 15.68, 16.21, 16.71, 17.28]:
            tone(t, 0.141, 486, 805, 0.067, "duck")
        fx(11.66, "red light")
        tone(11.66, 0.36, 850, 410, 0.086, "ping")
        fx(12.59, "brakes")
        tone(12.54, 0.87, 1150, 344, 0.073, "car")
        tone(12.52, 0.95, 5900, v=0.045, k="wind")
        for t in [13.27, 13.4]:
            tone(t, 0.25, 155, 59, 0.107, "bass")
        fx(17.98, "finish")
        end = 17.98
    elif j == 1:
        fx(0.42, "water")
        tone(0.17, 1, 4400, v=0.045, k="wind")
        for t, h in [
            (4.23, 770),
            (6.15, 410),
            (10.07, 770),
            (10.56, 770),
            (12.6, 375),
            (13.02, 370),
            (18.86, 182),
        ]:
            fx(t, "rubber squeeze" if h == 770 else "return call")
            d = 0.26 if h == 770 else 0.46 if h > 200 else 0.71
            tone(t, d, h, h * 0.66, 0.128, "duck", -0.38 if h == 770 else 0.45)
            tone(t + 0.16, d + 0.07, h * 0.98, h * 0.63, 0.024, "duck", 0.44)
        fx(14.12, "swell")
        tone(13.92, 3.93, 890, v=0.064, k="wind")
        tone(14, 3.86, 50, 88, 0.059, "car")
        tone(16.6, 1.64, 3500, v=0.043, k="wind")
        end = 17.64
    else:
        for t in [0.63, 1.12, 3.3, 4.05, 4.79, 10.7, 11.1, 15.65, 15.97]:
            tone(t, 0.17, 2200, 2900, 0.011, "flute", 0.8)
        fx(7.11, "blow")
        tone(6.97, 1.34, 4700, v=0.042, k="wind")
        tone(7.31, 4.73, 820, v=0.034, k="wind")
        for i in range(12):
            note(7.41 + 0.22 * i, 79 + [0, 4, 7, 9, 12][i % 5], 0.019, 0.75, "ping", -0.6 + 0.1 * i)
        fx(12.01, "seed lands")
        tone(11.98, 0.262, 540, 135, 0.068, "ping")
        fx(15.03, "spring")
        tone(14.71, 2.06, 2080, v=0.023, k="wind")
        for i in range(21):
            note(
                15.15 + i * 0.135,
                72 + [0, 4, 7, 11, 12, 16, 19][i % 7],
                0.025,
                0.58,
                "ping",
                math.sin(i * 2),
            )
        end = 18.03
    for i, n in enumerate([60, 64, 67, 72]):
        note(end + i * 0.108, n, 0.066, 0.94, "ping")
    music[-23040:] *= np.linspace(1, 0, 23040)[:, None]
