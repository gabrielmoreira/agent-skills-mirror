from shop.shipping import shipping_cost


def receipt_lines(order):
    lines = [f'{item["qty"]} x {item["sku"]}  {item["price"] * item["qty"]:.2f}' for item in order["items"]]
    items_total = sum(item["price"] * item["qty"] for item in order["items"])
    lines.append(f"items  {items_total:.2f}")
    lines.append(f"shipping  {shipping_cost(order):.2f}")
    return lines
