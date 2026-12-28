from datetime import date

from shop.coupons import discount_percent


def total_cents(lines: list[tuple[int, int]], code: str, today: date) -> int:
    """Order total after the coupon. Each line is (unit price in cents, quantity)."""
    subtotal = sum(price * quantity for price, quantity in lines)
    percent = discount_percent(code, today, subtotal) if code else 0
    return subtotal - subtotal * percent // 100
