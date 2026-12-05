from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class Quote:
    text: str
    author: str
    added: date


QUOTES = [
    Quote("Simplicity is prerequisite for reliability.", "E. W. Dijkstra", date(2026, 3, 2)),
    Quote("Make it work, make it right, make it fast.", "Kent Beck", date(2026, 5, 14)),
    Quote("Premature optimization is the root of all evil.", "Donald Knuth", date(2026, 1, 20)),
]


def list_quotes(quotes=QUOTES):
    return list(quotes)
