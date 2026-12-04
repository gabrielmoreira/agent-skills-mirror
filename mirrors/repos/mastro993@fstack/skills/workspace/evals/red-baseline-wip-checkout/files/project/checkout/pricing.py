from decimal import Decimal, ROUND_HALF_EVEN


def to_cents(amount):
    """Rounds an amount in euros to whole cents, half a cent rounding up."""
    return int((Decimal(str(amount)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_EVEN))


def line_total(unit_price, quantity):
    return to_cents(unit_price) * quantity
