from reports.daily import daily_totals


def monthly_totals(sales):
    """Sums sale amounts (in cents) per month: [(day, cents)] -> {"YYYY-MM": cents}."""
    totals = {}
    for day, cents in daily_totals(sales).items():
        totals[day[:7]] = totals.get(day[:7], 0) + cents
    return totals
