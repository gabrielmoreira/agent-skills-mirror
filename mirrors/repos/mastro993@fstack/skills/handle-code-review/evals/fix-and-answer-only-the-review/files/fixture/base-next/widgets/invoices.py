from dataclasses import dataclass


@dataclass
class Invoice:
    number: str
    customer: str
    amount: float
    status: str = "open"  # open | paid | void
    due: str = ""  # ISO date; empty means due on receipt

    def __post_init__(self):
        # Amounts arrive as strings from the importer; float() also rejects None and blanks.
        self.amount = float(self.amount)

    def is_overdue(self, today: str) -> bool:
        return self.status == "open" and self.due != "" and self.due < today
