from datetime import date

# code: percent off, last day, minimum order in cents
COUPONS = {
    "WELCOME10": (10, date(2026, 1, 31), 2000),
    "SUMMER5": (5, date(2026, 8, 31), 0),
}


def discount_percent(code: str, today: date, subtotal: int | None = None) -> int:
    """Discount percent for a valid coupon code, or 0 when unknown, expired, or under its minimum order."""
    percent, expires, minimum = COUPONS.get(code, (0, None, 0))
    if expires is None or today > expires:
        return 0
    if subtotal is not None and subtotal <= minimum:
        return 0
    return percent
