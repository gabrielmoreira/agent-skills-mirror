from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")
SHIPPING = Decimal("4.90")
CODES = {"WELCOME10": Decimal("0.10"), "SPRING20": Decimal("0.20")}


def subtotal(items):
    """Sum of price x quantity over (price, quantity) pairs."""
    return sum((Decimal(price) * quantity for price, quantity in items), Decimal("0"))


def order_total(items, code=None):
    """What the customer pays: the items, less any discount code, plus shipping."""
    amount = subtotal(items)
    if code:
        amount -= (amount * CODES[code]).quantize(CENT, rounding=ROUND_HALF_UP)
    return amount + SHIPPING
