"""Seekable tail beats on a three-dimensional chain of fixed-length links.

The head stays locked to an artist's socket. The beat travels from the
shoulder to the tail. The lateral heading and vertical pitch are in
quadrature, so the tip describes an ellipse in an end-on view. The whole
chain can be posed exactly at an exposure boundary, in either direction.
"""

from __future__ import annotations

from math import isfinite, tau

from .vertebra import Chain


def beat(
    length: float,
    phase: float,
    *,
    origin=(0.0, 0.0, 0.0),
    shoulder=0.25,
    cycles=0.85,
    yaw=0.67,
    pitch=0.17,
    roll=0.08,
    power=1.5,
    links=32,
) -> Chain:
    """Pose a swimmer facing left. Phase is a fraction of a complete beat.

    The centre line extends from the mouth along +x. In the rest pose
    Chain.at(station, down, toward_viewer) uses drawing coordinates. Supply
    the rigid head fraction as shoulder, wavelengths along the flexible
    portion as cycles, and angular amplitudes in radians. Increasing power
    confines more movement to the tip. Use yaw only for a level side swim.
    """
    import numpy as np

    if type(links) is not int or not 2 <= links <= 4096:
        raise ValueError("Use 2 to 4096 links")
    if not all(map(isfinite, (length, phase, shoulder, cycles, yaw, pitch, roll, power))):
        raise ValueError("Use finite pose parameters")
    if length <= 0 or power <= 0 or not 0 <= shoulder < 1:
        raise ValueError("Use a positive length and power with 0 <= shoulder < 1")
    # Include the exact shoulder as a station. A link straddling a joint
    # would let the first moving segment pull a mark on the rigid head.
    u = np.linspace(0.0, 1.0, links + 1)
    if shoulder:
        u[min(links - 1, max(1, round(shoulder * links)))] = shoulder
    flex = np.maximum(0.0, u - shoulder) / (1.0 - shoulder)
    envelope = flex**power
    theta = tau * (phase % 1.0 - cycles * flex)
    horizontal = yaw * envelope * np.sin(theta)
    vertical = pitch * envelope * np.cos(theta)
    directions = np.column_stack(
        (
            np.cos(horizontal) * np.cos(vertical),
            np.sin(vertical),
            np.sin(horizontal) * np.cos(vertical),
        )
    )
    return Chain(u * length, directions, origin=origin, bank=roll * envelope * np.sin(theta))
