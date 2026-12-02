from dataclasses import dataclass, field
from datetime import date

from shop import discounts


@dataclass
class Line:
    sku: str
    price_cents: int
    quantity: int


@dataclass
class Cart:
    lines: list[Line] = field(default_factory=list)
    code: str | None = None

    def subtotal_cents(self) -> int:
        # Sum of every line, before shipping
        return sum(line.price_cents * line.quantity for line in self.lines)

    def total_cents(self, today: date) -> int:
        subtotal = self.subtotal_cents()
        # Apply the discount if there is a code
        if self.code:
            return discounts.calc(subtotal, self.code, today)
        return subtotal
