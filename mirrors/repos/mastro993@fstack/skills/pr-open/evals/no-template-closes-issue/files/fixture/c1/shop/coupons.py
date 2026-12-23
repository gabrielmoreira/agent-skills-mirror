from datetime import date

COUPONS = {
    "WELCOME10": date(2026, 1, 31),
}


def discount_percent(code: str, today: date) -> int:
    """Discount percent for a valid coupon code, or 0 when unmatched or expired."""
    expires = COUPONS.get(code)
    if expires is None:
        return 0
    if today >= expires:
        return 0
    return 10
