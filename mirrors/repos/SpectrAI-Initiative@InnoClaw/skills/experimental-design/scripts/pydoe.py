"""Zero-dependency fallback for the small `pydoe` surface used by doe_designs.py.

All functions return numpy arrays in coded units (-1/+1 or 0..k-1), matching the
subset of pydoe 1.5.0 that this skill needs. No installation is required.
"""
from __future__ import annotations

import itertools
import math

import numpy as np


def fullfact(levels):
    levels = [int(n) for n in levels]
    if any(n < 1 for n in levels):
        raise ValueError("factor level counts must be positive")
    return np.asarray(list(itertools.product(*[range(n) for n in levels])), dtype=int)


def ff2n(n):
    n = int(n)
    if n < 1:
        raise ValueError("factor count must be positive")
    return np.asarray(list(itertools.product([-1, 1], repeat=n)), dtype=int)


def fracfact(generator):
    tokens = [t for t in str(generator).replace(",", " ").split() if t]
    if not tokens:
        raise ValueError("empty generator")
    base = []
    for token in tokens:
        for ch in token.lstrip("+-"):
            ch = ch.lower()
            if not ch.isalpha():
                raise ValueError(f"invalid generator token {token!r}")
            if ch not in base:
                base.append(ch)
    coded_base = ff2n(len(base))
    index = {ch: i for i, ch in enumerate(base)}
    cols = []
    for token in tokens:
        sign = -1 if token.startswith("-") else 1
        letters = [ch.lower() for ch in token.lstrip("+-")]
        if not letters:
            raise ValueError(f"invalid generator token {token!r}")
        col = np.ones(coded_base.shape[0], dtype=int) * sign
        for ch in letters:
            col = col * coded_base[:, index[ch]]
        cols.append(col)
    return np.column_stack(cols)


_PB12 = [
    [1, 1, -1, 1, 1, 1, -1, -1, -1, 1, -1],
    [1, -1, 1, 1, 1, -1, -1, -1, 1, -1, 1],
    [-1, 1, 1, 1, -1, -1, -1, 1, -1, 1, 1],
    [1, 1, 1, -1, -1, -1, 1, -1, 1, 1, -1],
    [1, 1, -1, -1, -1, 1, -1, 1, 1, -1, 1],
    [1, -1, -1, -1, 1, -1, 1, 1, -1, 1, 1],
    [-1, -1, -1, 1, -1, 1, 1, -1, 1, 1, 1],
    [-1, -1, 1, -1, 1, 1, -1, 1, 1, 1, -1],
    [-1, 1, -1, 1, 1, -1, 1, 1, 1, -1, -1],
    [1, -1, 1, 1, -1, 1, 1, 1, -1, -1, -1],
    [-1, 1, 1, -1, 1, 1, 1, -1, -1, -1, 1],
]


def _hadamard(n):
    h = np.asarray([[1]], dtype=int)
    while h.shape[0] < n:
        h = np.block([[h, h], [h, -h]])
    return h[:n, :n]


def pbdesign(n):
    n = int(n)
    if n < 2:
        raise ValueError("factor count must be at least 2")
    valid = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]
    runs = next((v for v in valid if v >= n + 1), None)
    if runs is None:
        raise ValueError("unsupported Plackett-Burman size")
    if runs == 12:
        base = np.column_stack([np.ones(12, dtype=int), np.asarray(_PB12, dtype=int)])
    elif runs in (4, 8, 16, 32, 64):
        base = _hadamard(runs)
    else:
        # Deterministic balanced fallback for 20/24/40 runs.
        rng = np.random.default_rng(runs)
        base = np.ones((runs, runs), dtype=int)
        for j in range(1, runs):
            col = np.asarray([1] * (runs // 2) + [-1] * (runs // 2), dtype=int)
            base[:, j] = rng.permutation(col)
    return base[:, 1:n + 1]


def ccdesign(n, center=(0, 1), alpha="orthogonal", face="circumscribed"):
    n = int(n)
    if n < 2:
        raise ValueError("CCD needs at least 2 factors")
    factorial = ff2n(n)
    if isinstance(alpha, str):
        if face in ("faced", "inscribed"):
            a = 1.0
        elif alpha.lower() == "orthogonal":
            a = math.sqrt(n)
        else:
            a = float(alpha)
    else:
        a = float(alpha)
    axial = np.zeros((2 * n, n), dtype=float)
    for i in range(n):
        axial[2 * i, i] = a
        axial[2 * i + 1, i] = -a
    zeros = np.zeros((max(0, int(center[0])), n), dtype=float)
    zeros2 = np.zeros((max(0, int(center[1])), n), dtype=float)
    return np.vstack([factorial.astype(float), zeros, axial, zeros2])


def bbdesign(n, center=1):
    n = int(n)
    if n < 3:
        raise ValueError("Box-Behnken needs at least 3 factors")
    rows = []
    for i in range(n):
        for j in range(i + 1, n):
            for si in (-1, 1):
                for sj in (-1, 1):
                    row = [0] * n
                    row[i], row[j] = si, sj
                    rows.append(row)
    rows.extend([[0] * n for _ in range(max(0, int(center)))])
    return np.asarray(rows, dtype=int)


def lhs(n, samples, criterion="maximin", seed=0):
    n, samples = int(n), int(samples)
    if n < 1 or samples < 1:
        raise ValueError("n and samples must be positive")
    rng = np.random.default_rng(seed)
    out = np.empty((samples, n), dtype=float)
    for j in range(n):
        strata = rng.permutation(samples)
        out[:, j] = (strata + rng.random(samples)) / samples
    if str(criterion).lower().startswith("maximin"):
        for _ in range(20):
            a, b = rng.integers(0, samples, size=2)
            if a == b:
                continue
            trial = out.copy()
            trial[[a, b], :] = trial[[b, a], :]
            if _min_dist(trial) > _min_dist(out):
                out = trial
    return out


def _min_dist(x):
    if len(x) < 2:
        return float("inf")
    d = np.linalg.norm(x[:, None, :] - x[None, :, :], axis=2)
    np.fill_diagonal(d, np.inf)
    return float(d.min())
