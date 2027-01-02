"""Drag rigid links along a drawn path with no transverse slipping.

For each hitch the artist supplies a sequence of positions P. A point Q
at fixed distance L follows it with velocity parallel to P-Q. In the
frame of a uniform current subtract the fluid displacement first. This
gives delayed, length-preserving turns down the spine of a swimmer, or
the axles of a procession of handcarts. NumPy is needed only at use.
"""

from __future__ import annotations

from math import isfinite


def _pull(path, distance, face, shift, closed, tolerance, passes):
    import numpy as np

    # Every straight interval has an exact angular solution
    #       d theta / ds = -sin(theta)/L
    #       tan(theta(s)/2) = tan(theta(0)/2) exp(-s/L).
    # In 3D the whole step stays in the plane of the old link and the tow.
    steps = np.diff(path, axis=0, append=path[:1] if closed else path[:0]) - shift
    lengths = np.linalg.norm(steps, axis=-1, keepdims=True)
    along = steps / np.where(lengths > 0, lengths, 1.0)
    with np.errstate(over="ignore"):
        pull = lengths / distance
    lead = face
    history = np.empty_like(path)
    for _ in range(passes if closed else 1):
        history[0] = lead
        end = lead
        for j, (d, t) in enumerate(zip(pull, along, strict=True)):
            x = np.sum(t * end, axis=-1, keepdims=True)
            side = end - x * t
            y = np.linalg.norm(side, axis=-1, keepdims=True)
            regular = (y > 8e-15) & (d > 0)
            q = np.where(regular, y, 1.0)
            theta = (
                np.where(
                    x < 0,
                    np.log1p(np.maximum(-x, 0.0)) - np.log(q),
                    np.log(q) - np.log1p(np.maximum(x, 0.0)),
                )
                - d
            )
            # Use the reciprocal on the far hemisphere. exp(-abs) is
            # harmless even for distances well over a thousand links.
            h = np.exp(-np.abs(theta))
            cos = np.where(theta <= 0, 1.0, -1.0) * (1.0 - h * h)
            moved = (cos * t + 2.0 * h / q * side) / (1.0 + h * h)
            end = np.where(regular, moved, end)
            end = end / np.linalg.norm(end, axis=-1, keepdims=True)
            if j + 1 < len(path):
                history[j + 1] = end
        if not closed or np.max(np.linalg.norm(end - lead, axis=-1)) <= tolerance:
            return path - distance * history
        lead = end
    raise ValueError("The closing heading did not settle. Increase passes or give a closer seed")


def trail(points, lengths, heading, *, drift=None, closed=False, tolerance=1e-10, passes=32):
    """Return (..., joint, axis) positions at every supplied sample.

    Give (time, ..., axis) hitches with two or three coordinates, a vector
    of positive lengths and a forward heading for each member (one shared
    vector is also fine). Lengths may vary across members by broadcasting
    to (..., links). The heading points from the trailing end to the hitch.
    Optional drift gives one displacement of the surrounding fluid per
    interval and member. It broadcasts like points with one fewer sample
    on an open path. Closed paths omit the repeated endpoint and use the
    final drift for the closing step. Each link settles cyclically before
    becoming the next hitch. Curved motion between samples of subsequent
    hitches is approximated with chords. Subdivide long intervals for
    close turns. This is a kinematic model with no inertia or collision.
    """
    import numpy as np

    p = np.asarray(points, dtype=np.float64)
    spans = np.asarray(lengths, dtype=np.float64)
    if p.ndim < 2 or p.shape[-1] not in (2, 3) or len(p) < 2 or not p.size:
        raise ValueError("Supply at least two nonempty samples in two or three dimensions")
    if type(closed) is not bool or not isfinite(tolerance) or not 0 < tolerance < 1:
        raise ValueError("Use a boolean closure and a positive angular tolerance under one")
    if type(passes) is not int or not 1 <= passes <= 10000:
        raise ValueError("Use 1..10000 settling passes")
    if spans.ndim < 1 or not spans.size or np.any(spans <= 0):
        raise ValueError("Expected a sequence of positive link lengths")
    links = np.broadcast_to(spans, (*p.shape[1:-1], spans.shape[-1]))
    face = np.broadcast_to(np.asarray(heading, dtype=np.float64), p.shape[1:])
    shift = np.broadcast_to(
        np.asarray(0.0 if drift is None else drift, dtype=np.float64),
        (len(p) - int(not closed), *p.shape[1:]),
    )
    if any(not np.isfinite(a).all() for a in (p, links, face, shift)):
        raise ValueError("Use finite coordinates")
    size = np.max(np.abs(face), axis=-1, keepdims=True)
    if np.any(size == 0):
        raise ValueError("A heading cannot be zero")
    face = face / size
    face = face / np.linalg.norm(face, axis=-1, keepdims=True)
    stages = [p]
    for distance in np.moveaxis(links, -1, 0):
        stages.append(_pull(stages[-1], distance[..., None], face, shift, closed, tolerance, passes))
    return np.stack(stages, axis=-2)
