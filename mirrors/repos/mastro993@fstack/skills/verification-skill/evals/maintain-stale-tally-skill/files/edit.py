"""python3 edit.py FILE < pairs: replaces each OLD block with NEW; pairs are OLD\n===\nNEW, split by \n%%%\n."""
import sys

path = sys.argv[1]
text = open(path).read()
for pair in sys.stdin.read().split("\n%%%\n"):
    if not pair.strip():
        continue
    old, new = pair.rstrip("\n").split("\n===\n")
    assert old in text, f"{path}: missing {old!r}"
    text = text.replace(old, new, 1)
open(path, "w").write(text)
