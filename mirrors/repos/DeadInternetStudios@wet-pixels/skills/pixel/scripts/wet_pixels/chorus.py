"""Neighbouring pulse trains with delayed exchange and an exact loop seam.

Work in a co-rotating frame. Relative oscillators differ in their pace,
distance and coupling, while a weak common pulse keeps each group together.
Relaxing one period repeatedly avoids a visible reset on the first frame.
Useful for a bank of glow insects or the answering lights of a procession.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, tau


@dataclass(frozen=True)
class Voice:
    x: float
    y: float
    detune: float = 0.0
    gain: float = 1.0
    lag: float = 0.0

    def __post_init__(self):
        if (
            not all(isfinite(x) for x in (self.x, self.y, self.detune, self.gain, self.lag))
            or self.gain < 0
        ):
            raise ValueError("Finite voice with nonnegative gain required")


def chorus(
    voices,
    samples,
    pulses,
    *,
    reach=40.0,
    seconds=32.0,
    response=0.009,
    tension=1.16,
    phase=0.0,
    tolerance=2e-6,
):
    """Return angles (radians) for a seamless loop, shaped [samples, voices].

    detune is in radians per second; lag and phase are in cycles; response
    is in seconds per drawing unit. Supply detuning within capture of the
    common drive. Tensions blend a local, delayed sine coupling with a slower
    ensemble breath. A non-entrained group is rejected instead of crossfaded.
    """
    import numpy as np

    voices = tuple(voices)
    if not voices or not all(isinstance(v, Voice) for v in voices):
        raise ValueError("Supply at least one Voice")
    if type(samples) is not int or type(pulses) is not int or pulses < 1 or samples < 4 * pulses:
        raise ValueError("Use a positive integral pulse count and at least four samples per pulse")
    if not all(isfinite(x) for x in (reach, seconds, response, tension, phase, tolerance)) or (
        min(reach, seconds, tolerance) <= 0.0 or min(response, tension) < 0.0
    ):
        raise ValueError(
            "Positive reach, duration and tolerance with nonnegative coupling and delay required"
        )
    dt = seconds / samples
    pos = np.array([(v.x, v.y) for v in voices])
    delta = pos[:, None] - pos[None, :]
    d = np.hypot(delta[:, :, 0], delta[:, :, 1])
    visible = np.exp(-d / reach)
    np.fill_diagonal(visible, 0.0)
    weights = visible / np.maximum(np.sum(visible, axis=1, keepdims=True), 1.0)
    speed = tau * pulses / seconds
    lags = np.array([v.lag * tau for v in voices])
    rate = np.array([v.detune for v in voices])
    gain = np.array([v.gain for v in voices])
    delay = speed * response * d
    t = np.arange(samples + 1) * tau / samples
    sync = tension * (1.0 + 0.45 * np.cos(t * 2.0) + 0.26 * np.sin(3 * t - 0.6))
    tug = (0.92 + 0.19 * np.sin(t + 0.62))[:, None] * gain[None, :]
    beat = lags[None, :] + 0.71 * np.sin(2 * t[:, None] + lags[None, :])

    def field(cursor, i):
        across = cursor[None, :] - cursor[:, None] - delay
        return rate + np.sum(weights * np.sin(across), axis=1) * sync[i] + tug[i] * np.sin(beat[i] - cursor)

    rotations = lags.copy()
    record = np.empty((samples, len(voices)))
    for _ in range(32):
        head = rotations.copy()
        for i in range(samples):
            record[i] = rotations
            dx = field(rotations, i)
            trial = rotations + dt * dx
            rotations = rotations + 0.5 * dt * (dx + field(trial, i + 1))
        if np.max(np.abs(rotations - head)) < tolerance:
            return record + (t[:-1] * pulses + phase * tau)[:, None]
    raise ValueError("The group cannot lock. Reduce detuning or shorten the timestep.")
