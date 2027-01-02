"""Find a sequence of integer poses with no short flash at the cut.

The unit is the exposure, e.g. milliseconds or animation ticks. For a loop
of moving locks, measure continuous deflection at each exposure and choose
one of the two bounding marks. Solve on the circle, so the first hold can
begin before frame zero. No initial position or warm-up pass is required.
"""

from __future__ import annotations

from collections.abc import Mapping
from math import ceil, floor, isfinite
from numbers import Integral, Real


def _real(x):
    return not isinstance(x, bool) and isinstance(x, Real) and isfinite(x)


def _integer(x):
    return not isinstance(x, bool) and isinstance(x, Integral)


def _sequence(x):
    try:
        return tuple(x)
    except TypeError as exc:
        raise ValueError("Provide a sequence of samples") from exc


def _initial(choices, durations, dwell):
    # States just *after* the last exposure. Unsaturated ages can only be
    # suffix sums. The saturated state also covers a perpetual single hold.
    for value in choices[-1]:
        yield value, dwell
        age = 0
        for i in range(len(choices) - 1, 0, -1):
            if value not in choices[i]:
                break
            age += durations[i]
            if age >= dwell:
                break
            if any(k != value for k in choices[i - 1]):
                yield value, age


def _loop(costs, durations, seed, dwell, fee, budget):
    # State = (held value, time held capped at dwell). Once the time
    # saturates no decision can distinguish two starts of that hold.
    table = {seed: 0}
    history = []
    for frame, span in zip(costs, durations):
        budget -= len(table)
        if budget < 0:
            raise ValueError("Shorten the clip or reduce the minimum hold")
        future = {}
        parent = {}
        for (old, age), score in table.items():
            for new, cost in frame.items():
                change = old != new
                if change and age < dwell:
                    continue
                key = (new, min(dwell, span if change else age + span))
                total = score + cost + (fee if change else 0)
                if key not in future or total < future[key]:
                    future[key] = total
                    parent[key] = (old, age)
        if not future:
            return None, budget
        history.append(parent)
        table = future
    if seed not in table:
        return None, budget
    path = []
    state = seed
    for parents in reversed(history):
        path.append(state[0])
        state = parents[state]
    return (table[seed], tuple(reversed(path))), budget


def hold(targets, exposures=None, *, dwell=2, switch=0.0, pins=None) -> tuple[int, ...]:
    """Minimise duration-weighted squared error plus a fee for every change.

    Each frame takes the floor or ceiling of its target. Pins map zero-based
    frame numbers to one of these choices. Nonconstant runs, including runs
    across the seam, must last at least `dwell` ticks. A constant pose holds
    indefinitely. `exposures` defaults to one tick per frame. `switch` is in
    squared-pixel ticks. An impossible loop raises ValueError.
    """
    raw = _sequence(targets)
    n = len(raw)
    if n == 0 or not all(_real(a) for a in raw):
        raise ValueError("Provide at least one finite position")
    if not _integer(dwell) or dwell <= 0 or not _real(switch) or switch < 0:
        raise ValueError("Use a positive integer hold and a finite nonnegative switching cost")
    dwell = int(dwell)
    durations = (1,) * n if exposures is None else _sequence(exposures)
    if len(durations) != n or not all(_integer(v) and v > 0 for v in durations):
        raise ValueError("Each exposure must last a positive whole number of ticks")
    durations = tuple(map(int, durations))
    choices = [tuple(dict.fromkeys((floor(a), ceil(a)))) for a in raw]
    if pins is not None:
        if not isinstance(pins, Mapping):
            raise ValueError("Pins must map frame numbers to integer positions")
        for i, k in pins.items():
            if not _integer(i) or not 0 <= i < n or not _integer(k) or k not in choices[i]:
                raise ValueError("Pin a frame to one of its bounding integers")
            choices[i] = (int(k),)

    # Work in the units of the smallest binary fraction. In (k - x)^2
    # the x^2 term is shared, so the whole objective is linear in x.
    pairs = [(int(x), 1) if _integer(x) else float(x).as_integer_ratio() for x in raw]
    num, den = float(switch).as_integer_ratio()
    unit = max(den, max(q for _, q in pairs))
    fee = num * (unit // den)
    costs = [
        {k: span * k * (unit * k - 2 * p * (unit // q)) for k in row}
        for row, span, (p, q) in zip(choices, durations, pairs)
    ]

    if sum(durations) < 2 * dwell:
        constants = set(choices[0]).intersection(*choices[1:])
        if constants:
            return (min(constants, key=lambda k: (sum(row[k] for row in costs), k)),) * n
        raise ValueError("Cannot fit the requested holds on this loop")

    # Cut after a pin or an unavoidable change to reduce possible exit ages.
    cut = min(
        range(n),
        key=lambda i: (
            len(choices[i - 1]),
            len(set(choices[i - 1]).intersection(choices[i - 2] if n > 1 else choices[-1])),
            -durations[i - 1],
        ),
    )

    def rotate(sequence):
        return sequence[cut:] + sequence[:cut]

    costs = rotate(costs)
    durations = rotate(durations)
    best = None
    budget = 4_194_304
    for seed in _initial(rotate(choices), durations, dwell):
        answer, budget = _loop(costs, durations, seed, dwell, fee, budget)
        if answer is not None and (best is None or answer < best):
            best = answer
    if best is None:
        raise ValueError("Cannot fit the requested holds on this loop")
    path = best[1]
    return path[-cut:] + path[:-cut] if cut else path
