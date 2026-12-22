"""Follow a seed from the hand to a new meadow."""

import random
from math import cos, pi, sin, sqrt

from stage import (
    Stage,
    blink,
    cream,
    hold,
    key,
    lin,
    move,
    white,
)


def build():
    scene = Stage("garden", 20)
    rng = random.Random(83)
    grip = scene.track(
        "grip",
        key(
            0,
            [-0.13, -0.19, 0.8],
            1.66,
            [-0.18, -0.205, 0.94],
            2.98,
            [-0.086, -0.21, 1.18],
            4.1,
            [-0.08, -0.245, 1.07],
            5.93,
            [-0.156, -0.25, 1.22],
            6.91,
            [-0.241, -0.25, 1.198],
            7.54,
            [0.006, -0.212, 1.14],
            8.69,
            [-0.079, -0.211, 0.883],
            10,
            [-0.1, -0.2, 0.688],
        ),
    )
    scene.actor(
        "ivy",
        [-0.754, 0, 0],
        hold(
            0,
            "smile",
            1.46,
            "idea",
            2.8,
            "grin",
            4.01,
            "proud",
            5.31,
            "smile",
            6.27,
            "tip",
            6.74,
            "gasp",
            8.07,
            "smile",
            8.65,
            "grin",
        ),
        right=grip,
        left=key(
            0,
            [-1.19, 0, 0.644],
            2.25,
            [-1.12, -0.12, 0.746],
            3.47,
            [-1.21, -0.24, 0.839],
            6.86,
            [-1.17, -0.24, 0.772],
            7.76,
            [-1.32, 0, 0.814],
            8.45,
            [-1.43, 0, 0.999],
        ),
        look=key(0, 0.735, 5.9, 0.91, 8.73, 1),
        gaze=key(0, 0.633, 3, 0.144, 5, 0.127, 6.82, 0.035, 8.43, -0.37, 9.5, -0.75),
        bend=key(0, 0.146, 2.98, 0.024, 5.53, 0.008, 6.84, 0.011, 7.44, 0.095, 8.31, 0.003),
        blink=key(0, 0, 2, 0, 2.07, 1, 2.18, 0, 5.974, 0, 6.243, 1, 7.81, 1, 8, 0),
        lean=key(0, 0.208, 2.94, 0.069, 4.61, 0.028, 5.83, -0.038, 6.72, -0.163, 7.34, 0.165, 8.42, 0.01),
        tilt=key(0, 0.083, 2.76, -0.1, 4.25, 0.127, 6.88, -0.051, 7.61, 0.093, 8.42, -0.12),
        stride=0.127,
    )
    cap = scene.track(
        "fluff", move(grip, key(0, 0.062, 3, 0.149, 6.9, 0.079, 7.43, 0.217, 8.64, 0.119), 0.005, 0.443)
    )
    scene.bow(move(grip, -0.042, 0, -0.185), move(grip, 0.05, 0, 0.29), cap, 0.012, "629937")
    scene.bow(
        move(grip, 0.025, 0, 0.124),
        move(grip, 0.145, 0, 0.22),
        move(grip, 0.198, 0, 0.207),
        0.025,
        "82b538",
    )
    scene.ball(cap, 0.042, "cf982e")
    # A spreading white seed head, only the dark centre stays on the stem
    for j in range(113):
        a = j * 2.39996
        v = 1 - 2 * (j + 0.5) / 113
        r = sqrt(1 - v * v)
        dx = 0.197 * r * cos(a)
        dy = 0.197 * r * sin(a)
        dz = 0.197 * v
        t = 7.17 + (1 - dx / 0.197) * 0.33 + rng.random() * 0.167
        tip = move(cap, dx, dy, dz)
        scene.stroke(cap, tip, 0.0038, "fff7cd", until=t)
        scene.ball(tip, [0.021, 0.023, 0.022], "fffcec" if j % 3 else "fff1bf", "glow", until=t)
        for d in (-1, 1):
            scene.stroke(
                move(cap, dx * 0.76, dy * 0.76, dz * 0.76),
                move(tip, d * 0.036 * sin(a), 0, d * 0.035 * cos(a)),
                0.0032,
                "fffce8",
                material="glow",
                until=t,
            )
        if j < 31:
            x = rng.uniform(1, 3.42)
            z = rng.uniform(-0.11, 1.9)
            plume = scene.track(
                "drift" + str(j),
                move(
                    tip,
                    key(t, 0, t + 1.52, x, t + 3.3, 6 + x),
                    lin(t, 0, t + 3, rng.uniform(-1.4, 1.9)),
                    key(t, 0, t + 1, z, t + 2.25, z + 0.81, t + 3.8, z + 0.29),
                ),
            )
            opt = {"from": t}
            scene.ball(plume, [0.061, 0.038, 0.032], "fffdea", "glow", **opt)
            scene.stroke(plume, move(plume, -0.054, 0, -0.089), 0.005, "fff8cf", **opt)
            scene.ball(move(plume, -0.054, 0, -0.089), [0.009, 0.009, 0.018], "90421d", **opt)
    scene.shot(
        0,
        "The last fluffy globe",
        move(cap, 0, 0, -0.024),
        key(0, 1.335, 1.57, 1.766),
        1.63,
        key(0, -0.15, 1.57, 0.084),
        0.131,
        0.02,
    )
    scene.shot(
        1.64,
        "One girl in the whole meadow",
        [-0.068, 0, 0.844],
        key(1.64, 7.86, 3.42, 5.85),
        7.53,
        key(1.64, -0.29, 3.45, 0.06),
        0.07,
        0.004,
    )
    scene.shot(
        3.45,
        "One wish",
        [-0.392, -0.135, 1.464],
        key(3.45, 3.14, 5.63, 2.44),
        3.23,
        key(3.45, 0.21, 5.84, -0.023),
        0.071,
        0.016,
    )
    scene.shot(
        5.88,
        "Close her eyes and breathe in",
        [-0.491, -0.132, 1.59],
        key(5.88, 2.135, 6.88, 1.869, 7.59, 2.37),
        2.7,
        0.12,
        -0.064,
        0.013,
    )
    scene.shot(
        7.62,
        "Wind lifts the last seed",
        key(7.62, [-0.28, 0, 1.47], 8.33, [0.384, 0.06, 1.69], 8.97, [1.76, 0.1, 2.175]),
        key(7.62, 2.76, 8.47, 4.596, 8.97, 3.548),
        4.01,
        -0.152,
        -0.086,
        0.005,
    )
    scene.clear()
    seed = scene.track(
        "seed",
        key(
            8.82,
            [1.51, 0.17, 2.12],
            9.74,
            [3, 0.698, 2.697],
            10.59,
            [4.839, 1.34, 2.354],
            11.17,
            [6.05, 1.98, 2.52],
            11.91,
            [7.15, 2.66, 0.44],
            12.34,
            [7.38, 2.79, 0.177],
            12.51,
            [7.43, 2.79, 0.228],
            12.836,
            [7.49, 2.8, 0.166],
        ),
    )
    base = move(seed, -0.023, 0, -0.157)
    scene.ball(base, [0.012, 0.012, 0.031], "8e592b")
    scene.stroke(base, seed, 0.005, "f8e7a9")
    for i in range(16):
        a = pi * i / 8
        point = move(seed, 0.091 * cos(a), 0.072 * sin(a), 0.064 + 0.009 * cos(a * 3))
        scene.bow(seed, move(seed, 0.039 * cos(a), 0.026 * sin(a), 0.063), point, 0.0058, "fffbd7")
        scene.ball(point, 0.011, "fffdf7", "paper")
    for j in range(33):
        t = rng.uniform(8.17, 9.42)
        pt = move(
            seed,
            lin(t, rng.uniform(-1.65, 0.49), 12.41, rng.uniform(-0.42, 1.5)),
            rng.uniform(0.23, 1.88),
            rng.uniform(-0.01, 1.64),
        )
        scene.ball(pt, [0.058, 0.032, 0.022], cream, "glow")
        scene.stroke(pt, move(pt, -0.052, 0, -0.11), 0.0045, "ffedaf")
    scene.shot(
        8.96,
        "A single parachute against the valley",
        move(seed, 0.083, 0, -0.039),
        key(8.96, 1.319, 9.55, 0.881, 10.57, 1.741),
        2.081,
        key(8.96, -0.49, 10.57, 0.33),
        key(8.96, -0.042, 10.57, 0.19),
        0.026,
        lin(8.96, 0.067, 10.57, -0.04),
    )
    scene.shot(
        10.64,
        "Over the crest",
        move(seed, 0.11, 0, -0.107),
        key(10.64, 3.57, 11.48, 2.62, 11.9, 1.58),
        3.61,
        0.22,
        key(10.64, 0.124, 11.96, 0.335),
        0.011,
    )
    scene.shot(
        11.99,
        "A bounce on the turf",
        move(seed, 0.019, 0, -0.047),
        key(11.99, 1.21, 13.21, 0.815),
        1.658,
        -0.14,
        0.071,
        0.02,
    )
    scene.clear()
    scene.actor(
        "ivy",
        [-0.754, 0, 0],
        hold(0, "grin", 13.49, "sly", 14.19, "wink", 14.59, "smile"),
        look=key(13, 1, 13.97, 0),
        gaze=key(13, 0.19, 13.8, 0),
        right=[-0.25, -0.16, 0.754],
        tilt=key(13, 0.039, 14.2, -0.15, 14.7, 0.01),
        blink=blink(13.69),
    )
    scene.shot(
        13.15,
        "Ivy keeps the secret",
        [-0.72, 0, 1.562],
        key(13.15, 2.672, 14.34, 1.873, 14.83, 2.146),
        2.635,
        0.091,
        0.02,
        0.018,
    )
    scene.clear()

    def blossom(x, y, z, r, t, n=0, group=""):
        start = [x, y, -0.014]
        h = scene.track(
            group + "h" + str(len(scene.items)), key(t, 0.017, t + 0.611, z * 1.08, t + 0.94, z)
        )
        u = scene.track(
            group + "pos" + str(len(scene.items)),
            [
                key(
                    t,
                    x,
                    t + 0.608,
                    x + 0.079,
                    t + 1.433,
                    x + 0.027,
                    t + 2.36,
                    x + 0.067,
                    t + 3.3,
                    x - 0.023,
                    t + 4.39,
                    x + 0.082,
                ),
                y,
                h,
            ],
        )
        opt = {"from": t}
        scene.stroke(start, u, 0.012 if n else 0.009, "56772c", **opt)

        def scale(v):
            return key(t + 0.105, 0.004, t + 0.616, r * v * 1.06, t + 0.98, r * v)

        scene.ball(
            u, [scale(0.76)] * 3, "fff6ce" if n else rng.choice([cream, white, "fff9d2"]), "cel", **opt
        )
        if n:
            for i in range(n):
                a = 2 * pi * i / n
                scene.ball(
                    move(
                        u,
                        key(t, 0, t + 0.594, r * 0.851 * cos(a)),
                        0,
                        key(t, 0, t + 0.594, r * 0.851 * sin(a)),
                    ),
                    [scale(0.245)] * 3,
                    "fffdf2",
                    "cel",
                    **opt,
                )
            for d in [-1, 1]:
                scene.bow(
                    [x, y, 0], [x + 0.09 * d, y, 0.12], [x + 0.218 * d, y, 0.08], 0.033, "80aa32", **opt
                )

    scene.ball([7.46, 2.81, 0.029], [0.022, 0.024, 0.056], "8e592b")
    blossom(7.46, 2.81, 0.85, 0.197, 15.08, 20, "bud")
    for i in range(16):
        a = i * 2.4
        v = 0.5 + 0.065 * i
        blossom(
            7.46 + cos(a) * v,
            2.81 + sin(a) * v,
            rng.uniform(0.36, 0.73),
            rng.uniform(0.084, 0.142),
            15.27 + v * 0.38,
            10,
            "bud",
        )
    for j in range(62):
        a = j * 2.39996
        v = 1 - 2 * (j + 0.5) / 62
        rr = sqrt(1 - v * v) * 0.187
        pt = move("@budpos1", *[key(15.19, 0, 15.72, m) for m in [rr * cos(a), rr * sin(a), 0.187 * v]])
        scene.ball(pt, [key(15.19, 0.002, 15.76, 0.022)] * 3, "fffae9", "glow", **{"from": 15.19})
    scene.shot(
        14.92,
        "The first flower in spring",
        key(14.92, [7.46, 2.81, 0.153], 15.69, [7.51, 2.81, 0.749], 16.55, [7.49, 2.81, 0.61]),
        key(14.92, 1.06, 15.63, 1.979, 16.61, 3.161),
        2.94,
        key(14.92, 0.366, 16.61, -0.124),
        0.091,
        0.012,
    )
    scene.clear()
    scene.actor(
        "ivy",
        [-0.754, 0, 0],
        hold(0, "idea", 17.21, "gasp", 17.84, "grin", 18.36, "laugh", 19.64, "grin"),
        look=key(16, 0.81, 17.66, -0.64, 18.51, 0.11, 19.63, 0.54),
        gaze=key(16, 0.78, 17.89, 0.67, 18.48, -0.15, 19.55, 0.02),
        lean=key(16.5, 0.15, 17.74, -0.17, 18.39, 0.065, 19.2, -0.014),
        stride=0.154,
        bend=key(17, 0, 17.94, 0.186, 18.31, 0.003, 18.6, 0.065, 18.85, 0),
        blink=blink(17.54, 18.05),
        **{
            k: key(
                16.4,
                [-0.754 + d * 0.369, 0, 0.722],
                17.74,
                [-0.754 + d * 0.513, 0, 0.832],
                18.34,
                [-0.754 + d * 0.58, 0, 1.76],
                18.76,
                [-0.754 + d * 0.715, 0, 1.47],
                19.74,
                [-0.754 + d * 0.621, 0, 1.577],
            )
            for d, k in [(-1, "left"), (1, "right")]
        },
    )
    for j in range(191):
        x = rng.uniform(-7, 6)
        y = rng.uniform(-2.57, 4.2)
        dx = x + 0.754
        if abs(dx) < 0.49 and y < 0.41:
            continue
        r = rng.uniform(0.077, 0.16)
        blossom(
            x,
            y,
            rng.uniform(0.32, 0.835),
            r,
            15.6 + 0.352 * abs(dx) + 0.205 * (y + 0.56) + rng.uniform(-0.29, 0.24),
            10 if j < 16 else 0,
        )
    scene.shot(
        16.61,
        "The meadow opens up",
        key(16.61, [-0.39, 0, 1.044], 18.091, [-0.796, 0, 0.887], 20, [-0.76, 0, 0.935]),
        key(16.61, 4.92, 17.76, 5.67, 19.71, 11.718),
        key(16.61, 4.69, 19.73, 10.706),
        key(16.61, 0.27, 19.95, -0.087),
        key(16.61, 0.074, 19.72, 0.213),
        0.004,
    )
    scene.mark(
        *[
            0.73,
            2.46,
            4.52,
            6.38,
            7.25,
            7.83,
            8.34,
            9.53,
            10.22,
            11.24,
            11.83,
            12.45,
            12.97,
            14.25,
            15.18,
            15.63,
            16.12,
            17.68,
            18.35,
            19.33,
        ]
    )

    # Separate portrait camera pass on the same performances.
    seed = "@seed"
    scene.reframe(
        0,
        move("@fluff", key(0, 0.036, 1.44, -0.31), 0, 0.024),
        key(0, 0.717, 1.57, 1.68),
        1.63,
        key(0, -0.15, 1.57, 0.119),
        0.123,
        0.02,
    )
    scene.reframe(
        1,
        [-0.457, 0, 1.021],
        key(1.64, 3.721, 3.42, 2.214),
        5.13,
        key(1.64, -0.32, 3.45, 0.18),
        key(1.64, 0.159, 3.45, 0.04),
        0.005,
    )
    scene.reframe(
        2,
        [-0.438, -0.135, 1.172],
        key(3.45, 1.957, 5.88, 1.632),
        3.23,
        key(3.45, 0.29, 5.84, -0.023),
        0.071,
        0.016,
    )
    scene.reframe(
        3,
        key(5.88, [-0.46, -0.132, 1.516], 6.879, [-0.536, -0.132, 1.624], 7.57, [-0.318, -0.132, 1.503]),
        key(5.88, 1.663, 6.88, 1.547, 7.51, 1.983),
        2.7,
        0.19,
        -0.064,
        0.013,
    )
    scene.reframe(
        4,
        key(7.62, [-0.33, 0, 1.532], 8.33, [0.384, 0.06, 1.784], 8.97, [1.76, 0.1, 2.175]),
        key(7.62, 2.03, 8.47, 2.954, 8.97, 1.861),
        4.01,
        -0.18,
        -0.086,
        0.005,
    )
    scene.reframe(
        5,
        move(seed, 0.027, 0, -0.039),
        key(8.96, 0.884, 9.55, 0.57, 10.57, 1.212),
        2.081,
        key(8.96, -0.49, 10.57, 0.33),
        key(8.96, -0.042, 10.57, 0.19),
        0.026,
        lin(8.96, 0.067, 10.57, -0.04),
    )
    scene.reframe(
        6,
        move(seed, 0.052, 0, -0.176),
        key(10.64, 2.16, 11.48, 1.635, 11.96, 1.19),
        3.61,
        0.22,
        key(10.64, 0.124, 11.96, 0.335),
        0.011,
    )
    scene.reframe(
        7, move(seed, 0.019, 0, -0.017), key(11.99, 0.884, 13.21, 0.531), 1.658, -0.14, 0.094, 0.02
    )
    scene.reframe(
        8, [-0.755, 0, 1.509], key(13.15, 1.721, 14.34, 1.169, 14.83, 1.323), 2.635, 0.091, 0.02, 0.018
    )
    scene.reframe(
        9,
        key(14.92, [7.46, 2.81, 0.146], 15.69, [7.51, 2.81, 0.389], 16.55, [7.49, 2.81, 0.65]),
        key(14.92, 0.796, 15.63, 0.89, 16.61, 1.959),
        2.94,
        key(14.92, 0.366, 16.61, -0.124),
        0.091,
        0.012,
    )
    scene.reframe(
        10,
        key(16.61, [-0.64, 0, 1.04], 18.09, [-0.796, 0, 0.978], 20, [-0.76, 0, 0.886]),
        key(16.61, 2.011, 17.76, 2.73, 19.91, 4.48),
        key(16.61, 4.69, 19.73, 7.09),
        key(16.61, 0.37, 19.95, -0.193),
        key(16.61, 0.032, 19.72, 0.32),
        0.004,
    )
    scene.mark(
        *[0.33, 2, 3.1, 4.77, 6.863, 8.58, 9.24, 10.74, 11.5, 12.21, 14.58, 15.47, 17.11, 18.86],
        ratio="9:16",
    )
    return scene
