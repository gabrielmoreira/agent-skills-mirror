from dataclasses import dataclass, field


@dataclass
class Line:
    sku: str
    price_cents: int
    quantity: int


@dataclass
class Cart:
    lines: list[Line] = field(default_factory=list)

    def subtotal_cents(self) -> int:
        # Sum of every line, before shipping
        return sum(line.price_cents * line.quantity for line in self.lines)
