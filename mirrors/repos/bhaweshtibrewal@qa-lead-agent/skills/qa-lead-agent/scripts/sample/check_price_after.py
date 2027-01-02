"""The same tests after one round with gate_check.py."""
from price import price

assert price(1) == 35
assert price(9) == 315
assert price(10) == 315
assert price(20) == 630
assert price(2, student=True) == 70
assert price(3, student=True) == 95
assert price(4, student=True) == 130
for bad in (0, -1):
    try:
        price(bad)
    except ValueError:
        continue
    raise AssertionError(f"price({bad}) went through")
print("9 checks passed")
