from checkout.pricing import line_total


class Cart:
    def __init__(self):
        self.lines = []

    def add(self, unit_price, quantity=1):
        self.lines.append((unit_price, quantity))

    def total_cents(self):
        return sum(line_total(price, qty) for price, qty in self.lines)
