"""Take a layered cel out to paint and place edits back on the same exposure."""

from __future__ import annotations

from copy import deepcopy
import re
import unicodedata

from .drawing import Drawing
from .ora_in import read_ora
from .vault import slug


def _name(original, used):
    text = unicodedata.normalize("NFKD", original).encode("ascii", "ignore").decode("ascii")
    base = re.sub("[^a-z0-9_-]+", "-", text.lower()).strip("-_") or "layer"
    if not base[0].isalpha():
        base = "layer-" + base
    base = base[:63]
    try:
        slug(base)
    except ValueError:
        base = "layer-" + base
    candidate, n = base, 1
    while candidate in used:
        n += 1
        tail = f"-{n}"
        candidate = base[: 63 - len(tail)] + tail
    return candidate


def open_stack(path, **settings):
    """Import an unrelated stack. Only visibility is portable across editors."""
    layers = read_ora(path)
    if not any(visible for _, visible, _ in layers):
        raise ValueError("Show at least one paint layer in the OpenRaster file")
    doc = Drawing(*layers[0][2].size, **settings)
    doc.layers.clear()
    used = set()
    for title, visible, image in layers:
        name = _name(title, used)
        used.add(name)
        doc.add_layer(name, "paint" if visible else "guide").images[0] = image
    doc.validate()
    return doc


def take(doc, path, *, frame=0, expect=None):
    """Require the original layout. Keep roles, masks, timing and other cels."""
    i = doc.index(frame)
    if expect is not None and doc.fingerprint() != expect:
        raise ValueError("The drawing changed after export. Restore edits against the original branch.")
    incoming = read_ora(path)
    if incoming[0][2].size != doc.size:
        raise ValueError(f"The edited cel must still be {doc.width} × {doc.height}")
    layout = [(layer.name, layer.role == "paint") for layer in doc.layers]
    if [(name, visible) for name, visible, _ in incoming] != layout:
        raise ValueError("Keep the original layer names, order and visibility. Use import for a new stack.")
    branch = deepcopy(doc)
    for layer, (_, _, image) in zip(branch.layers, incoming):
        layer.images[i] = image
    branch.validate()
    return branch
