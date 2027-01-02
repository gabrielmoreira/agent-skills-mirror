"""Apply explicit decisions for the current disputed retouch cells."""

from __future__ import annotations

from . import retouch
from .brush import rgba
from .drawing import Drawing
from .vault import canonical


def resolve(base: Drawing, record, choices) -> Drawing:
    """Resolve each conflict object with its 'take' of 'new', 'artist', or hex."""
    if not isinstance(choices, list):
        raise ValueError("Retouch decisions must be a list")

    candidate, conflicts = retouch.apply(base, record)
    remaining = {canonical(conflict): conflict for conflict in conflicts}
    for choice in choices:
        if not isinstance(choice, dict) or not isinstance(choice.get("at"), list):
            raise ValueError("Each retouch decision must be a conflict object with an [x, y] location")
        snapshot = choice.copy()
        take = snapshot.pop("take", None)
        if not isinstance(take, str):
            raise ValueError("Set 'take' to 'new', 'artist', or an explicit hex colour")

        try:
            key = canonical(snapshot)
        except (TypeError, ValueError, RecursionError) as error:
            raise ValueError("Each retouch decision must contain valid JSON") from error
        conflict = remaining.pop(key, None)
        if conflict is None:
            raise ValueError("Each retouch decision must match a different current conflict exactly")

        if take != "artist":
            color = rgba(conflict["new"] if take == "new" else take)
            candidate.cel(conflict["layer"], conflict["frame"]).dot(color, conflict["at"])

    if remaining:
        raise ValueError(f"Missing decisions for {len(remaining)} disputed cells")
    return candidate
