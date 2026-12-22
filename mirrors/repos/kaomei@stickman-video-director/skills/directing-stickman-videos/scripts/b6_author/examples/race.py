"""Racing across a sloped street."""

import random
from math import cos, sin

from stage import Stage, blink, cream, gold, ground, hold, ink, key, lin, move, white


def build():
    scene = Stage("street", 20)
    # The street slopes along y. Stripe ends are individually projected on the road.
    for i in range(10):
        x = 4.88 + i * 0.19
        for y in (13.1, 13.85, 14.6):
            for dy in [-0.25, 0, 0.25]:
                scene.box(ground(x, y + dy, 0.018), [0.121, 0.254, 0.018], "fff2cd")
    for i in range(8):
        y = 12.46 + i * 0.33
        for k in range(2):
            scene.box(
                ground(6.82 + 0.165 * k, y, 0.023), [0.17, 0.335, 0.02], cream if (i + k) % 2 else ink
            )
    for i in range(7):
        scene.box(ground(-0.16, 12.48 + i * 0.34, 0.022), [0.083, 0.342, 0.022], "fff1cd")
    # finish pennant and signal
    for y in [14.79]:
        a = ground(6.96, y)
        scene.rod(a, move(a, z=1.07), 0.027, ink)
        scene.ball(move(a, z=1.08), 0.052, gold)
        for r in range(3):
            for c in range(5):
                scene.box(
                    move(a, 0.055 + 0.102 * c, 0, 0.784 + 0.1 * r),
                    [0.104, 0.025, 0.103],
                    white if (c + r) % 2 else ink,
                )
    lamp = ground(4.75, 14.49)
    scene.rod(lamp, move(lamp, z=1.53), 0.052, "235060", "steel")
    scene.rod(lamp, move(lamp, z=0.2), 0.119, ink, r2=0.089)
    scene.box(move(lamp, z=1.79), [0.54, 0.24, 1.26], gold)
    scene.box(move(lamp, 0, -0.06, 1.79), [0.488, 0.21, 1.2], ink)
    for i, c in enumerate(["ff344a", "ffb51b", "38ec88"]):
        b = move(lamp, 0, -0.19, 2.15 - i * 0.36)
        for a, e, co in [(0, 10.94, 2), (10.94, 11.66, 1), (11.66, 20, 0)]:
            scene.ball(
                b,
                [0.154, 0.072, 0.154],
                c if i == co else ["722338", "735135", "214a48"][i],
                "glow" if i == co else "cel",
                **{"from": a, "until": e},
            )
    # Eddie with spring-loaded remote
    remote = scene.track(
        "remote",
        key(
            0,
            ground(-0.94, 14.23, 1.06),
            3,
            ground(-1, 14.23, 0.98),
            4.86,
            ground(-0.97, 14.23, 1.11),
            5.25,
            ground(-0.91, 14.23, 0.91),
            5.45,
            ground(-0.95, 14.23, 1.06),
            11.65,
            ground(-0.93, 14.23, 0.94),
            12.25,
            ground(-1.08, 14.23, 1.28),
            12.59,
            ground(-0.87, 14.23, 0.99),
            13,
            ground(-0.9, 14.23, 1.1),
            14.3,
            ground(-1, 14.23, 0.76),
        ),
    )
    scene.box(remote, [0.39, 0.18, 0.23], ink)
    scene.box(move(remote, 0, -0.102), [0.26, 0.024, 0.068], "6ce7ff", "glow")
    scene.rod(move(remote, 0.1, 0, 0.1), move(remote, 0.285, 0, 0.335), 0.012, ink)
    scene.ball(move(remote, 0.285, 0, 0.335), 0.035, "f73728")
    scene.box(move(remote, 0.115, 0, 0.14), [0.118, 0.128, 0.066], "ff3232")
    scene.actor(
        "edd",
        ground(-1.4, 14.46, 0.024),
        hold(
            0,
            "sly",
            2,
            "grin",
            5,
            "proud",
            11.54,
            "gasp",
            12.4,
            "strain",
            13.44,
            "caught",
            14.25,
            "doubt",
            18,
            "gasp",
        ),
        right=move(remote, -0.155),
        left=key(
            0,
            ground(-1.67, 14.06, 0.63),
            3.23,
            ground(-1.76, 14.06, 1.35),
            4.97,
            ground(-1.72, 14.06, 1.37),
            5.26,
            ground(-1.66, 14.06, 0.74),
            11.73,
            ground(-1.7, 14.06, 0.65),
            12.46,
            ground(-1.71, 14.06, 1.28),
            13.53,
            ground(-1.73, 14.06, 1.03),
        ),
        blink=blink(1.48, 3.16, 12.53, 14.47),
        look=key(0, 0.8, 2, 0.41, 5, 0.69, 11.8, 0.95, 12.45, 0.34, 13, 0.94),
        gaze=key(0, 0.38, 3, 0.66, 5, 0.5, 11.6, 0.13, 12.36, 0.88, 13.05, 0.34),
        lean=key(
            0,
            0.16,
            1.44,
            0.02,
            4.87,
            0.1,
            5.27,
            0.29,
            5.67,
            -0.13,
            11.67,
            0.04,
            12,
            -0.16,
            12.6,
            0.33,
            13.46,
            -0.09,
        ),
        bend=key(0, 0, 5, 0.02, 5.29, 0.15, 5.6, 0, 12.41, 0.03, 12.63, 0.21, 13.17, 0.02),
        stride=0.084,
    )
    carX = scene.track(
        "carX",
        lin(
            0,
            -0.55,
            4.96,
            -0.55,
            5.17,
            -0.67,
            5.32,
            -0.55,
            5.78,
            -0.22,
            6.96,
            0.85,
            8.5,
            1.66,
            10.85,
            2.37,
            12.49,
            3.72,
            12.75,
            3.98,
            12.98,
            4.11,
            13.23,
            4.14,
            13.48,
            4.104,
        ),
    )
    car = scene.track("car", ground(carX, 14.02, 0.021))

    def carat(x, y=0, z=0):
        return move(car, x, y, z)

    # enamel open wheel toy racer, hubs and moving spoke
    scene.box(carat(0, 0, 0.176), [1.09, 0.5, 0.16], "cb1724")
    scene.ball(carat(0.085, 0, 0.25), [0.518, 0.25, 0.15], "fe3932")
    scene.box(carat(0.52, 0, 0.108), [0.16, 0.68, 0.047], gold)
    scene.ball(carat(-0.105, 0, 0.365), [0.236, 0.205, 0.166], "16394f", "steel")
    scene.ball(carat(-0.05, -0.16, 0.436), [0.105, 0.025, 0.027], "a1e8ff")
    scene.box(carat(-0.514, 0, 0.438), [0.139, 0.69, 0.045], ink)
    for d in [-1, 1]:
        scene.rod(carat(-0.455, d * 0.165, 0.22), carat(-0.51, d * 0.165, 0.43), 0.024, ink)
        scene.ball(carat(0.464, d * 0.167, 0.249), [0.09, 0.058, 0.057], "fff291", "glow")
        for x in [-0.348, 0.341]:
            a = carat(x, d * 0.278, 0.154)
            scene.rod(move(a, 0, -0.079), move(a, 0, 0.079), 0.154, ink)
            scene.rod(move(a, 0, 0.08 * d), move(a, 0, 0.088 * d), 0.093, gold)
            scene.ball(move(a, 0, 0.094 * d), [0.048, 0.012, 0.048], ink)
            if d < 0:
                pts = []
                for i in range(42):
                    t = 5 + i * 0.2
                    theta = min(8.26, max(t - 5.22, 0)) * 4.18
                    pts.extend([round(t, 3), [0.07 * cos(theta), -0.097, -0.07 * sin(theta)]])
                scene.ball({"base": a, "offset": lin(*pts)}, 0.017, white)
    for i in range(8):
        t = 12.6 + 0.085 * i
        scene.ball(
            key(
                t,
                ground(3.59 + 0.025 * i, 13.87, 0.171),
                t + 0.51,
                ground(3.03 - 0.08 * i, 13.89, 0.69 + i * 0.03),
            ),
            [key(t, 0.06, t + 0.24, 0.18, t + 0.51, 0.006)] * 3,
            cream,
            **{"from": t, "until": t + 0.51},
        )
    # snail: grounded squash, brass spiral and eye stalks
    sx = scene.track(
        "sx",
        lin(
            0,
            -0.48,
            5.25,
            -0.48,
            9.72,
            -0.225,
            10.47,
            -0.198,
            14.2,
            3.59,
            15.45,
            4.51,
            16.8,
            5.85,
            17.99,
            6.72,
            18.78,
            7.11,
            20,
            7.24,
        ),
    )
    s = scene.track("snail", ground(sx, 13.04, 0.016))

    def snail(x, y, z):
        return move(s, x, y, z)

    bob = key(*[v for i in range(40) for v in [i * 0.51, 0.125 + 0.026 * (-1) ** i]])
    scene.ball(snail(0, 0, 0.087), [0.368, 0.136, 0.089], "a3cf4e")
    scene.ball(snail(0.227, 0, bob), [0.127, 0.115, 0.157], "c5ee58")
    shell = snail(-0.077, 0, 0.254)
    scene.ball(shell, [0.22, 0.181, 0.217], "b4391d")
    scene.ball(move(shell, 0, -0.05), [0.206, 0.155, 0.199], "ffa82b")
    for i in range(23):

        def q(j):
            a = j * 0.424
            r = 0.014 + 0.006 * j
            return move(shell, r * cos(a), -0.206 + 0.061 * (j / 23) ** 2, r * sin(a))

        scene.stroke(q(i), q(i + 1), 0.014, "9e451f")
    for d in [-1, 1]:
        eye = snail(
            0.251 + d * 0.063,
            -0.037,
            key(
                0,
                0.401,
                5,
                0.413,
                5.34,
                0.277,
                5.68,
                0.46,
                9,
                0.4,
                9.31,
                0.454,
                10,
                0.39,
                14.4,
                0.414,
                17.92,
                0.363,
                18.19,
                0.458,
                18.47,
                0.405,
            ),
        )
        scene.stroke(snail(0.22, 0, 0.176), eye, 0.022, "6f9b27")
        scene.ball(eye, 0.063, white)
        scene.ball(move(eye, 0.026, -0.052, 0.006), 0.033, ink)
        scene.ball(move(eye, 0.035, -0.076, 0.019), 0.009, white)
    scene.bow(
        snail(0.213, -0.102, 0.173), snail(0.249, -0.129, 0.112), snail(0.298, -0.098, 0.181), 0.009, ink
    )
    rng = random.Random(32)
    for i in range(53):
        t = 17.98 + rng.random() * 0.48
        x = 6.7 + rng.uniform(-1.62, 1.62)
        scene.box(
            lin(t, [x, 13.31, 2.58], 20.2, [x + rng.uniform(-0.8, 0.8), 13.17, 0.28]),
            [0.037, 0.024, 0.082],
            rng.choice([gold, "fe3838", "19a8dc", "48d579"]),
            tilt=lin(t, 0, 20, 12 * rng.random()),
            **{"from": t},
        )
    scene.shot(
        0,
        "Challenge from the controller",
        key(0, ground(-1.29, 14.3, 1.43), 1.61, ground(-0.66, 14.07, 0.19)),
        key(0, 2.72, 1, 2.41, 1.61, 2.12),
        3.4,
        0.24,
        key(0, 0.06, 1.61, 0.27),
    )
    scene.shot(
        1.94,
        "Opponent at ground level",
        snail(0.045, 0, 0.187),
        key(1.94, 1.72, 2.97, 1.22),
        1.57,
        0.38,
        0.11,
        0.018,
    )
    scene.shot(
        3.2,
        "Both lanes at the start",
        ground(-0.89, 13.71, 0.56),
        key(3.2, 6.38, 4.71, 5.57, 5.18, 5.87),
        6.8,
        key(3.2, 0.48, 5.23, 0.22),
        0.24,
    )
    scene.shot(
        5.24,
        "Launch on go",
        carat(0.11, 0, 0.238),
        key(5.24, 2.44, 6.62, 1.53),
        2.38,
        key(5.24, 0.53, 6.62, 0.08),
        0.119,
        0.014,
        -0.034,
    )
    scene.shot(
        6.76,
        "Pass the lens",
        key(6.76, ground(0.55, 14, 0.34), 8.55, ground(1.71, 14, 0.31)),
        key(6.76, 2.19, 8.6, 3.61),
        3.15,
        key(6.76, -0.38, 8.62, -0.12),
        0.17,
        0.01,
    )
    scene.shot(
        8.71,
        "A very small step",
        snail(0.117, 0, 0.226),
        key(8.71, 1.52, 10.42, 1.08),
        1.21,
        0.2,
        0.118,
        0.019,
    )
    scene.shot(
        10.63,
        "Traffic light cuts across the race",
        key(10.63, ground(3.68, 14.19, 0.84), 11.58, ground(4.75, 14.44, 1.88)),
        key(10.63, 5.97, 11.58, 2.7),
        4.1,
        -0.193,
        0.118,
    )
    scene.shot(
        12.29,
        "Thumb hits brakes",
        key(12.29, ground(-1.21, 14.32, 1.49), 12.63, ground(-1.09, 14.26, 1.04)),
        2.34,
        2.44,
        0.11,
        0.21,
    )
    scene.shot(12.74, "Tires lock", ground(4.25, 14, 0.258), key(12.74, 2.16, 13.93, 2.77), 3.3, 0.37, 0.21)
    scene.shot(
        14.12,
        "The pedestrian passes",
        key(14.12, ground(3.73, 13.5, 0.307), 15.61, ground(4.74, 13.46, 0.315)),
        3.29,
        3.61,
        0.28,
        0.28,
    )
    scene.shot(
        15.73,
        "Both racers and the finish",
        ground(5.43, 13.65, 0.554),
        key(15.73, 6.18, 17.49, 5.78),
        6.6,
        key(15.73, -0.19, 17.55, 0.06),
        0.32,
    )
    scene.shot(
        17.6,
        "Shell crosses first",
        snail(0, 0, 0.245),
        key(17.6, 2.32, 18.85, 1.42, 20, 1.61),
        2.51,
        0.31,
        0.14,
    )
    scene.mark(*[0.51, 1.62, 2.6, 4.44, 5.3, 6.29, 7.63, 9.31, 11.72, 12.59, 13.1, 14.79, 16.8, 18.1, 19.1])

    # Separate portrait camera pass on the same performances.
    scene.reframe(
        0,
        key(
            0,
            ground(-1.24, 14.32, 1.37),
            0.68,
            ground(-1.19, 14.31, 1.13),
            1.63,
            ground(-0.58, 14.04, 0.17),
        ),
        key(0, 1.26, 0.68, 1.57, 1.63, 1.95),
        3.15,
        key(0, 0.31, 1.63, 0.03),
        key(0, 0.045, 1.63, 0.42),
    )
    scene.reframe(1, move("@snail", 0.032, 0, 0.193), key(1.94, 1.22, 3.17, 0.91), 1.52, 0.32, 0.12, 0.017)
    scene.reframe(
        2,
        ground(-0.965, 13.71, 0.63),
        key(3.2, 2.75, 4.8, 2.15, 5.24, 2.39),
        4.49,
        key(3.2, 0.31, 5.24, 0.05),
        0.38,
    )
    scene.reframe(
        3,
        move("@car", 0.051, 0, 0.233),
        key(5.24, 1.81, 6.76, 1.45),
        2.39,
        key(5.24, 0.69, 6.76, 0.14),
        0.17,
        0.013,
        -0.04,
    )
    scene.reframe(
        4,
        key(6.76, ground(0.86, 14, 0.34), 8.65, ground(1.48, 14, 0.38)),
        key(6.76, 1.96, 8.6, 2.63),
        3.19,
        key(6.76, -0.57, 8.62, -0.21),
        0.245,
        0.01,
    )
    scene.reframe(5, move("@snail", 0.05, 0, 0.226), key(8.71, 1.16, 10.56, 0.854), 1.24, 0.17, 0.14, 0.019)
    scene.reframe(
        6,
        key(10.63, ground(3.19, 14.19, 0.68), 11.65, ground(4.75, 14.44, 1.8)),
        key(10.63, 3.47, 11.65, 1.28),
        3.78,
        -0.385,
        key(10.63, 0.29, 11.65, 0.05),
    )
    scene.reframe(
        7, key(12.29, ground(-1.21, 14.32, 1.49), 12.63, ground(-1.08, 14.26, 1.14)), 1.33, 2.44, 0.11, 0.21
    )
    scene.reframe(8, ground(4.22, 14, 0.68), key(12.74, 2.09, 13.93, 2.28), 3.04, 0.41, 0.24)
    scene.reframe(
        9,
        key(14.12, ground(3.88, 13.5, 0.307), 15.61, ground(4.37, 13.46, 0.315)),
        2.01,
        3.61,
        key(14.12, 0.28, 15.73, 0.77),
        0.54,
    )
    scene.reframe(
        10,
        key(15.73, ground(5.11, 13.61, 0.35), 17.57, ground(5.58, 13.52, 0.49)),
        key(15.73, 2.93, 17.55, 3.13),
        5.94,
        key(15.73, 0.78, 17.55, 1.03),
        0.64,
    )
    scene.reframe(
        11, move("@snail", 0.012, 0, 0.292), key(17.6, 1.66, 18.85, 1.13, 20, 1.35), 2.41, 0.32, 0.15
    )
    scene.mark(*[0.96, 1.35, 3.91, 5.57, 7.07, 11.03, 11.37, 15.21, 16.24, 17.02, 18.6], ratio="9:16")
    return scene
