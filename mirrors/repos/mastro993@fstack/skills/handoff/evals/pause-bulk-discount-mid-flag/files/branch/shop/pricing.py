BULK_MIN_QUANTITY = 10
BULK_PERCENT_OFF = 10


def line_total(unit_cents, quantity, bulk=True):
    """Total for one order line, in cents. Ten or more units get 10% off, rounded down."""
    total = unit_cents * quantity
    if bulk and quantity >= BULK_MIN_QUANTITY:
        total = total * (100 - BULK_PERCENT_OFF) // 100
    return total
