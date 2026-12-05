#!/usr/bin/env python3
"""Dependency-free DOE run-sheet generator for InnoScale.

Use this when numpy/pandas are unavailable. It implements the same common
designs as doe_designs.py using only the Python standard library.

Examples:
  python3 doe_stdlib.py --design full --factors '{"temp":[20,40,60],"cat":["A","B"]}' --output design.csv
  python3 doe_stdlib.py --design two-level --factors '{"temp":[20,60],"conc":[1,10],"ph":[6,8]}' --seed 1 --output design.csv
  python3 doe_stdlib.py --design fractional --factors '{"A":[-1,1],"B":[-1,1],"C":[-1,1],"D":[-1,1]}' --generator 'a b c abc' --output design.csv
"""
from __future__ import annotations

import argparse
import csv
import itertools
import json
import random
import sys


def _product(levels):
    names = list(levels)
    for combo in itertools.product(*[levels[n] for n in names]):
        yield dict(zip(names, combo))


def _two_level(factors):
    out = {}
    for name, levels in factors.items():
        if not isinstance(levels, (list, tuple)) or len(levels) != 2:
            raise ValueError(f"{name!r} needs exactly two levels [low, high]")
        out[name] = list(levels)
    return out


def _fractional(factors, generator):
    tokens = [t for t in str(generator).replace(",", " ").split() if t]
    base = []
    for token in tokens:
        for ch in token.lstrip("+-"):
            ch = ch.lower()
            if not ch.isalpha():
                raise ValueError(f"invalid generator token {token!r}")
            if ch not in base:
                base.append(ch)
    cols = {}
    for sign_row in itertools.product([-1, 1], repeat=len(base)):
        row = dict(zip(base, sign_row))
        cols[tuple(sign_row)] = row
    names = list(factors)
    if len(tokens) != len(names):
        raise ValueError(f"generator defines {len(tokens)} factors but {len(names)} were named")
    rows = []
    for sign_row, coded in cols.items():
        entry = {}
        for name, token in zip(names, tokens):
            sign = -1 if token.startswith("-") else 1
            value = sign
            for ch in token.lstrip("-"):
                value *= coded[ch.lower()]
            levels = factors[name]
            low, high = levels[0], levels[1]
            mid, half = (high + low) / 2.0, (high - low) / 2.0
            entry[name] = mid + value * half
        rows.append(entry)
    return rows


def _write(rows, output, seed, randomize):
    if randomize:
        order = list(range(len(rows)))
        random.Random(seed).shuffle(order)
        rows = [rows[i] for i in order]
    if not rows:
        raise ValueError("no runs generated")
    fields = list(rows[0])
    with open(output, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["run_order"] + fields)
        writer.writeheader()
        for i, row in enumerate(rows, 1):
            writer.writerow({"run_order": i, **row})


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--design", choices=["full", "two-level", "fractional"], required=True)
    ap.add_argument("--factors", required=True, help='JSON object of factor -> levels')
    ap.add_argument("--generator", default="", help='Yates generator, e.g. "a b c abc"')
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--no-randomize", action="store_true")
    ap.add_argument("--output", required=True)
    args = ap.parse_args(argv)
    factors = json.loads(args.factors)
    if not isinstance(factors, dict) or not factors:
        raise ValueError("--factors must be a non-empty JSON object")
    if args.design == "full":
        rows = list(_product(factors))
    elif args.design == "two-level":
        rows = list(_product(_two_level(factors)))
    else:
        rows = _fractional(_two_level(factors), args.generator)
    _write(rows, args.output, args.seed, not args.no_randomize)
    print(f"wrote {len(rows)} runs to {args.output}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"doe_stdlib: {exc}", file=sys.stderr)
        sys.exit(2)
