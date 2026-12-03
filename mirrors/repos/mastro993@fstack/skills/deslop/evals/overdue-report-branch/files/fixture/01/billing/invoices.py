from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class Invoice:
    number: str
    amount_cents: int
    due: date
    paid: bool


def parse_invoice(raw):
    """Build an Invoice from one item of the billing API's JSON. Raises ValueError on bad input."""
    try:
        number = str(raw["number"])
        amount_cents = int(raw["amount_cents"])
        due = date.fromisoformat(raw["due"])
        paid = bool(raw["paid"])
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError(f"malformed invoice: {raw!r}") from exc
    if amount_cents < 0:
        raise ValueError(f"negative amount on invoice {number}")
    return Invoice(number, amount_cents, due, paid)
