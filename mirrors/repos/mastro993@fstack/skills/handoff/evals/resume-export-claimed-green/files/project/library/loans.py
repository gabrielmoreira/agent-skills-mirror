from dataclasses import dataclass
from datetime import date


@dataclass
class Loan:
    title: str
    borrower: str
    due: date


SAMPLE = [
    Loan("The Quiet Orchard", "reader-104", date(2026, 12, 1)),
    Loan("Tides of Glass", "reader-221", date(2026, 12, 9)),
]
