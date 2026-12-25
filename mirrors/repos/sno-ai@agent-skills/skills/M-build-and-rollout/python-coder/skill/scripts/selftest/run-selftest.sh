#!/usr/bin/env bash
# Text contract for this skill only. Reads nothing outside this payload.
set -Eeuo pipefail

selftest_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
skill="$(cd -- "$selftest_dir/../.." && pwd)/SKILL.md"
skill_ref="${skill%/SKILL.md}/references/advanced-patterns.md"

python3 - "$skill" <<'PY'
import pathlib
import sys

text = " ".join(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8").split())
rules = {
    "honor the declared runtime": "Never emit syntax, stdlib APIs, or typing features newer than the target.",
    "no backward compatibility": "No legacy paths, compatibility wrappers, migration shims, dual-format support, or fallback behavior unless explicitly requested.",
    "no speculative work": "no speculative abstractions or configurability, no error handling for scenarios that cannot happen.",
    "deterministic decisions stay in code": "belong in code, never in a model call.",
    "claims trace to a command run": "every claim must trace to a command actually run this session",
    "no done over failing checks": "never report done with errors outstanding.",
}
missing = [name for name, phrase in rules.items() if phrase not in text]
if missing:
    raise SystemExit(f"python-coder: missing load-bearing rules: {', '.join(missing)}")
PY

# The two patterns that name their own class must run as written on every supported Python, not only on 3.14.
python3 - "$skill_ref" <<'PY'
import pathlib
import re
import sys

text = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
for name in ("class CircuitBreaker:", "class _Sentinel:"):
    block = next(b for b in re.findall(r"```python\n(.*?)```", text, re.S) if name in b)
    exec(compile("import threading\n" + block, name, "exec"), {"__name__": "pattern"})
PY

printf 'python-coder text contract passed\n'
