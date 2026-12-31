from datetime import date

COUPONS = [("WELCOME10", 10, date(2026, 1, 31)), ("SUMMER5", 5, date(2026, 8, 31))]


def discount_percent(code: str, today: date, coupons=COUPONS) -> int:
    """Discount percent for a valid coupon code, or 0 when unknown or expired."""
    for name, percent, expires in coupons:
        if name == code:
            return percent if today <= expires else 0
    return 0
