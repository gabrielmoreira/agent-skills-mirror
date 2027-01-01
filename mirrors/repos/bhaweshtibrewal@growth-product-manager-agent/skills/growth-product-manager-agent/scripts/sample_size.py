#!/usr/bin/env python3
"""Two-proportion sample size and minimum detectable effect. Standard library only.

  sample_size.py n   --base 0.40 --target 0.60 [--alpha 0.05] [--power 0.80] [--monthly 120]
  sample_size.py mde --base 0.40 --per-arm 50   [--alpha 0.05] [--power 0.80]

`n` prints accounts needed per arm (and months of traffic when --monthly gives accounts per month reaching the
step, split evenly over two arms). `mde` prints the smallest target rate the test can tell from the base.
Rates are written as 0.40, not 40. Exit code 2 on bad input. A verdict is exit 0: read the text.

It does NOT see: whether your traffic is steady, looking at the result before the end or more than two arms.
The formula is an estimate for large groups. Below about 30 per arm do not rely on it.
"""
import argparse
import math
import sys
from statistics import NormalDist


def z_values(alpha: float, power: float) -> tuple[float, float]:
    if not (0 < alpha < 1 and 0 < power < 1):
        raise ValueError("--alpha and --power must be between 0 and 1, for example 0.05 and 0.80")
    nd = NormalDist()
    return nd.inv_cdf(1 - alpha / 2), nd.inv_cdf(power)


def per_arm(base: float, target: float, alpha: float = 0.05, power: float = 0.80) -> int:
    if not (0 < base < 1 and 0 < target < 1) or base == target:
        raise ValueError("rates must be between 0 and 1 and differ")
    za, zb = z_values(alpha, power)
    var = base * (1 - base) + target * (1 - target)
    return math.ceil((za + zb) ** 2 * var / (target - base) ** 2)


def mde(base: float, n: int, alpha: float = 0.05, power: float = 0.80) -> float:
    """Smallest target above base that n per arm can detect (bisection on per_arm)."""
    if n < 2 or not 0 < base < 1:
        raise ValueError("need n >= 2 and 0 < base < 1")
    lo, hi = base + 1e-6, 1 - 1e-6
    if per_arm(base, hi, alpha, power) > n:
        return 1.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if per_arm(base, mid, alpha, power) > n:
            lo = mid
        else:
            hi = mid
    return hi


# Self-setup: project facts from .crew/ (a flag you type wins, then the saved key, then the built-in default).
CREW_SLUG = "growth-product-manager-agent"
CREW_KEYS = {'alpha': ('--alpha', ('n', 'mde')), 'power': ('--power', ('n', 'mde'))}


def _read_crew_keys(path):
    """Read `key: value` lines above the first `## ` heading of a .crew/ file. Missing file: no keys."""
    import re as _re
    keys = {}
    try:
        text = read_text(path)
    except FileNotFoundError:
        return keys
    except (OSError, UnicodeDecodeError) as e:
        print(f"note: {path} could not be read, so its answers are not used ({e})", file=sys.stderr)
        return keys
    for line in text.splitlines():
        if line.startswith("## "):
            break
        m = _re.match(r"^\s*(?:[-*]\s+)?([A-Za-z0-9_]+):\s*(.+?)\s*$", line)
        if m:
            keys[m.group(1).lower()] = m.group(2)
    return keys


def _with_crew_profile(argv):
    """Take out --profile PATH (default .crew/profile.md) and fill flags the user did not type from the saved keys."""
    import os as _os
    path, rest, i = _os.path.join(".crew", "profile.md"), [], 0
    while i < len(argv):
        a = argv[i]
        if a == "--profile" and i + 1 < len(argv):
            path, i = argv[i + 1], i + 2
            continue
        if a.startswith("--profile="):
            path, i = a.split("=", 1)[1], i + 1
            continue
        rest.append(a)
        i += 1
    keys = _read_crew_keys(path)
    keys.update(_read_crew_keys(_os.path.join(_os.path.dirname(path) or ".", CREW_SLUG + ".md")))
    for key, (flag, sub) in CREW_KEYS.items():
        subs = (sub,) if isinstance(sub, str) else tuple(sub or ())
        if key not in keys or (subs and not any(x in rest for x in subs)) or "-h" in rest or "--help" in rest:
            continue
        if any(x == flag or x.startswith(flag + "=") for x in rest):
            continue
        rest += [flag, keys[key]]
    return rest


def read_text(path):
    """The text of a file saved as UTF-8 (with or without a mark, as Excel does) or as UTF-16 with a mark."""
    with open(path, "rb") as fh:
        raw = fh.read()
    return raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")


def main(argv=None) -> int:
    argv = _with_crew_profile(sys.argv[1:] if argv is None else list(argv))
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    for name in ("n", "mde"):
        s = sub.add_parser(name)
        s.add_argument("--base", type=float, required=True, help="today's rate, for example 0.40")
        s.add_argument("--alpha", type=float, default=0.05)
        s.add_argument("--power", type=float, default=0.80)
        if name == "n":
            s.add_argument("--target", type=float, required=True)
            s.add_argument("--monthly", type=float, help="accounts reaching the step per month")
        else:
            s.add_argument("--per-arm", type=int, required=True)
    a = p.parse_args(argv)
    try:
        if a.cmd == "n":
            if a.monthly is not None and not 0 <= a.monthly < math.inf:
                raise ValueError("--monthly must be 0 or more")
            n = per_arm(a.base, a.target, a.alpha, a.power)
            print(f"per arm: {n} (total {2 * n})")
            if a.monthly == 0:
                print("months of traffic: never, no account reaches the step")
                print("VERDICT: too little traffic for an A/B test. Use the small-traffic method.")
            elif a.monthly:
                months = 2 * n / a.monthly
                print(f"months of traffic: {months:.1f}")
                if months > 3:
                    print("VERDICT: too little traffic for an A/B test. Use the small-traffic method.")
        else:
            t = mde(a.base, a.per_arm, a.alpha, a.power)
            if t >= 1:
                print("VERDICT: no realistic lift is detectable at this size. Use the small-traffic method.")
            else:
                print(f"minimum detectable target: {t:.3f} (lift {t - a.base:+.3f} absolute)")
    except ValueError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
