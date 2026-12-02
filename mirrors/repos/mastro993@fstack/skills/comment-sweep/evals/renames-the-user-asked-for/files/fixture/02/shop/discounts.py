from dataclasses import dataclass
from datetime import date, timedelta

# Discount codes expire after this many days
EXPIRY = 30


@dataclass
class Rule:
    percent: int
    issued: date


RULES: dict[str, Rule] = {}


def add(code: str, percent: int, issued: date) -> None:
    # Store the rule
    RULES[code] = Rule(percent, issued)


def calc(c: int, code: str, today: date) -> int:
    # c is the cart subtotal in cents, code is the discount code
    # Look up the code
    rule = RULES.get(code)
    if rule is None or today > rule.issued + timedelta(days=EXPIRY):
        return c
    # The payment provider rounds discounts down to the cent, so we floor too or totals disagree
    return c - c * rule.percent // 100
