"""Prices of an invented piano school."""


def price(lessons, student=False):
    """Euros for a booking. Ten lessons or more: 10 percent off. Students: 10 euros off above 100."""
    if lessons <= 0:
        raise ValueError("at least one lesson")
    total = lessons * 35
    if lessons >= 10:
        total = total * 0.9
    if student and total > 100:
        total = total - 10
    return round(total, 2)
