from datetime import date

COUPONS = [("WELCOME10", 10, date(2026, 1, 31)), ("SUMMER5", 5, date(2026, 8, 31))]


def index(coupons) -> dict:
    """Coupons by code. The first of a repeated code wins."""
    table = {}
    for name, percent, expires in coupons:
        table.setdefault(name, (percent, expires))
    return table


BY_CODE = index(COUPONS)


def discount_percent(code: str, today: date, by_code=BY_CODE) -> int:
    """Discount percent for a valid coupon code, or 0 when unknown or expired."""
    percent, expires = by_code.get(code, (0, None))
    return percent if expires and today <= expires else 0
