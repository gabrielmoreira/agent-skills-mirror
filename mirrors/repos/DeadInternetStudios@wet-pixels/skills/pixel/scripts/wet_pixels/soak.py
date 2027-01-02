"""Darken a swatch as liquid penetrates loosely scattering fibres.

Each painted light key serves as its own dry backing. We estimate the
absorption-to-scattering ratio in linear light from that backing and
integrate a finite two-flux layer whose scattering falls as its pores
fill. This keeps highlight, middle and ink colours on different curves.
It is an artist's approximation, particularly for keyed or emissive ink.
"""

from __future__ import annotations

from math import isfinite, sqrt, tanh

from .pigment import Mark, Pigments


def _through(code: int, depth: float, scatter: float) -> int:
    if code in (0, 255) or not depth or scatter == 1:
        return code
    u = code / 255.0
    dry = u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4
    absorption = (1 - dry) ** 2 / (2 * dry)
    extinction = absorption + scatter
    k = sqrt(absorption * (absorption + 2 * scatter))
    # Divide the transfer matrix by cosh(k*depth) before applying the
    # diffuse lower boundary. Even very deep glazes remain well conditioned.
    q = tanh(k * depth) / k
    linear = (dry + q * (scatter - dry * extinction)) / (1 + q * (extinction - dry * scatter))
    linear = min(dry, max(0.0, linear))
    value = 12.92 * linear if linear <= 0.0031308 else 1.055 * linear ** (1 / 2.4) - 0.055
    return min(code, round(255 * value))


def soak(
    palette: Pigments,
    dry: Mark,
    depth: float,
    *,
    scatter: float = 0.41,
    sheen: float = 0.0,
) -> Mark:
    """Return one registered wet mark, with the original control and coverage.

    Depth uses mean free paths in the dry material. Scatter is the fraction
    of the original scattering coefficient left when soaked, from zero to one.
    Sheen in [0, 1] turns available gloss up as the layer thickens. At zero
    depth the result is the original mark. Use a small set of painted depths
    when authoring long sequences so neighbouring poses share their colours.
    """
    if not isfinite(depth) or depth < 0:
        raise ValueError("Expected finite non-negative penetration depth")
    if not 0 <= scatter <= 1 or not 0 <= sheen <= 1:
        raise ValueError("Scatter and sheen must be fractions between zero and one")
    keys = palette.row(dry)
    if not depth or scatter == 1 and not sheen:
        return dry
    shades = (tuple(_through(channel, depth, scatter) for channel in rgb) for rgb in keys[:3])
    light, gloss, motion = keys[3]
    gloss += round((255 - gloss) * sheen * tanh(depth))
    wet = palette.mix(*shades, light=light, gloss=gloss, motion=motion)
    return wet.vary(dry.control, alpha=dry.alpha)
