"""Edit orientation and film thickness on individual pearlescent marks.

An ordinary RGBA mask can travel with a drawing. Red and green carry x and
y of the outward normal in screen axes. Blue is the optical thickness
control, independent of the slope. An unpainted mask leaves relief alone.
"""

from __future__ import annotations

from PIL import Image


def layer(normals, thickness, *, mask=None):
    """Make an editable layer from rows of xyz normals and thickness in 0..1.

    Vectors point towards the viewer (positive z). Input directions need
    not be normalized. Zero vectors and rear faces remain unpainted.
    """
    import numpy as np

    field = np.asarray(normals, dtype=np.float64)
    if field.ndim != 3 or field.shape[-1] != 3 or not all(field.shape[:2]) or not np.isfinite(field).all():
        raise ValueError("Provide a nonempty grid of finite xyz vectors")
    width = np.broadcast_to(np.asarray(thickness, dtype=float), field.shape[:2])
    if not np.all(np.isfinite(width) & (width >= 0.0) & (width <= 1.0)):
        raise ValueError("Film controls must be finite values in 0..1")
    front = field[..., 2] >= 0.0
    scale = np.max(np.abs(field), axis=-1, keepdims=True)
    field = np.divide(field, scale, out=np.zeros_like(field), where=scale > 0.0)
    length = np.linalg.norm(field, axis=-1, keepdims=True)
    on = front & (length[..., 0] > 0.0)
    if mask is not None:
        check = np.asarray(mask)
        if check.shape != on.shape or check.dtype != bool:
            raise ValueError("Use a matching boolean selection")
        on &= check
    xy = np.divide(field[..., :2], length, out=np.zeros_like(field[..., :2]), where=length > 0.0)
    data = np.zeros((*on.shape, 4), dtype="uint8")
    data[..., :2] = 128 + np.rint(127.0 * xy)
    data[..., 2] = np.rint(255.0 * width)
    data[..., 3] = 255
    data[~on] = 0
    return Image.fromarray(data)


def imprint(relief, film, *, metal_only=False):
    """Encode the mask into a relief image without changing height or opacity.

    Metal and figure catch values sum subsets of 8, 4 and 3. Their
    low two bits can therefore only be 00 or 11. Use 01 and 10 for eight
    thickness levels. Hardware decoding can recognize these without a
    separate sampler. Leave the figure's diffuse response under a pearl
    coating. metal_only is for retouching older, all-metal films.
    """
    import numpy as np

    if (
        not all(isinstance(im, Image.Image) and im.mode == "RGBA" for im in (relief, film))
        or relief.size != film.size
    ):
        raise ValueError("Expected registered RGBA relief and enamel")
    out = np.asarray(relief).copy()
    guide = np.asarray(film)
    mask = (guide[..., 3] >= 128) & (out[..., 3] == 255)
    vectors = (guide[mask, :2].astype(float) - 128.0) / 127.0
    # A hand-edited normal may extend beyond the disk. Pull it to the edge.
    vectors /= np.maximum(1.0, np.linalg.norm(vectors, axis=-1, keepdims=True))
    x, y = (8 + np.rint(7.0 * vectors).astype(np.int16)).T
    grade = np.rint(guide[mask, 2].astype(float) * (7.0 / 255.0)).astype(np.int16)
    out[mask, 1] = 16 * x + y
    substrate = 160 if metal_only else np.where(out[mask, 2] // 16 == 5, 80, 160)
    out[mask, 2] = substrate + grade // 2 * 4 + 1 + grade % 2
    return Image.fromarray(out)
