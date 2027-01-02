"""The tests a coding agent wrote. All green."""
from price import price

assert price(1) == 35
assert price(20) == 630
assert price(4, student=True) < price(4)
print("3 checks passed")
