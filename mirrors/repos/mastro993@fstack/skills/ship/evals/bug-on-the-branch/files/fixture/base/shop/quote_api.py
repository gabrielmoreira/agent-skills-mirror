"""Called by the mobile app, which is released on its own schedule."""
from datetime import date

from shop.coupons import discount_percent


def quote(code: str, today: date) -> dict:
    """What a coupon gives, shown on the coupon screen before there is a cart."""
    percent = discount_percent(code, today)
    return {"code": code, "percent": percent, "valid": percent > 0}
