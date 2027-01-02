"""Keep a spot, an edge or a vein on a folding pixel surface.

Independent resampling of each width can make a mark vanish, reappear
then vanish again while a wing is closing. Choose all widths at once.
Neighbours in the resulting sequence differ by exactly one source column.
This gives a reversible, palette-independent map for every paint layer.
"""

from functools import lru_cache
from numbers import Integral


def _array(values, *, floor):
    try:
        a = tuple(values)
    except TypeError as exc:
        raise ValueError("Provide a short sequence of integer weights") from exc
    if not 1 <= len(a) <= 16 or not all(
        isinstance(v, Integral) and not isinstance(v, bool) and floor <= v <= 65535 for v in a
    ):
        raise ValueError("Use one to sixteen bounded integer weights")
    return tuple(map(int, a))


def contract(importance, *, exposure=None):
    """Return a tuple of source-index tuples, indexed by target width.

    One unsigned weight (0..65535) per source column, one to sixteen
    columns. A weight of 64 pays the cost of displacing one sample by one
    destination pixel. Width zero is empty. Optional exposure gives a
    positive integer duration (1..65535) for each width from one to full.

    For each width k, charge the sum of squared distances between the
    selected source centres, scaled by k/n, and destination centres.
    Subtract the retained importance divided by 64. Minimise this charge
    summed over widths, weighted by exposure, subject to strict nesting.
    All comparisons use integers. Equal costs prefer the smaller preceding
    bit mask, with bit zero representing the leftmost source sample.
    """
    brush = _array(importance, floor=0)
    dwell = (1,) * len(brush) if exposure is None else _array(exposure, floor=1)
    if len(brush) != len(dwell):
        raise ValueError("Each nonzero width needs one exposure")
    return _sequence(brush, dwell)


@lru_cache(maxsize=256)
def _sequence(brush, dwell):
    n = len(brush)
    size = 1 << n
    prices = [0] * size
    back = [0] * size
    for mask in range(1, size):
        k = mask.bit_count()
        prior = mask
        j = 0
        charge = 0
        bits = mask
        while bits:
            one = bits & -bits
            i = one.bit_length() - 1
            prev = mask ^ one
            if (
                prior == mask
                or prices[prev] < prices[prior]
                or (prices[prev] == prices[prior] and prev < prior)
            ):
                prior = prev
            error = (2 * i + 1) * k - (2 * j + 1) * n
            charge += 16 * error * error - n * n * brush[i]
            j += 1
            bits ^= one
        prices[mask] = prices[prior] + charge * dwell[k - 1]
        back[mask] = prior
    mask = size - 1
    trace = []
    while mask:
        trace.append(tuple(i for i in range(n) if (1 << i) & mask))
        mask = back[mask]
    return ((), *reversed(trace))
