#!/usr/bin/env python3
"""Dependency-free PNG figure fallback for InnoScale research-figure bundles.

Only standard library is used. It draws clean scientific line/scatter plots with
axes and optional gridlines when matplotlib is unavailable. The output is a real
PNG at the path given by FIGURE_OUT, so render.py can archive it normally.

Usage from an entry script:
    import sys, os
    sys.path.insert(0, os.environ.get("FIGURE_HELPERS", ".skills/research-figure"))
    from figures_stdlib import line_plot
    line_plot([(0,0.1),(1,0.35),(2,0.7),(3,0.9)], os.environ["FIGURE_OUT"])
"""
from __future__ import annotations

import math
import struct
import zlib


class Canvas:
    def __init__(self, width, height, bg=(255, 255, 255)):
        self.w = int(width)
        self.h = int(height)
        self.bg = tuple(bg)
        self.px = [[self.bg for _ in range(self.w)] for _ in range(self.h)]

    def set(self, x, y, color):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = tuple(color)

    def rect(self, x0, y0, x1, y1, color, fill=False):
        x0, x1 = sorted((int(x0), int(x1)))
        y0, y1 = sorted((int(y0), int(y1)))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if fill or x in (x0, x1) or y in (y0, y1):
                    self.set(x, y, color)

    def line(self, x0, y0, x1, y1, color=(0, 0, 0), width=1):
        steps = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(steps + 1):
            x = x0 + (x1 - x0) * i / steps
            y = y0 + (y1 - y0) * i / steps
            self.set(x, y, color)
            if width > 1:
                self.set(x + 1, y, color)
                self.set(x, y + 1, color)

    def polyline(self, points, color=(31, 78, 121), width=2):
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            self.line(x0, y0, x1, y1, color, width)

    def circle(self, cx, cy, r, color, fill=True):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = (x - cx) ** 2 + (y - cy) ** 2
                if d <= r * r and fill:
                    self.set(x, y, color)
                elif r - 0.8 <= math.sqrt(d) <= r + 0.8:
                    self.set(x, y, color)

    def save_png(self, path):
        raw = bytearray()
        for row in self.px:
            raw.append(0)
            for r, g, b in row:
                raw.extend((r, g, b))

        def chunk(tag, data):
            return (struct.pack(">I", len(data)) + tag + data
                    + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff))

        header = struct.pack(">IIBBBBB", self.w, self.h, 8, 2, 0, 0, 0)
        png = (b"\x89PNG\r\n\x1a\n"
               + chunk(b"IHDR", header)
               + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
               + chunk(b"IEND", b""))
        with open(path, "wb") as fh:
            fh.write(png)


def line_plot(points, output, width=1050, height=700, color=(31, 78, 121),
              grid=True, marker=True):
    """Draw a minimal Nature-like line plot; returns the output path."""
    pts = [(float(x), float(y)) for x, y in points]
    if len(pts) < 2:
        raise ValueError("line_plot needs at least two points")
    canvas = Canvas(width, height, (255, 255, 255))
    left, right, top, bottom = 110, width - 40, 40, height - 90
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    xmin, xmax = min(xs), max(xs)
    ymin, ymax = min(ys), max(ys)
    if xmax == xmin:
        xmax = xmin + 1
    if ymax == ymin:
        ymax = ymin + 1
    ymin = min(0.0, ymin)
    ymax = max(ymax * 1.08, ymin + 1e-9)

    def sx(x):
        return left + (x - xmin) / (xmax - xmin) * (right - left)

    def sy(y):
        return bottom - (y - ymin) / (ymax - ymin) * (bottom - top)

    if grid:
        for i in range(1, 5):
            y = top + (bottom - top) * i / 5
            canvas.line(left, y, right, y, (232, 232, 232))
    canvas.line(left, top, left, bottom, (40, 40, 40), 2)
    canvas.line(left, bottom, right, bottom, (40, 40, 40), 2)
    screen = [(sx(x), sy(y)) for x, y in pts]
    canvas.polyline(screen, color, 3)
    if marker:
        for x, y in screen:
            canvas.circle(x, y, 5, color)
    canvas.save_png(output)
    return output
