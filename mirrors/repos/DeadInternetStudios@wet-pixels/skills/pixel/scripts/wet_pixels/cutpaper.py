"""Wrap pixel drawings around projected surfaces without filtering their ink.

Tessellate once, then reuse the sorted visibility samples for different
paintings, maps and variants. Place vertices in integer-centred coordinates.
Each sample votes for one complete source pixel, including its alpha and
private data channels. No mixture of two pigment addresses can reach a page.
"""

from __future__ import annotations

from dataclasses import dataclass
from PIL import Image


def _size(size):
    w, h = size
    if type(w) is not int or type(h) is not int or min(w, h) < 1:
        raise ValueError("Positive integer dimensions required")
    return w, h


@dataclass(frozen=True)
class Transfer:
    size: tuple[int, int]
    charts: tuple
    source: object
    sites: object
    depth: object

    def lay(self, *pages, floor=2):
        """Return the chosen ink and depth at each covered site. The central
        probe has double weight. Set floor to one to preserve thinner slivers.
        """
        import numpy as np

        w, h = self.size
        if type(floor) is not int or not 1 <= floor <= 6:
            raise ValueError("Use a coverage floor from one to six")
        if tuple(page.size for page in pages) != self.charts or any(page.mode != "RGBA" for page in pages):
            raise ValueError("Match each surface with an RGBA drawing of the registered size")
        table = np.concatenate(
            [np.zeros((1, 4), np.uint8), *(np.asarray(page).reshape(-1, 4) for page in pages)]
        )
        pixels = w * h
        z = np.full(pixels, -np.inf)
        out = np.zeros(pixels, dtype=np.int32)
        active = table[self.source, 3] > 0
        # The candidate indices increase from back to front. On transparent
        # samples expose the next sheet, even within a fold on the same page.
        nearest = np.full(pixels * 5, -1, dtype=np.int32)
        np.maximum.at(nearest, self.sites[active], np.flatnonzero(active))
        targets = np.unique(self.sites[active] // 5)
        if targets.size:
            hits = nearest.reshape(-1, 5)[targets]
            marks = np.where(hits >= 0, self.source[hits], 0)
            count = (marks > 0).sum(axis=1) + (marks[:, 0] > 0)
            votes = np.sum((marks[:, :, None] == marks[:, None, :]), axis=2) + (marks == marks[:, :1])
            votes[marks == 0] = 0
            winner = np.argmax(votes, axis=1)
            rows = np.flatnonzero(count >= floor)
            best = hits[rows, winner[rows]]
            pos = targets[rows]
            z[pos] = self.depth[best]
            out[pos] = self.source[best]
        return Image.fromarray(table[out.reshape(h, w)]), z.reshape(h, w)


def transfer(size, charts):
    """Compile (source size, column count, row count, projection) charts.

    Projection maps pixel coordinates on the *source* sheet to projected
    x,y,z in target pixels. Positive z is toward the painter. The outside
    edges lie half a pixel before and beyond the first and last centres.
    """
    import numpy as np

    w, h = _size(size)
    pages = []
    candidates = []
    offsets = np.array([[0, 0], [0.31, 0], [0, 0.31], [-0.31, 0], [0, -0.31]])
    index = 1

    def face(a, b, c):
        bx, by = b[:2] - a[:2]
        cx, cy = c[:2] - a[:2]
        det = bx * cy - cx * by
        if abs(det) < 1e-10:
            return
        lo = np.minimum.reduce([a, b, c])
        hi = np.maximum.reduce([a, b, c])
        x0 = max(0, int(np.ceil(lo[0] - 0.31)))
        y0 = max(0, int(np.ceil(lo[1] - 0.31)))
        x1 = min(w, int(np.floor(hi[0] + 0.31)) + 1)
        y1 = min(h, int(np.floor(hi[1] + 0.31)) + 1)
        if x0 >= x1 or y0 >= y1:
            return
        iy, ix = np.ogrid[y0:y1, x0:x1]
        x = ix[..., None] - a[0] + offsets[:, 0]
        y = iy[..., None] - a[1] + offsets[:, 1]
        u = (x * cy - y * cx) / det
        v = (y * bx - x * by) / det
        eps = 2.0e-10
        inside = (u >= -eps) & (v >= -eps) & (u + v <= 1.0 + eps)
        if not inside.any():
            return
        sy, sx, probe = np.where(inside)
        ids = ((sy + y0) * w + (sx + x0)) * 5 + probe
        fragment = a[2:] + u[inside, None] * (b - a)[2:] + v[inside, None] * (c - a)[2:]
        tx = np.clip(np.floor(fragment[:, 1] + 0.5), 0, iw - 1)
        ty = np.clip(np.floor(fragment[:, 2] + 0.5), 0, ih - 1)
        src = (index + ty * iw + tx).astype(np.int32)
        candidates.append((ids.astype(np.int32), fragment[:, 0], src))

    for extent, nx, ny, view in charts:
        iw, ih = _size(extent)
        _size((nx, ny))
        pages.append((iw, ih))

        def vertex(x, y):
            projected = tuple(view(x, y))
            if len(projected) != 3 or not np.isfinite(projected).all():
                raise ValueError("Projection must return finite XYZ points")
            return np.array([*projected, x, y], float)

        grid = [
            [vertex(x, y) for x in np.linspace(-0.5, iw - 0.5, nx + 1)]
            for y in np.linspace(-0.5, ih - 0.5, ny + 1)
        ]
        for row0, row1 in zip(grid, grid[1:]):
            for x in range(nx):
                a, b = row0[x : x + 2]
                d, c = row1[x : x + 2]
                face(a, b, c)
                face(a, c, d)
        index += iw * ih
    if not pages:
        raise ValueError("Register at least one chart")
    if candidates:
        sites, depth, source = (np.concatenate(s) for s in zip(*candidates))
        order = np.argsort(depth, kind="stable")
        return Transfer((w, h), tuple(pages), source[order], sites[order], depth[order])
    empty = np.empty(0, np.int32)
    return Transfer((w, h), tuple(pages), empty, empty, np.empty(0, float))


def join_slivers(image: Image.Image, witness: Image.Image | None = None, *, bridge=False):
    """Reconnect one-pixel cracks in a drawing that should be one silhouette.

    Give a second rendering with a lower coverage floor as the witness.
    Only pixels recorded in that rendering may fill cracks, unless bridge
    is explicitly enabled. Then a last-resort join can borrow one adjacent
    mark. Choose at most one bridge for each pair of disconnected regions
    and never fill a hole on a single region. Leave wider gaps for the artist.
    """
    import numpy as np

    if image.mode != "RGBA" or (
        witness is not None and (image.size != witness.size or witness.mode != "RGBA")
    ):
        raise ValueError("Provide matching registered RGBA pages")
    if type(bridge) is not bool:
        raise ValueError("Use a boolean to enable borrowing a neighbouring mark")
    w, h = image.size
    out = image.copy()
    mask = np.asarray(image)[:, :, 3] != 0
    points = set(zip(*(q.tolist() for q in np.nonzero(mask))))
    groups = []
    boundary = {}
    near = ((-1, 0), (1, 0), (0, 1), (0, -1), (-1, 1), (1, 1), (-1, -1), (1, -1))
    while points:
        key = len(groups)
        groups.append(key)
        todo = [points.pop()]
        while todo:
            y, x = todo.pop()
            for dy, dx in near:
                a = y + dy
                b = x + dx
                if not 0 <= b < w or not 0 <= a < h:
                    continue
                neighbor = (a, b)
                if neighbor in points:
                    points.remove(neighbor)
                    todo.append(neighbor)
                elif not mask[neighbor]:
                    # Prefer direct neighbors to diagonal ones.
                    cost = (abs(dx) + abs(dy), y, x)
                    region = boundary.setdefault(neighbor, {})
                    region[key] = min(cost, region.get(key, cost))
    if len(groups) < 2:
        return out

    def find(i):
        while groups[i] != i:
            groups[i] = groups[groups[i]]
            i = groups[i]
        return i

    order = []
    for (y, x), regions in boundary.items():
        if len(regions) <= 1:
            continue
        pixel = witness.getpixel((x, y)) if witness is not None else (0, 0, 0, 0)
        if not (pixel[3] or bridge):
            continue
        first, second = sorted(regions.values())[:2]
        order.append((not pixel[3], first[0] + second[0], y, x, first, pixel))
    for borrow, _, y, x, (_, a, b), pixel in sorted(order):
        roots = {find(i) for i in boundary[y, x]}
        if len(roots) < 2:
            continue
        out.putpixel((x, y), image.getpixel((b, a)) if borrow else pixel)
        parent = min(roots)
        for i in roots:
            groups[i] = parent
    return out
