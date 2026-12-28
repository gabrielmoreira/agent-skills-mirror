from datetime import date

COUPONS = {
    "WELCOME10": (10, date(2026, 1, 31)),
    "SUMMER5": (5, date(2026, 8, 31)),
}


def discount_percent(code: str, today: date) -> int:
    """Discount percent for a valid coupon code, or 0 when unknown or expired."""
    percent, expires = COUPONS.get(code, (0, None))
    if expires is None or today > expires:
        return 0
    return percent
