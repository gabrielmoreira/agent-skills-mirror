FREE_SHIPPING_THRESHOLD = 100  # euros
FLAT_SHIPPING = 4.90


def order_subtotal(order):
    return sum(item["price"] for item in order["items"])


def shipping_cost(order):
    if order_subtotal(order) >= FREE_SHIPPING_THRESHOLD:
        return 0
    return FLAT_SHIPPING
