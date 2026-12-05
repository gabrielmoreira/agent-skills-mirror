from datetime import date

from reports.daily import daily_totals


def weekly_totals(sales):
    """Sums sale amounts (in cents) per ISO week: [(day, cents)] -> {"YYYY-Www": cents}."""
    totals = {}
    for day, cents in daily_totals(sales).items():
        year, week, _ = date.fromisoformat(day).isocalendar()
        key = f"{year}-W{week:02d}"
        totals[key] = totals.get(key, 0) + cents
    return totals
